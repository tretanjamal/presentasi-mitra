// Uji teleprompter: klip diputar di jendela utama, baris narasi di jendela pembicara ikut tersorot.
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const main = await ctx.newPage();
  const err = [];
  main.on('pageerror', (e) => err.push('main: ' + e.message));
  await main.goto('file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/') + '#5');
  await main.waitForTimeout(800);
  const [sp] = await Promise.all([ctx.waitForEvent('page'), main.keyboard.press('s')]);
  sp.on('pageerror', (e) => err.push('speaker: ' + e.message));
  await sp.setViewportSize({ width: 1440, height: 860 });
  await sp.waitForTimeout(1000);
  const sebelum = await sp.evaluate(() => ({ baris: document.querySelectorAll('#sp-notes .tl').length, info: (document.getElementById('tele-next') || {}).textContent }));
  await main.keyboard.press('ArrowRight');            // langkah 1 = putar klip
  await main.waitForTimeout(6500);
  const hasil = await sp.evaluate(() => {
    const now = document.querySelector('#sp-notes .tl.is-now');
    return { indeks: now ? +now.getAttribute('data-k') : -1, teks: now ? now.querySelector('.nn').textContent : '', info: document.getElementById('tele-next').textContent };
  });
  const t = await main.evaluate(() => document.getElementById('clip').currentTime);
  await sp.screenshot({ path: path.join(require('os').tmpdir(), 'mitra-teleprompter.png') });
  await main.keyboard.press('ArrowRight');            // lanjut ke slide 6, klip berhenti
  await main.waitForTimeout(500);
  const jeda = await main.evaluate(() => document.getElementById('clip').paused);
  console.log(JSON.stringify({ sebelum, waktuKlip: +t.toFixed(2), sorotan: hasil, klipBerhentiSaatPindah: jeda, galat: err }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
