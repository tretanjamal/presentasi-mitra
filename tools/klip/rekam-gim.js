/* Merekam cuplikan dunia 3D gim yang BERSIH (tanpa teks/HUD) untuk klip 1 menit.
   Adegan: perpus (hero berjalan di perpustakaan), lensa (Lensa Cerita), tinta (dunia pensil diwarnai gelombang tinta),
   desa (berjalan di desa bersama tokoh), raja (Raja Gagak di pohon tertinggi).
   Hasil: tools/klip/gim/<adegan>.mp4 (1280x720, 25 fps, tanpa suara).
   Pakai (server presentasi berjalan di 8780, dari folder gim):
     set NODE_PATH=E:\GAME KUUUU\Ruang Murid\15. Writing about Rooms and Objects\node_modules
     tools\uji-ringan.cmd presentasi-mitra\tools\klip\rekam-gim.js [adegan,adegan]   */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const URL = process.env.GIM_URL || 'http://localhost:8780/index.html';
const KERJA = path.join(__dirname, 'gim');
const FF = process.env.FFMPEG || path.join(process.env.APPDATA, 'Python', 'Python314', 'site-packages', 'imageio_ffmpeg', 'binaries', 'ffmpeg-win-x86_64-v9.0.2.exe');
const FPS = 25;
const SAJA = (process.argv[2] || '').split(',').filter(Boolean);
const perlu = (n) => !SAJA.length || SAJA.includes(n);
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(KERJA, { recursive: true });

function bersihkan() {
  if (!document.getElementById('kl-css')) {
    const c = document.createElement('style');
    c.id = 'kl-css';
    c.textContent = '.kl-bersih .hud>*:not(.cincin-lensa),.kl-bersih .sasaran-lapis,.kl-bersih .tangan,.kl-bersih .gelembung,.kl-bersih .dialog,.kl-bersih .bicara,.kl-bersih .toast{opacity:0!important;transition:none!important}';
    document.head.appendChild(c);
  }
  document.body.classList.add('kl-bersih');
  try { Voice.stop(); } catch (e) { /* abaikan */ }
}
/* kamera sinematik (sama seperti tools/teaser.js gim) */
function dolly(o) {
  const K = window.Kamera; Arena.kameraBebas = true;
  const p0 = K.pusat.clone(), z0 = o.z0 !== undefined ? o.z0 : K.zoom, t0 = performance.now();
  (function langkah() {
    const e = Math.min(1, (performance.now() - t0) / o.ms), s = e * e * (3 - 2 * e);
    if (o.keHero !== undefined && !o._d) { const h = Arena.hero; o._d = 1; o.dx = (h.x - p0.x) * o.keHero; o.dz = (h.z - p0.z) * o.keHero; }
    K.pusat.set(p0.x + (o.dx || 0) * s, p0.y + (o.dy || 0) * s, p0.z + (o.dz || 0) * s);
    K.zoom = z0 + ((o.z1 !== undefined ? o.z1 : z0) - z0) * s; K.terapkan();
    if (e < 1 && !Arena.mati) requestAnimationFrame(langkah);
  })();
}

/* kamera ikut tokoh dari dekat (tokoh tetap di tengah saat berjalan), zoom berubah halus */
function ikutDekat(o) {
  const K = window.Kamera; Arena.kameraBebas = false;
  K.ikutK = o.ikut !== undefined ? o.ikut : 0.92; K.batas = null;
  const z0 = K.zoom, z1 = o.z1, t0 = performance.now();
  (function langkah() {
    const e = Math.min(1, (performance.now() - t0) / o.ms), s = e * e * (3 - 2 * e);
    K.zoom = z0 + (z1 - z0) * s;
    if (e < 1 && !Arena.mati) requestAnimationFrame(langkah);
  })();
}

