const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const screenshotDirectory = process.env.SITE_SCREENSHOTS;
if (screenshotDirectory) fs.mkdirSync(screenshotDirectory, { recursive: true });

async function assertTheme(page, theme) {
  await page.locator(`html[data-theme="${theme}"]`).waitFor({ state: 'attached' });
  const found = await page.locator('html').getAttribute('data-theme');
  if (found !== theme) throw new Error(`expected ${theme}, found ${found}`);
  const button = page.getByRole('button', { name: 'Toggle dark mode', exact: true });
  if (!await button.isVisible()) throw new Error('theme control is hidden');
  if (await button.getAttribute('aria-pressed') !== String(theme === 'dark')) {
    throw new Error('theme control does not expose its selected state');
  }
  for (const logo of await page.locator('.logo-' + theme).all()) {
    if (!await logo.isVisible()) throw new Error('wrong logo variant');
    if (!await logo.evaluate(img => img.complete && img.naturalWidth > 0)) throw new Error('logo failed to load');
  }
  const other = theme === 'light' ? 'dark' : 'light';
  for (const logo of await page.locator('.logo-' + other).all()) {
    if (await logo.isVisible()) throw new Error('both logo variants are visible');
  }
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined, headless: true });
  try {
    const errors = [];
    const context = await browser.newContext({ colorScheme: 'light' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    for (const [name, width, height] of [['desktop', 1440, 1000], ['tablet', 820, 1100], ['mobile', 390, 844], ['small-mobile', 320, 740]]) {
      await page.setViewportSize({ width, height });
      await page.goto(url, { waitUntil: 'load' });
      for (const theme of ['light', 'dark']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) {
          await page.getByRole('button', { name: 'Toggle dark mode', exact: true }).click();
        }
        await assertTheme(page, theme);
        const layout = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          fontSize: getComputedStyle(document.body).fontSize,
          fontFamily: getComputedStyle(document.body).fontFamily,
          background: getComputedStyle(document.body).backgroundColor,
        }));
        if (layout.overflow) throw new Error(`${name}/${theme}: horizontal page overflow`);
        if (layout.fontSize !== '16px') throw new Error('unexpected body type size');
        if (screenshotDirectory) {
          await page.screenshot({ path: path.join(screenshotDirectory, `${name}-${theme}.png`), fullPage: true });
        }
        console.log(`${name}/${theme}: layout, control and logo passed`);
      }
      await page.getByRole('link', { name: 'Software', exact: true }).click();
      if (new URL(page.url()).hash !== '#software') throw new Error('section navigation failed');
    }
    await page.goto(url);
    await assertTheme(page, 'dark');
    await page.getByRole('button', { name: 'Toggle dark mode', exact: true }).press('Enter');
    await assertTheme(page, 'light');
    await page.reload();
    await assertTheme(page, 'light');
    console.log('Keyboard control and saved preference after reload passed');
    await context.close();

    const systemContext = await browser.newContext({ colorScheme: 'dark' });
    const systemPage = await systemContext.newPage();
    await systemPage.goto(url);
    await assertTheme(systemPage, 'dark');
    await systemPage.emulateMedia({ colorScheme: 'light' });
    await assertTheme(systemPage, 'light');
    await systemPage.getByRole('button', { name: 'Toggle dark mode', exact: true }).click();
    await systemPage.emulateMedia({ colorScheme: 'dark' });
    await systemPage.emulateMedia({ colorScheme: 'light' });
    await assertTheme(systemPage, 'dark');
    console.log('System preference and manual override passed');
    await systemContext.close();

    const restrictedContext = await browser.newContext({ colorScheme: 'light' });
    await restrictedContext.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('disabled', 'SecurityError'); } });
    });
    const restrictedPage = await restrictedContext.newPage();
    await restrictedPage.goto(url);
    await assertTheme(restrictedPage, 'light');
    await restrictedPage.getByRole('button', { name: 'Toggle dark mode', exact: true }).click();
    await assertTheme(restrictedPage, 'dark');
    console.log('Control with local storage disabled passed');
    await restrictedContext.close();

    const noJsContext = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
    const noJsPage = await noJsContext.newPage();
    await noJsPage.goto(url);
    if (await noJsPage.locator('#theme-toggle').isVisible()) throw new Error('inactive control visible without JavaScript');
    for (const logo of await noJsPage.locator('.logo-dark').all()) {
      if (!await logo.isVisible()) throw new Error('system dark theme fails without JavaScript');
    }
    console.log('No-JavaScript page rendering passed');
    await noJsContext.close();
    if (errors.length) throw new Error(errors.join('\n'));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
