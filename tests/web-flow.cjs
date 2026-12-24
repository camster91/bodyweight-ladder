// Real-browser checks of dist/, the exact files the public website serves.
// Uses made-up progress in throwaway browser profiles.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium, webkit } = require('playwright');
const root = path.join(__dirname, '..', 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

// Same page addresses as Cloudflare: /privacy.html goes to /privacy.
function startServer() {
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (/^\/\w+\.html$/.test(pathname)) return res.writeHead(307, { Location: pathname === '/index.html' ? '/' : pathname.slice(0, -5) }).end();
    let file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    if (!path.extname(file)) file += '.html';
    fs.readFile(file, (error, bytes) => res.writeHead(error ? 404 : 200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(error ? '' : bytes));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ url: `http://localhost:${server.address().port}/`, stop: () => new Promise(done => { server.close(done); server.closeAllConnections(); }) })));
}

const DAY = 86400000;
const toppedOut = () => ({ v: 2, levels: { push: 'push:push-up' }, log: [4, 2].map(days => ({ ts: Date.now() - days * DAY, t: 'push', k: 'push:push-up', sets: [12, 12, 12] })), prefs: { setupDone: true, equipment: { floor: true, wall: true, counter: true } }, routines: [{ id: 'qa', name: 'QA workout', items: ['push'] }] });
const read = page => page.evaluate(() => JSON.parse(localStorage.getItem('bwl-state')));

