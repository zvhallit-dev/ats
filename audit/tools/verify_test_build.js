const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox', '--headless=new'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const consoleErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', err => consoleErrors.push('PAGEERROR: ' + err.message));
  await page.goto('http://127.0.0.1:8793/index.html', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500);

  const result = await page.evaluate(() => {
    const h1 = document.querySelector('h1');
    const nav = document.querySelectorAll('header nav a');
    const reactLoaded = !!window.React;
    const reactDomLoaded = !!window.ReactDOM;
    const dcBooted = !!window.__dcContentKeyed;
    const xdc = document.querySelector('x-dc');
    return {
      h1: h1 ? h1.textContent.trim().slice(0, 60) : null,
      navCount: nav.length,
      reactLoaded, reactDomLoaded, dcBooted,
      xdcStillRaw: !!xdc,
      bodyChildCount: document.body.children.length,
      title: document.title,
    };
  });
  console.log('RESULT:', JSON.stringify(result, null, 2));
  console.log('CONSOLE ERRORS:', consoleErrors.length ? consoleErrors : 'none');

  // check hover style actually applied (nav link background on hover)
  const navLink = await page.$('header nav a[href="Our DNA.dc.html"]');
  if (navLink) {
    const before = await navLink.evaluate(el => getComputedStyle(el).backgroundColor);
    await navLink.hover();
    await page.waitForTimeout(200);
    const after = await navLink.evaluate(el => getComputedStyle(el).backgroundColor);
    console.log('nav hover bg before/after:', before, '/', after);
  } else {
    console.log('nav link not found for hover test');
  }

  await page.screenshot({ path: '/home/user/ats/audit/tools/test_build_screenshot.png', fullPage: false });
  await browser.close();
})();
