// One ordinary first visit to the public website: set up, log a set, reload, then open every page.
// Fresh throwaway browser profiles, so nothing here touches anyone's progress. Run by hand only.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const url = 'https://bodyweight.ashbi.ca/';
const sizes = { phone: { width: 390, height: 844 }, computer: { width: 1440, height: 1000 } };

async function visit(engine, viewport) {
  const browser = await engine.launch();
  try {
    const page = await (await browser.newContext({ viewport, reducedMotion: 'reduce' })).newPage(), problems = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => problems.push(error.message));
    page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
    const button = name => page.getByRole('button', { name, exact: true });
    const clean = async where => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${where} scrolls sideways`);
      assert.equal(await page.locator('#appProblemNotice').count(), 0, `${where} shows the problem notice`);
      assert.deepEqual(problems, [], where);
    };
    await page.goto(url);
    await button('Set up my workout').click();
    for (let step = 0; step < 3; step++) { await clean(`Setup step ${step + 1}`); await button('Continue').click(); }
    await button('Start my workout').click();
    await button('Complete set').click();
    await clean('Workout');
    await button('Workout options').click();
    await button('Finish for today').click();
    await button('Save & finish for today').click();
    await page.reload();
    await page.getByText('1 exercise · 1 set saved').waitFor();
    await page.locator('#tab-ladders').click();
    const shown = page.locator('main img:visible'); // Closed sections load their pictures when opened.
    for (const image of await shown.all()) await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll('main img')].every(image => !image.getClientRects().length || image.complete));
    const pictures = await shown.evaluateAll(images => images.map(image => image.naturalWidth > 0));
    assert(pictures.length > 10 && pictures.every(Boolean), `Pictures loaded: ${pictures.filter(Boolean).length} of ${pictures.length}`);
    await clean('Exercises');
    for (const name of ['privacy', 'support']) { assert.equal((await page.goto(`${url}${name}.html`)).status(), 200); await clean(name); }
    return pictures.length;
  } finally { await browser.close(); }
}

(async () => {
  const only = process.argv[2]; // "Chrome" or "Safari"; both without it.
  for (const [name, engine] of [['Chrome', chromium], ['Safari', webkit]].filter(([name]) => !only || name === only)) for (const [size, viewport] of Object.entries(sizes)) {
    try { console.log(`PASS ${name} ${size}: workout saved, ${await visit(engine, viewport)} exercise pictures loaded`); }
    catch (error) { process.exitCode = 1; console.log(`FAIL ${name} ${size}\n${error.stack}`); }
  }
})();