async function withPage(engine, options, seed, work) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
    if (seed) await context.addInitScript(state => {
      if (localStorage.getItem('bwl-state')) return;
      localStorage.setItem('bwl-state', JSON.stringify(state));
      localStorage.setItem('bwl-filter', 'r:qa');
    }, seed);
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    await work(page, errors);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
const noSideScroll = async (page, where) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${where} scrolls sideways`);

async function firstVisit(engine, viewport, url) {
  await withPage(engine, { viewport }, null, async page => {
    const failed = [];
    page.on('response', response => { if (response.status() >= 400) failed.push(response.url()); });
    await page.goto(url);
    await page.locator('.onboard').waitFor();
    await noSideScroll(page, 'Setup');
    assert.equal(await page.locator('.web-home-tip').count(), 0, 'Only iPhone and iPad get the Home Screen tip');
    for (const [name, heading] of [['Privacy', 'Privacy policy'], ['Support', 'Beta support']]) {
      const link = page.locator('.web-legal a', { hasText: name });
      assert((await link.boundingBox()).height >= 44, `${name} link is easy to tap`);
      await link.click();
      assert.equal(await page.locator('h1').innerText(), heading);
      await noSideScroll(page, name);
      await page.goBack();
      await page.locator('.onboard').waitFor();
    }
    assert.deepEqual(failed, []);
  });
}

async function stepUp(engine, viewport, url) {
  await withPage(engine, { viewport }, toppedOut(), async page => {
    await page.goto(url);
    const offer = page.locator('.focus-stage > .step-offer'), button = offer.locator('button');
    await offer.waitFor();
    assert.equal(await page.locator('.focus-exercise h2').innerText().then(text => text.toLowerCase()), 'push-up');
    await noSideScroll(page, 'Workout with the step-up offer');
    const boxes = await page.evaluate(() => Object.fromEntries(['.step-offer', '.focus-exercise', '.focus-counter', '.focus-actions', '.focus-set-path'].map(selector => { const r = document.querySelector('.focus-stage ' + selector).getBoundingClientRect(); return [selector, { left: r.left, top: r.top, right: r.right, bottom: r.bottom }]; })));
    const a = boxes['.step-offer'];
    for (const [selector, b] of Object.entries(boxes)) if (selector !== '.step-offer') assert(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1, `The offer covers ${selector}: ${JSON.stringify({ a, b })}`);
    assert((await button.boundingBox()).height >= 44);
    await button.click();
    assert.equal((await read(page)).levels.push, 'push:' + await page.evaluate(() => keyOf(findTrack('push'), lvlOf(findTrack('push'))).split(':')[1]));
    assert.notEqual((await read(page)).levels.push, 'push:push-up');
    assert.notEqual((await page.locator('.focus-exercise h2').innerText()).toLowerCase(), 'push-up');
    assert.equal(await offer.count(), 0, 'The offer goes away once taken');
    await page.locator('#focusPrimary').click();
    await page.reload();
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('bwl-focus')))).items[0].values.length, 1);
  });
}

async function iphoneTip(url) {
  const { devices } = require('playwright');
  await withPage(webkit, devices['iPhone 13'], null, async page => {
    await page.goto(url);
    const tip = page.locator('.web-home-tip');
    await tip.waitFor();
    await noSideScroll(page, 'Setup with the Home Screen tip');
    await tip.locator('button').click();
    await page.reload();
    await page.locator('.onboard').waitFor();
    assert.equal(await tip.count(), 0, 'The tip stays dismissed');
  });
  await withPage(webkit, devices['iPhone 13'], toppedOut(), async page => {
    await page.goto(url);
    await page.locator('.focus-stage').waitFor();
    assert.equal(await page.locator('.web-home-tip').count(), 0, 'No tip once progress exists: a Home Screen copy starts empty');
  });
}

async function offline(engine, viewport) {
  const server = await startServer();
  let running = true;
  try {
    await withPage(engine, { viewport }, toppedOut(), async page => {
      await page.goto(server.url);
      const pictures = JSON.parse(fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/PICTURE_FILES = (\[.*?\]);/)[1]).length;
      const deadline = Date.now() + 30000;
      while (await page.evaluate(async () => { const name = (await caches.keys()).find(key => key.startsWith('ladder-pictures-')); return name ? (await (await caches.open(name)).keys()).length : 0; }) < pictures) {
        assert(Date.now() < deadline, 'Pictures are saved for offline use');
        await page.waitForTimeout(200);
      }
      await server.stop(); running = false;
      await page.reload();
      await page.locator('#focusPrimary').click();
      await page.locator('[data-focus="skip"]').click();
      assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('bwl-focus')))).items[0].values.length, 1);
      await page.locator('#tab-ladders').click();
      await page.waitForFunction(() => [...document.images].filter(image => image.loading !== 'lazy').every(image => image.complete));
      const broken = await page.evaluate(() => [...document.images].filter(image => image.complete && !image.naturalWidth && image.getAttribute('src')).map(image => image.src));
      assert.deepEqual(broken, []);
      assert.equal(await page.locator('#appProblemNotice').count(), 0);
    });
  } finally { if (running) await server.stop(); }
}

(async () => {
  const server = await startServer();
  const phone = { width: 390, height: 844 }, small = { width: 320, height: 640 }, sideways = { width: 844, height: 390 }, computer = { width: 1440, height: 1000 };
  let failed = 0;
  const check = async (name, work) => { try { await work(); console.log('PASS ' + name); } catch (error) { failed++; console.log('FAIL ' + name + '\n' + error.stack); } };
  for (const [name, engine] of [['Chrome', chromium], ['Safari', webkit]]) for (const [size, viewport] of Object.entries({ phone, small, sideways, computer })) {
    await check(`${name} ${size}: first visit, privacy and support pages`, () => firstVisit(engine, viewport, server.url));
    await check(`${name} ${size}: two topped-out days offer the next step, and taking it sticks`, () => stepUp(engine, viewport, server.url));
  }
  await check('iPhone: Home Screen tip shows before any progress only', () => iphoneTip(server.url));
  await check('Chrome phone: opens, shows pictures and logs a set with no signal', () => offline(chromium, phone));
  await check('Chrome computer: opens, shows pictures and logs a set with no signal', () => offline(chromium, computer));
  await server.stop();
  process.exitCode = failed ? 1 : 0;
})();