const galat = [];
(async () => {
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => galat.push(e.message));
  let bingkai = null;
  const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', (f) => { bingkai = Buffer.from(f.data, 'base64'); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });

  async function rekam(nama, ms, aksi) {
    const k = path.join(KERJA, nama + '.mp4');
    const ff = spawn(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-vf', 'scale=1280:720,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', k], { stdio: ['pipe', 'inherit', 'inherit'] });
    bingkai = null;
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1280, maxHeight: 720 });
    for (let i = 0; i < 100 && !bingkai; i++) await tunggu(20);
    const t0 = Date.now(), n = Math.round(ms / 1000 * FPS);
    let ditulis = 0;
    const jam = setInterval(() => { const harus = Math.min(n, Math.floor((Date.now() - t0) / 1000 * FPS)); while (ditulis < harus) { ff.stdin.write(bingkai); ditulis++; } }, 15);
    const jalan = aksi ? aksi().catch((e) => galat.push(nama + ': ' + e.message)) : null;
    while (ditulis < n) await tunggu(30);
    clearInterval(jam);
    await cdp.send('Page.stopScreencast').catch(() => {});
    await new Promise((ok) => { ff.on('close', ok); ff.stdin.end(); });
    await Promise.race([jalan, tunggu(50)]);
    console.log('adegan', nama, (n / FPS).toFixed(2) + ' dtk');
  }
  const siap = async (nama, ms = 60000) => {
    const t = Date.now();
    while (Date.now() - t < ms) {
      if (await p.evaluate((n) => !!(window.__test && __test.scene() === n && window.Arena && !Arena.mati && Arena.hero), nama)) return;
      await tunggu(200);
    }
    throw new Error('layar ' + nama);
  };
  const buka = async (q, nama) => { await p.goto(URL + '?test=1&fresh=1&' + q); await siap(nama); await p.evaluate(bersihkan); };
  const jalan = async (tombol, ms) => {
    await p.evaluate(() => { Arena.kunci = false; });
    for (const t of tombol) await p.keyboard.down(t);
    await tunggu(ms);
    for (const t of tombol) await p.keyboard.up(t);
  };

  if (perlu('perpus') || perlu('lensa')) {
    await buka('level=2&scene=prolog', 'prolog'); await tunggu(2200); await p.evaluate(bersihkan);
    if (perlu('perpus')) {
      await p.evaluate(() => { const K = window.Kamera; K.ikutK = 0.92; K.batas = null; K.zoom = 0.62; K.ikut(Arena.hero.x, Arena.hero.z); K.lompatKe(); });
      await tunggu(300);
      await rekam('perpus', 5200, async () => {
        await p.evaluate(ikutDekat, { z1: 0.46, ms: 5000 });
        await tunggu(400);
        await jalan(['ArrowRight'], 1700);
        await jalan(['ArrowDown', 'ArrowRight'], 900);
        await tunggu(300);
        await jalan(['ArrowLeft'], 900);
      });
    }
    if (perlu('lensa')) {
      await rekam('lensa', 4600, async () => {
        await p.evaluate(dolly, { dz: -1.2, z1: 0.82, ms: 4600 });
        await tunggu(400); await p.evaluate(() => Lensa.naik());
      });
    }
  }
  if (perlu('tinta')) {
    await buka('level=2&scene=bab1', 'bab1'); await tunggu(2500); await p.evaluate(bersihkan);
    await p.evaluate(() => { Warna.kosongkan(); });
    await tunggu(400);
    await rekam('tinta', 5600, async () => {
      await p.evaluate((o) => { o.z1 = window.Kamera.zoom * 1.22; return o; }, {}).then((o) => p.evaluate(dolly, { z1: o.z1, ms: 5600 }));
      await tunggu(700);
      await p.evaluate(() => { const h = Arena.hero; Arena.semprotEmas(h.x + 1.5, 2.6, h.z - 1.5, 26); Warna.tumbuh(0, h.x + 1.5, h.z - 1.5, 0.5, 40, 3400); });
    });
  }
  if (perlu('desa')) {
    await buka('level=2&scene=bab4', 'bab4'); await tunggu(2500); await p.evaluate(bersihkan);
    await p.evaluate(() => { const K = window.Kamera; K.ikutK = 0.85; K.batas = null; K.zoom = 0.82; K.ikut(Arena.hero.x, Arena.hero.z); K.lompatKe(); });
    await tunggu(300);
    await rekam('desa', 5400, async () => {
      await p.evaluate(ikutDekat, { z1: 0.62, ms: 5200, ikut: 0.85 });
      await tunggu(500);
      await jalan(['ArrowRight'], 2000);
      await jalan(['ArrowRight', 'ArrowDown'], 1100);
    });
  }
  if (perlu('raja')) {
    await buka('level=2&scene=bab3', 'bab3'); await p.evaluate(bersihkan);
    await rekam('raja', 5400, async () => {
      await tunggu(250); await p.evaluate(dolly, { dy: 1.5, z1: 1.6, ms: 2200 });
    });
  }
  await b.close();
  console.log(JSON.stringify({ galat }));
})().catch((e) => { console.error(e); process.exit(2); });
