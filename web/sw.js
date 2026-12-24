// Lets the hosted web app open and log workouts with no signal.
// scripts/build-web.cjs fills in the versions and file lists.
const SHELL = 'ladder-shell-__SHELL_VERSION__';
const PICTURES = 'ladder-pictures-__PICTURES_VERSION__';
const SHELL_FILES = __SHELL_FILES__;
const PICTURE_FILES = __PICTURE_FILES__;
const NETWORK_WAIT_MS = 4000;

const fresh = file => new Request(file, { cache: 'no-cache' });

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL)
    .then(cache => cache.addAll(SHELL_FILES.map(fresh)))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names
      .filter(name => name.startsWith('ladder-') && name !== SHELL && name !== PICTURES)
      .map(name => caches.delete(name))))
    .then(() => self.clients.claim()));
});

// The page asks for this after it has loaded, so pictures never slow the first visit.
// A picture that fails is tried again on the next visit.
async function savePictures() {
  const cache = await caches.open(PICTURES);
  const queue = PICTURE_FILES.slice();
  const worker = async () => {
    for (let file; (file = queue.shift());) {
      if (await cache.match(file)) continue;
      try {
        const response = await fetch(fresh(file));
        if (response.ok) await cache.put(file, response);
      } catch (_) { return; } // Offline again: stop until the next visit.
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
self.addEventListener('message', event => {
  if (event.data === 'save-pictures') event.waitUntil(savePictures());
});

// Newest app when the network answers, the saved app when it is slow, down or missing.
async function openApp(event) {
  const cache = await caches.open(SHELL);
  const saved = await cache.match('./');
  const live = fetch(event.request).then(async response => {
    if (response.ok && !response.redirected) await cache.put('./', response.clone());
    return response;
  });
  if (!saved) return live;
  const answer = live.then(response => response.status >= 500 ? saved : response, () => saved);
  event.waitUntil(answer);
  return Promise.race([answer, new Promise(done => setTimeout(done, NETWORK_WAIT_MS, saved))]);
}

async function openFile(request) {
  const saved = await caches.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    const copy = response.clone();
    caches.open(PICTURES).then(cache => cache.put(request, copy)).catch(() => {}); // A full disk must not hide the picture.
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const file = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (request.mode === 'navigate') {
    if (file === '' || file === 'index.html') event.respondWith(openApp(event));
    return;
  }
  if (/^(img|assets)\//.test(file) || file === 'manifest.webmanifest') event.respondWith(openFile(request));
});
