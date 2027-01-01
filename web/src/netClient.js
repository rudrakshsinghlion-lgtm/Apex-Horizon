// Local 120Hz physics worker client + zero-GC 5-snapshot ring buffer interpolation.
// Runs physicsEngine in a classic Blob Worker (100% compatible with Android WebView)
// built straight from our single-source-of-truth modules via globalThis.__APEX_WORKER_SRC
// OR falls back seamlessly to inline main-thread physics.

import { createPhysicsSim } from './physicsEngine.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

const STORAGE_URL = 'apex_server_url';
const STORAGE_MODE = 'apex_server_mode';

export function createNetClient({ onStatus, onWelcome, onEvent }) {
  let mode = 'local';
  let serverUrl = 'ws://192.168.1.100:8080';
  try {
    const q = new URLSearchParams(window.location.search).get('server');
    if (q && (q.startsWith('ws://') || q.startsWith('wss://'))) {
      mode = 'remote';
      serverUrl = q;
    } else {
      const savedUrl = localStorage.getItem(STORAGE_URL);
      const savedMode = localStorage.getItem(STORAGE_MODE);
      if (savedUrl && (savedUrl.startsWith('ws://') || savedUrl.startsWith('wss://'))) {
        serverUrl = savedUrl;
        if (savedMode === 'remote') mode = 'remote';
      }
    }
  } catch { /* ignore */ }

  let ws = null;
  let worker = null;
  let inlineTimer = null;
  let inlineSim = null;
  let status = 'disconnected';
  let myId = null;
  let rtt = null;
  let manualLocal = false;
  let retryTimer = null;
  let pingTimer = null;
  let lastInputSig = '';
  let lastInputTime = 0;
  let seq = 0;
  let cachedColliders = null;
  const inputState = { left: false, right: false, gas: false, brake: false, drift: false, up: false, down: false };

  // Zero-GC 6-snapshot interpolation ring buffer
  let prevSnap = null;
  let currSnap = null;
  let clockOffset = 0;
  const snaps = [];
  const pMap = new Map();
  const pOut = [];
  const nOut = [];
  const retObj = { myId: null, players: pOut, npcs: nOut, gates: null };
  const seenEvents = new Set();

  function setStatus(s, msg = '') {
    status = s;
    onStatus?.(status, mode, serverUrl, rtt, msg);
  }
  function clearTimers() {
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
  }
  function stopLocal() {
    if (worker) { try { worker.terminate(); } catch { /* */ } worker = null; }
    if (inlineTimer) { clearInterval(inlineTimer); inlineTimer = null; }
    inlineSim = null;
  }
  function stopWs() {
    if (ws) { try { ws.onclose = null; ws.onerror = null; ws.close(); } catch { /* */ } ws = null; }
  }

  function pushSnapshot(snap) {
    if (!snap || !Array.isArray(snap.players)) return;
    const now = performance.now();
    if (typeof snap.ts === 'number') {
      const off = now - snap.ts;
      clockOffset = currSnap ? (Math.abs(off - clockOffset) < 80 ? lerp(clockOffset, off, 0.04) : off) : off;
    }
    prevSnap = currSnap || snap;
    currSnap = snap;
    snaps.push(snap);
    if (snaps.length > 6) snaps.shift();

    if (myId) {
      const me = snap.players.find((p) => p.id === myId);
      if (me) {
        const key = `${snap.ts}`;
        if (!seenEvents.has(key)) {
          seenEvents.add(key);
          if (seenEvents.size > 48) seenEvents.delete(seenEvents.values().next().value);
          if (me.col && me.col.i > 0.05) {
            onEvent?.({ type: 'collision', ...me.col });
          }
          if (me.sk) {
            onEvent?.({ type: 'skid', x: me.x, y: me.y, z: me.z, yaw: me.yaw });
          }
        }
      }
    }
  }

  function handleMsg(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'welcome') {
      myId = msg.id;
      if (msg.snap) pushSnapshot(msg.snap);
      if (cachedColliders) sendColliders(cachedColliders);
      onWelcome?.(msg, mode);
      setStatus('connected');
    } else if (msg.t === 's') {
      pushSnapshot(msg);
    } else if (msg.t === 'pong') {
      const now = Math.round(performance.now());
      if (typeof msg.c === 'number' && msg.c > 0 && now >= msg.c) {
        rtt = now - msg.c;
        onStatus?.(status, mode, serverUrl, rtt, '');
      }
    }
  }

  function send(msg) {
    if (mode === 'local') {
      if (worker) worker.postMessage(msg);
      else if (inlineSim && myId) {
        if (msg.t === 'in') inlineSim.setPlayerInput(myId, msg);
        else if (msg.t === 'act') inlineSim.handlePlayerAction(myId, msg);
        else if (msg.t === 'col') inlineSim.loadColliders(msg.list);
        else if (msg.t === 'ping') handleMsg({ t: 'pong', c: msg.c, s: Date.now() });
      }
    } else if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function sendColliders(list) {
    cachedColliders = list;
    if (mode === 'local' && list && list.length) {
      send({ t: 'col', list });
    }
  }

  function startInline() {
    if (inlineSim) return;
    inlineSim = createPhysicsSim();
    if (cachedColliders) inlineSim.loadColliders(cachedColliders);
    const id = 'local';
    inlineSim.addPlayer(id);
    handleMsg({ t: 'welcome', id, tickHz: 120, snapshotHz: 60, snap: inlineSim.buildSnapshot(Date.now()) });
    const stepDt = 1 / 120;
    let acc = 0;
    let last = Date.now();
    let lastEmit = 0;
    inlineTimer = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(0.08, Math.max(0, (now - last) / 1000));
      last = now;
      acc += dt;
      while (acc >= stepDt) { inlineSim.step(stepDt); acc -= stepDt; }
      if (now - lastEmit >= 15.5) {
        lastEmit = now;
        handleMsg(inlineSim.buildSnapshot(now));
      }
    }, 8);
  }

  function useLocalServer() {
    manualLocal = true;
    clearTimers();
    stopWs();
    stopLocal();
    mode = 'local';
    try { localStorage.setItem(STORAGE_MODE, 'local'); } catch { /* */ }
    prevSnap = null; currSnap = null; snaps.length = 0; myId = null; rtt = 0; seenEvents.clear();
    setStatus('connecting', 'Starting 120Hz physics engine...');

    const src = globalThis.__APEX_WORKER_SRC;
    if (src && typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
      try {
        const blob = new Blob([src], { type: 'text/javascript;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        worker = new Worker(url);
        worker.onmessage = (ev) => handleMsg(ev.data);
        worker.onerror = () => {
          URL.revokeObjectURL(url);
          stopLocal();
          startInline();
        };
        return;
      } catch {
        // Fallback smoothly to inline physics
      }
    }
    startInline();
  }

  function connect(url) {
    if (url) {
      serverUrl = String(url).trim().replace(/^(wss?:\/\/)0\.0\.0\.0(?=(?::|\/|$))/i, '$1127.0.0.1');
      try { localStorage.setItem(STORAGE_URL, serverUrl); } catch { /* */ }
    }
    if (!serverUrl.startsWith('ws://') && !serverUrl.startsWith('wss://')) {
      setStatus('error', 'URL must start with ws:// or wss://');
      return;
    }
    manualLocal = false;
    clearTimers();
    stopLocal();
    stopWs();
    mode = 'remote';
    try { localStorage.setItem(STORAGE_MODE, 'remote'); } catch { /* */ }
    prevSnap = null; currSnap = null; snaps.length = 0; myId = null; rtt = null; seenEvents.clear();
    setStatus('connecting');
    try { ws = new WebSocket(serverUrl); } catch (e) { setStatus('error', e.message || 'Invalid URL'); return; }
    ws.onopen = () => {
      setStatus('connected');
      lastInputSig = '';
      sendInput(inputState, true);
      send({ t: 'ping', c: Math.round(performance.now()) });
      pingTimer = setInterval(() => send({ t: 'ping', c: Math.round(performance.now()) }), 2500);
    };
    ws.onmessage = (ev) => {
      let data;
      try { data = JSON.parse(ev.data); } catch { return; }
      handleMsg(data);
    };
    ws.onerror = () => { if (status !== 'disconnected') setStatus('error', 'Could not reach server'); };
    ws.onclose = () => {
      clearTimers();
      ws = null;
      if (!manualLocal && mode === 'remote') {
        setStatus('disconnected', 'Offline — retrying (or switch to Offline)');
        retryTimer = setTimeout(() => connect(), 3000);
      } else setStatus('disconnected');
    };
  }

  function sendInput(inp, force = false) {
    inputState.left = !!inp.left;
    inputState.right = !!inp.right;
    inputState.gas = !!inp.gas;
    inputState.brake = !!inp.brake;
    inputState.drift = !!inp.drift;
    inputState.up = !!inp.up;
    inputState.down = !!inp.down;
    const jx = Math.max(-1, Math.min(1, Number(inp.jx) || 0));
    const jz = Math.max(-1, Math.min(1, Number(inp.jz) || 0));
    const sig = `${+inputState.left}${+inputState.right}${+inputState.gas}${+inputState.brake}${+inputState.drift}${+inputState.up}${+inputState.down}|${jx.toFixed(2)},${jz.toFixed(2)}`;
    const now = performance.now();
    if (!force && sig === lastInputSig && (sig.startsWith('0000000|0.00,0.00') || now - lastInputTime < 45)) return;
    lastInputSig = sig;
    lastInputTime = now;
    seq++;
    send({
      t: 'in',
      left: +inputState.left,
      right: +inputState.right,
      gas: +inputState.gas,
      brake: +inputState.brake,
      drift: +inputState.drift,
      up: +inputState.up,
      down: +inputState.down,
      jx,
      jz,
      seq,
    });
  }

  return {
    startDefault() {
      if (mode === 'remote') connect(serverUrl);
      else useLocalServer();
    },
    useLocalServer,
    connect,
    sendInput,
    sendColliders,
    sendAction(a, payload = {}) { send({ t: 'act', a, ...payload }); },
    getInterpolatedState(nowMs) {
      if (!currSnap) return null;
      const delay = mode === 'local' ? 22 : 55;
      const renderTime = nowMs - clockOffset - delay;
      let s0 = prevSnap || currSnap;
      let s1 = currSnap;
      let alpha = 1;
      const n = snaps.length;
      if (n >= 2) {
        let found = false;
        for (let i = n - 2; i >= 0; i--) {
          if (snaps[i].ts <= renderTime && snaps[i + 1].ts >= renderTime) {
            s0 = snaps[i];
            s1 = snaps[i + 1];
            found = true;
            break;
          }
        }
        if (!found) {
          if (renderTime <= snaps[0].ts) { s0 = snaps[0]; s1 = snaps[1] || snaps[0]; alpha = 0; }
          else { s0 = snaps[n - 2]; s1 = snaps[n - 1]; }
        }
      }
      const dn = s1.ts - s0.ts;
      if (dn > 0 && dn < 400) alpha = Math.max(0, Math.min(1.08, (renderTime - s0.ts) / dn));

      pMap.clear();
      for (let i = 0; i < s0.players.length; i++) pMap.set(s0.players[i].id, s0.players[i]);

      pOut.length = s1.players.length;
      for (let i = 0; i < s1.players.length; i++) {
        const b = s1.players[i];
        const a = pMap.get(b.id) || b;
        const m = Math.hypot(b.x - a.x, b.z - a.z) > 16 ? 1 : alpha;
        const d = pOut[i] || (pOut[i] = {});
        d.id = b.id; d.c = b.c;
        d.x = lerp(a.x, b.x, m); d.y = lerp(a.y, b.y, m); d.z = lerp(a.z, b.z, m);
        d.yaw = lerpAngle(a.yaw, b.yaw, m);
        d.p = lerp(a.p, b.p, m); d.r = lerp(a.r, b.r, m);
        d.br = lerp(a.br, b.br, m); d.bp = lerp(a.bp, b.bp, m);
        d.st = lerp(a.st, b.st, m); d.ws = lerp(a.ws, b.ws, m);
        d.bk = b.bk === 1; d.spd = b.spd; d.fwd = lerp(a.fwd, b.fwd, m);
        d.gr = b.gr; d.rpm = lerp(a.rpm, b.rpm, m);
        d.sl = b.sl; d.sf = b.sf;
        d.dr = b.dr === 1; d.du = b.du === 1; d.sn = b.sn === 1; d.wa = b.wa === 1; d.rd = b.rd === 1;
        d.zc = b.zc; d.cy = lerp(a.cy, b.cy, m);
      }

      nOut.length = s1.npcs.length;
      for (let i = 0; i < s1.npcs.length; i++) {
        const b = s1.npcs[i];
        const a = s0.npcs[i] || b;
        const m = Math.hypot(b[0] - a[0], b[2] - a[2]) > 16 ? 1 : alpha;
        const d = nOut[i] || (nOut[i] = {});
        d.x = lerp(a[0], b[0], m); d.y = lerp(a[1], b[1], m); d.z = lerp(a[2], b[2], m);
        d.pitch = lerp(a[3], b[3], m); d.yaw = lerpAngle(a[4], b[4], m);
        d.braking = b[5] === 1; d.wheelSpin = lerp(a[6], b[6], m); d.bodyRoll = lerp(a[7], b[7], m);
        d.colorIdx = b[8] || 0;
      }
      retObj.myId = myId;
      retObj.gates = Array.isArray(s1.g) ? s1.g : null;
      return retObj;
    },
    getMode: () => mode,
    getServerUrl: () => serverUrl,
    getStatus: () => status,
    getRtt: () => rtt,
    getPlayerId: () => myId,
    isConnected: () => status === 'connected' && myId !== null,
  };
}
