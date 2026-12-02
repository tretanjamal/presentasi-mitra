// Merender keterangan lower-third (PNG transparan) dan kartu penutup klip.
// Pakai (dari folder gim, CPU dibatasi):
//   set NODE_PATH=E:\GAME KUUUU\Ruang Murid\15. Writing about Rooms and Objects\node_modules
//   tools\uji-ringan.cmd presentasi-mitra\tools\klip\render.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'klip.json'), 'utf8'));
  const out = path.join(__dirname, 'out');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await p.goto('file:///' + path.join(__dirname, 'caption.html').replace(/\\/g, '/'));
  await p.evaluate(() => document.fonts.ready.then(() => true));
  const n = data.segmen.length;
  for (let i = 0; i < n; i++) {
    const s = data.segmen[i];
    const info = await p.evaluate(({ s, i, n }) => window.tampilLT(s, i, n), { s, i, n });
    await p.waitForTimeout(60);
    await p.screenshot({ path: path.join(out, `cap_${s.id}.png`), omitBackground: true });
    console.log(s.id, 'ukuran huruf', info.ukuran, 'lebar', info.lebar);
  }
  await p.evaluate((e) => window.tampilAkhir(e), data.penutup);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, 'penutup.png') });
  console.log('penutup selesai');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
