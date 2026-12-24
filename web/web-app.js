/* Extras for the hosted web version only. The phone apps and the claude.ai copy don't include this file. */
(() => {
  'use strict';
  const TIP_KEY = 'bwl-home-tip';
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const appleTouch = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const read = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };

  document.querySelector('.support-entry').insertAdjacentHTML('afterend',
    '<p class="web-legal"><a href="privacy.html">Privacy</a><a href="support.html">Support</a></p>');

  // Safari can clear a website's saved data after a while without a visit. A Home Screen copy is
  // treated as an app but starts with its own empty storage, so say this before any progress exists.
  if (appleTouch && !installed && !read(TIP_KEY) && !read('bwl-state')?.includes('"ts":')) {
    const tip = document.createElement('section');
    tip.className = 'web-home-tip';
    tip.setAttribute('aria-label', 'Keep your progress');
    tip.innerHTML = '<p><b>Do this first to keep your progress.</b> Tap Share, then Add to Home Screen, and open Ladder from the new icon. Safari can clear a website’s saved data if you don’t visit for a while.</p><button type="button">Got it</button>';
    tip.querySelector('button').addEventListener('click', () => {
      try { localStorage.setItem(TIP_KEY, '1'); } catch (_) { /* It shows again next time. */ }
      tip.remove();
    });
    document.querySelector('.wrap').prepend(tip);
  }

  if (installed) navigator.storage?.persist?.().catch(() => {});

  // The app works without this. It only adds opening with no signal.
  if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('sw.js');
      const ready = await navigator.serviceWorker.ready;
      if (!navigator.connection?.saveData) ready.active.postMessage('save-pictures');
    } catch (_) { /* No offline copy this time; the next visit tries again. */ }
  });
})();
