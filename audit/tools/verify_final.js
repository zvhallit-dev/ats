const { chromium } = require('playwright');

const pages = ['index.html','our-dna.html','your-journey.html','the-hub.html','join-our-network.html','lets-talk.html'];

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox', '--headless=new'] });
  let allOk = true;
  for (const page_ of pages) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push('PAGEERROR: ' + err.message));
    await page.goto(`http://127.0.0.1:8794/${page_}`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1200);

    const result = await page.evaluate(() => {
      const h1s = document.querySelectorAll('h1');
      const nav = document.querySelectorAll('header nav a');
      return {
        title: document.title,
        htmlLang: document.documentElement.getAttribute('lang'),
        h1Count: h1s.length,
        h1Text: h1s[0] ? h1s[0].textContent.trim().slice(0, 50) : null,
        navCount: nav.length,
        dcBooted: !!window.__dcContentKeyed,
        xdcRaw: !!document.querySelector('x-dc'),
        skipLink: !!document.querySelector('a[href="#top"]')?.textContent.includes('Skip'),
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        ogImage: document.querySelector('meta[property="og:image"]')?.content,
        favicon: !!document.querySelector('link[rel="icon"]'),
      };
    });

    const navLink = await page.$('header nav a[href="Our DNA.dc.html"], header nav a[href="RBA Business Services.dc.html#top"]');
    let navHeight = null;
    if (navLink) {
      navHeight = await navLink.evaluate(el => Math.round(el.getBoundingClientRect().height));
    }

    console.log(`\n=== ${page_} ===`);
    console.log(JSON.stringify(result));
    console.log('nav link height:', navHeight);
    console.log('console/page errors:', errors.length ? errors : 'none');
    if (errors.length) allOk = false;
    if (!result.dcBooted || result.xdcRaw) { console.log('!!! FAILED TO BOOT PROPERLY'); allOk = false; }

    await page.screenshot({ path: `/home/user/ats/audit/tools/final_${page_.replace('.html','')}.png`, fullPage: true });
    await page.close();
  }
  console.log('\n\nALL OK:', allOk);
  await browser.close();
})();
