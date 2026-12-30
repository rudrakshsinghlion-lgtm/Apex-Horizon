// Progressive Web App installer & offline asset pack manager
export function initPwa() {
  const btnInstall = document.getElementById('btn-install');
  const lblInstall = document.getElementById('label-install');
  const installDot = document.getElementById('install-dot');
  const modal = document.getElementById('pwa-modal');
  const btnClose = document.getElementById('btn-close-pwa');
  const btnNative = document.getElementById('btn-pwa-native');
  const btnCache = document.getElementById('btn-pwa-cache');
  const btnSplashInstall = document.getElementById('btn-splash-install');
  const pwaStatus = document.getElementById('pwa-status');
  const pwaHint = document.getElementById('pwa-hint');
  const cacheBar = document.getElementById('pwa-cache-bar');
  const cacheText = document.getElementById('pwa-cache-text');

  if (!btnInstall || !modal) return;

  let deferredPrompt = null;
  let swReg = null;
  let caching = false;

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;

  const isIos = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function syncUi() {
    const installed = isStandalone();
    if (installed) {
      lblInstall.textContent = 'APP';
      installDot.className = 'srv-dot on';
      btnInstall.classList.remove('pwa-ready');
      btnNative.classList.add('hidden-el');
      btnSplashInstall?.classList.add('hidden-el');
      pwaStatus.textContent = 'Apex Horizon 3D is installed as an app on this device.';
      pwaHint.textContent = 'Use the offline pack below to keep all 3D models, HDRIs, and PBR textures cached for airplane-mode play.';
    } else if (deferredPrompt) {
      lblInstall.textContent = 'GET';
      installDot.className = 'srv-dot wait';
      btnInstall.classList.add('pwa-ready');
      btnNative.classList.remove('hidden-el');
      btnSplashInstall?.classList.remove('hidden-el');
      pwaStatus.textContent = 'Ready to install Apex Horizon 3D onto your device.';
      pwaHint.textContent = 'Tap Install App to add it to your Home Screen or desktop for instant full-screen launch.';
    } else if (isIos()) {
      lblInstall.textContent = 'GET';
      installDot.className = 'srv-dot';
      btnInstall.classList.remove('pwa-ready');
      btnNative.classList.add('hidden-el');
      btnSplashInstall?.classList.add('hidden-el');
      pwaStatus.textContent = 'Install Apex Horizon 3D on iPhone / iPad.';
      pwaHint.textContent = 'Tap Safari Share (square with arrow), then choose "Add to Home Screen" for full-screen app mode.';
    } else {
      lblInstall.textContent = 'APP';
      installDot.className = 'srv-dot';
      btnInstall.classList.remove('pwa-ready');
      btnNative.classList.add('hidden-el');
      btnSplashInstall?.classList.add('hidden-el');
      pwaStatus.textContent = 'Play & save Apex Horizon 3D for offline use.';
      pwaHint.textContent = 'Open your browser menu (⋮ or address bar install icon) and choose "Install app" or "Add to Home screen".';
    }
  }

  async function triggerInstall() {
    if (!deferredPrompt) {
      modal.classList.remove('hidden');
      checkCacheStatus();
      return;
    }
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') {
        pwaStatus.textContent = 'Installing Apex Horizon 3D...';
        modal.classList.add('hidden');
      }
    } catch (_) {
      // User dismissed or browser declined
    }
    syncUi();
  }

  function postToSw(msg) {
    const target = swReg?.active || navigator.serviceWorker?.controller;
    if (target) {
      target.postMessage(msg);
      return true;
    }
    return false;
  }

  function checkCacheStatus() {
    if (!('serviceWorker' in navigator)) {
      cacheText.textContent = 'Offline caching is not supported in this browser.';
      return;
    }
    postToSw({ type: 'CHECK_CACHE' });
  }

  function startOfflinePack() {
    if (caching) return;
    if (!postToSw({ type: 'CACHE_ALL' })) {
      cacheText.textContent = 'Service worker is still starting — try again in a second.';
      return;
    }
    caching = true;
    btnCache.disabled = true;
    btnCache.textContent = 'DOWNLOADING...';
    cacheText.textContent = 'Caching 3D models, HDRIs & PBR textures...';
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    syncUi();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    syncUi();
    modal.classList.add('hidden');
  });

  btnInstall.addEventListener('click', () => {
    syncUi();
    modal.classList.remove('hidden');
    checkCacheStatus();
  });
  btnSplashInstall?.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerInstall();
  });
  btnNative.addEventListener('click', triggerInstall);
  btnCache.addEventListener('click', startOfflinePack);
  btnClose.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });

  // === IMMERSIVE FULLSCREEN (hides Android status bar & navigation bar!) ===
  const btnFs = document.getElementById('btn-fullscreen');
  const lblFs = document.getElementById('label-fullscreen');
  let userExitedFs = false;

  const isFsActive = () =>
    Boolean(document.fullscreenElement || document.webkitFullscreenElement);

  function syncFsUi() {
    if (!lblFs) return;
    lblFs.textContent = isFsActive() ? 'EXIT' : 'FS';
  }

  async function requestImmersive() {
    if (isFsActive()) return;
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await el.requestFullscreen();
        }
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (_) {
      // Browser declined (e.g., iOS Safari without fullscreen element support)
    }
    syncFsUi();
  }

  async function toggleFullscreen() {
    if (isFsActive()) {
      userExitedFs = true;
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } catch (_) {}
    } else {
      userExitedFs = false;
      await requestImmersive();
    }
    syncFsUi();
  }

  btnFs?.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });
  document.addEventListener('fullscreenchange', syncFsUi);
  document.addEventListener('webkitfullscreenchange', syncFsUi);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '')) toggleFullscreen(); });
  // When launched from Home Screen as PWA, automatically hide status & navigation bar on first tap!
  window.addEventListener('pointerdown', () => {
    if (isStandalone() && !userExitedFs && !isFsActive()) {
      requestImmersive();
    }
  }, { passive: true });
  syncFsUi();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      const d = event.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'CACHE_PROGRESS' || d.type === 'CACHE_DONE') {
        const pct = d.total ? Math.round((d.done / d.total) * 100) : 0;
        cacheBar.style.width = `${pct}%`;
        cacheText.textContent = d.type === 'CACHE_DONE'
          ? `Offline ready: ${d.done}/${d.total} game files saved.`
          : `Saving offline files: ${d.done}/${d.total} (${pct}%)`;
        if (d.type === 'CACHE_DONE') {
          caching = false;
          btnCache.disabled = false;
          btnCache.textContent = 'OFFLINE READY ✓';
          installDot.className = 'srv-dot on';
        }
      } else if (d.type === 'CACHE_STATUS') {
        const pct = d.total ? Math.round((d.cached / d.total) * 100) : 0;
        cacheBar.style.width = `${pct}%`;
        if (d.cached >= d.total && d.total > 0) {
          cacheText.textContent = `Offline ready: ${d.cached}/${d.total} game files saved.`;
          btnCache.textContent = 'OFFLINE READY ✓';
          installDot.className = 'srv-dot on';
        } else {
          cacheText.textContent = `${d.cached}/${d.total} files cached (${pct}%). Full offline pack is ~34 MB.`;
          btnCache.textContent = 'DOWNLOAD OFFLINE PACK (~34 MB)';
        }
      }
    });

    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then((reg) => {
        swReg = reg;
        if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        setTimeout(checkCacheStatus, 600);
      })
      .catch((err) => {
        cacheText.textContent = `Service worker unavailable: ${err.message}`;
      });
  } else {
    cacheText.textContent = 'Serve over HTTPS (or localhost) to enable offline app install.';
  }

  syncUi();
  window.__apexPwa = {
    open: () => { syncUi(); modal.classList.remove('hidden'); checkCacheStatus(); },
    close: () => modal.classList.add('hidden'),
    downloadOfflinePack: startOfflinePack,
    getState: async () => ({
      standalone: isStandalone(),
      hasPrompt: Boolean(deferredPrompt),
      swControlled: Boolean(navigator.serviceWorker?.controller),
      caches: 'caches' in window ? await caches.keys() : [],
    }),
  };
}
