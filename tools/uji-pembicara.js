// Uji jendela pembicara: buka lewat tombol S, sinkron dua arah, tangkap layar.
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const main = await ctx.newPage();
  const err = [];
  main.on('pageerror', (e) => err.push('main: ' + e.message));
  await main.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/') + '#2');
  await main.waitForTimeout(800);
  const [sp] = await Promise.all([ctx.waitForEvent('page'), main.keyboard.press('s')]);
  sp.on('pageerror', (e) => err.push('speaker: ' + e.message));
  await sp.setViewportSize({ width: 1440, height: 860 });
  await sp.waitForTimeout(1200);
  const a = await sp.evaluate(() => ({ i: window.__deck.state.i, title: document.getElementById('sp-title').textContent, notes: document.getElementById('sp-notes').textContent.slice(0, 80) }));
  await main.keyboard.press('ArrowRight');           // utama -> slide 3
  await main.waitForTimeout(600);
  const b1 = await sp.evaluate(() => window.__deck.state);
  await sp.click('#sp-next-btn');                     // pembicara -> langkah 1 slide 3
  await sp.waitForTimeout(600);
  const c = await main.evaluate(() => window.__deck.state);
  await sp.screenshot({ path: path.join(require('os').tmpdir(), 'mitra-pembicara.png') });
  console.log(JSON.stringify({ awal: a, setelahUtamaMaju: { i: b1.i, step: b1.step }, setelahPembicaraMaju: { i: c.i, step: c.step }, galat: err }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
