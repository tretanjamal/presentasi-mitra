// Membuat PDF naskah pembicara (A4) dan memeriksa pemutaran klip lewat file://.
// Pakai (dari folder gim): tools\uji-ringan.cmd presentasi-mitra\tools\buat-pdf.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  const akar = path.resolve(__dirname, '..');
  const keluar = path.join(akar, 'cadangan');
  fs.mkdirSync(keluar, { recursive: true });
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });

  // 1. naskah pembicara
  const p = await b.newPage();
  await p.goto('file:///' + path.join(akar, 'naskah-pembicara.html').replace(/\\/g, '/'));
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.pdf({ path: path.join(keluar, 'Naskah-Pembicara-MITRA-Jamaluddin.pdf'), format: 'A4', printBackground: true,
    margin: { top: '16mm', bottom: '18mm', left: '16mm', right: '16mm' } });
  console.log('naskah PDF selesai');

  // 2. klip diputar lewat file://: catat alasan permintaan yang gagal
  const d = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const gagal = [];
  d.on('requestfailed', (r) => gagal.push(r.url().split('/').pop() + ' -> ' + (r.failure() || {}).errorText));
  await d.goto('file:///' + path.join(akar, 'index.html').replace(/\\/g, '/') + '#5');
  await d.waitForTimeout(800);
  await d.keyboard.press('ArrowRight');
  await d.waitForTimeout(3000);
  const v = await d.evaluate(() => { const x = document.getElementById('clip'); return { t: +x.currentTime.toFixed(2), paused: x.paused, ready: x.readyState, err: x.error && x.error.code }; });
  console.log(JSON.stringify({ klip: v, permintaanGagal: gagal }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
