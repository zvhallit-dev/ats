const { chromium } = require('playwright');

const pages = [
  ['home', 'RBA_Business_Services_standalone.html'],
  ['ourdna', 'Our_DNA_standalone.html'],
  ['yourjourney', 'Your_Journey_standalone.html'],
  ['thehub', 'The_Hub_standalone.html'],
  ['joinnetwork', 'Join_Our_Network_standalone.html'],
  ['letstalk', 'Lets_Talk_standalone.html'],
];
const breakpoints = [
  ['mobile', 375, 812],
  ['tablet', 768, 1024],
  ['desktop', 1440, 900],
];

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox', '--headless=new'] });
  const results = {};
  for (const [name, file] of pages) {
    results[name] = {};
    for (const [bp, w, h] of breakpoints) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      await page.goto(`http://127.0.0.1:8792/${encodeURIComponent(file)}`, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(800);
      const data = await page.evaluate(() => {
        const doc = document.documentElement;
        const hScroll = doc.scrollWidth > doc.clientWidth + 2;
        // touch targets: nav links + buttons
        const targets = Array.from(document.querySelectorAll('header a, header button, nav a, main button, main a[href]'));
        const small = [];
        for (const el of targets) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24)) {
            small.push({ text: (el.textContent || '').trim().slice(0,30), w: Math.round(r.width), h: Math.round(r.height) });
          }
        }
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          hScroll,
          smallTargetsCount: small.length,
          smallTargetsSample: small.slice(0, 5),
        };
      });
      results[name][bp] = data;
      await page.close();
    }
  }
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
