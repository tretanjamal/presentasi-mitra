// Menangkap setiap slide dan langkahnya (1920x1080) untuk QA dan PDF cadangan.
// Pakai (dari folder gim, CPU dibatasi):
//   set NODE_PATH=E:\GAME KUUUU\Ruang Murid\15. Writing about Rooms and Objects\node_modules
//   tools\uji-ringan.cmd presentasi-mitra\tools\tangkap.js [folder-hasil] [lebarxtinggi]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const out = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'mitra-slides'));
  const [w, h] = (process.argv[3] || '1920x1080').split('x').map(Number);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const log = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', (e) => log.push('pageerror: ' + e.message));
  p.on('requestfailed', (r) => log.push('requestfailed: ' + r.url()));
  const luar = [];
  p.on('request', (r) => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:')) luar.push(u); });
  const url = 'file:///' + path.resolve(__dirname, '..', 'index.html').replace(/\\/g, '/');
  await p.goto(url);
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.evaluate(() => { window.__capture = true; });   // galeri tidak bergeser sendiri saat ditangkap
  await p.addStyleTag({ content: '*{transition:none!important;animation-play-state:paused!important}#hud,#progress{display:none!important}' });
  const n = await p.evaluate(() => window.__deck.slides.length);
  const daftar = [];
  for (let i = 0; i < n; i++) {
    const steps = await p.evaluate((i) => window.__deck.steps(i), i);
    for (let s = 0; s <= steps; s++) {
      await p.evaluate(({ i, s }) => { window.__deck.go(i, s); }, { i, s });
      if (i === 5 && s === 1) { await p.evaluate(() => { const v = document.getElementById('clip'); v.pause(); v.currentTime = 26; }); await p.waitForTimeout(700); }
      await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 1500)),
        Promise.all(Array.from(document.images).filter((im) => !im.complete).map((im) => new Promise((r) => { im.onload = im.onerror = r; })))]).then(() => true));
      await p.waitForTimeout(350);
      const nama = String(i).padStart(2, '0') + '-' + s + '.png';
      await p.screenshot({ path: path.join(out, nama) });
      daftar.push(nama);
    }
  }
  // periksa teks yang meluber dari wadahnya
  await p.evaluate(() => window.__deck.go(0, 0));
  const meluber = await p.evaluate(() => {
    const hasil = [];
    window.__deck.slides.forEach((s, i) => {
      s.querySelectorAll('p, li, b, span, h1, h2, h3, .h1, .lead, .label, .chip, button').forEach((el) => {
        if (el.closest('.gloss') || el.closest('svg')) return;
        if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') hasil.push(i + ': ' + el.className + ' "' + el.textContent.trim().slice(0, 40) + '"');
      });
    });
    return hasil;
  });
  fs.writeFileSync(path.join(out, '_laporan.txt'), [
    'tangkapan: ' + daftar.length, 'ukuran: ' + w + 'x' + h,
    'galat konsol: ' + (log.length ? '\n  ' + log.join('\n  ') : 'tidak ada'),
    'permintaan luar: ' + (luar.length ? '\n  ' + luar.join('\n  ') : 'tidak ada'),
    'meluber: ' + (meluber.length ? '\n  ' + meluber.join('\n  ') : 'tidak ada')
  ].join('\n'));
  console.log(fs.readFileSync(path.join(out, '_laporan.txt'), 'utf8'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
