const { chromium } = require('playwright');
const pages = ['index.html','our-dna.html','your-journey.html','the-hub.html','join-our-network.html','lets-talk.html'];
const breakpoints = [['mobile',375,812],['tablet',768,1024],['desktop',1440,900]];

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox','--headless=new'] });
  let issues = 0;
  for (const file of pages) {
    for (const [bp,w,h] of breakpoints) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      await page.goto(`http://127.0.0.1:8794/${file}`, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(500);
      const data = await page.evaluate(() => {
        const doc = document.documentElement;
        const navLinks = Array.from(document.querySelectorAll('header nav a')).slice(0,5);
        const heights = navLinks.map(el => Math.round(el.getBoundingClientRect().height));
        return { hScroll: doc.scrollWidth > doc.clientWidth + 2, navHeights: heights };
      });
      if (data.hScroll || data.navHeights.some(h => h < 40)) {
        console.log(file, bp, JSON.stringify(data));
        issues++;
      }
      await page.close();
    }
  }
  console.log(issues === 0 ? 'ALL CLEAR: no horizontal scroll, all nav targets >= 40px' : `${issues} issues found`);
  await browser.close();
})();
