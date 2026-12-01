// Renders og/og-card.html to ../og-card.png at 1200×630. Run: node og/make_og.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.join(__dirname, 'og-card.html'));
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(__dirname, '..', 'og-card.png') });
  await b.close();
})();
