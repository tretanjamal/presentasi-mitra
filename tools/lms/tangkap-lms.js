// Menangkap halaman versi statis (untuk LMS) dari presentasi: hanya halaman pilihan,
// tanpa ajakan interaktif ("Press to begin", "click a card", "Click to enlarge"),
// lalu mencatat letak tautan, letak pemutar klip, dan naskah pembicara ke halaman.json.
// index.html tidak diubah; semua penyesuaian hanya berlaku di tangkapan ini.
// Pakai (dari folder gim, CPU dibatasi):
//   set NODE_PATH=E:\GAME KUUUU\Ruang Murid\15. Writing about Rooms and Objects\node_modules
//   tools\uji-ringan.cmd presentasi-mitra\tools\lms\tangkap-lms.js <folder-hasil>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

// tiap slide, plus langkah penting di slide 3 dan 4; slide 2 memuat ketujuh kegiatan (80 menit)
const HALAMAN = ['00-0', '01-0', '02-0', '02-1', '02-2', '02-3', '02-4', '02-5', '02-6', '03-0', '03-4', '04-0', '04-1', '04-2', '04-3', '04-4', '05-0', '06-2', '07-0'];
const ONLINE = 'https://yukmain.id/presentasi-mitra/';

(async () => {
  const out = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'mitra-lms'));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const log = [];
  p.on('console', (m) => { if (m.type() === 'error') log.push(m.text()); });
  p.on('pageerror', (e) => log.push('pageerror: ' + e.message));
  await p.goto('file:///' + path.resolve(__dirname, '..', '..', 'index.html').replace(/\\/g, '/'));
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.evaluate(() => { window.__capture = true; });
  await p.addStyleTag({ content: [
    '*{transition:none!important;animation-play-state:paused!important}',
    '#hud,#progress{display:none!important}',
    // ajakan yang hanya berlaku di versi interaktif
    '.hint,.drag-note,.ev .zoom,.car-hint,.car-prev,.car-next{display:none!important}'
  ].join('') });

  // tandai elemen yang menjadi tautan di PDF/PPTX
  await p.evaluate((ONLINE) => {
    const tandai = (el, href) => { if (el) el.setAttribute('data-lms-href', href); };
    const begin = document.querySelector('#s-cover .begin');
    begin.innerHTML = '<span class="key"><svg class="i"><use href="#i-monitor"/></svg></span>Interactive version: <b style="margin-left:8px;color:var(--gold)">yukmain.id/presentasi-mitra</b>';
    tandai(begin, ONLINE);
    tandai(document.querySelector('#s-clip .clip-foot'), 'https://youtu.be/_WPCOh4ftIM');
    tandai(document.querySelector('#player'), ONLINE + '#5');
    document.querySelectorAll('#s-end a.end-link').forEach((a) => tandai(a, a.href));
    tandai(document.querySelector('#btn-play-game'), 'https://storybook.klikajar.com');
    tandai(document.querySelector('#btn-restart'), 'page:1');
  }, ONLINE);

  const halaman = [];
  for (const kode of HALAMAN) {
    const [i, s] = kode.split('-').map(Number);
    await p.evaluate(({ i, s }) => { window.__deck.go(i, s); }, { i, s });
    await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 1500)),
      Promise.all(Array.from(document.images).filter((im) => !im.complete).map((im) => new Promise((r) => { im.onload = im.onerror = r; })))]).then(() => true));
    await p.waitForTimeout(400);
    const info = await p.evaluate((i) => {
      const slide = window.__deck.slides[i];
      const kotak = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      const tautan = Array.from(slide.querySelectorAll('[data-lms-href]'))
        .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
        .map((el) => ({ href: el.getAttribute('data-lms-href'), kotak: kotak(el) }));
      const v = slide.querySelector('#player');
      return { id: slide.id, judul: slide.getAttribute('data-title'), tautan: tautan, pemutar: v ? kotak(v) : null };
    }, i);
    if (info.id === 's-clip') {
      // versi PPTX: tampilan asli ("Play the clip"), karena klip diputar langsung di PowerPoint
      await p.screenshot({ path: path.join(out, kode + '-pptx.png') });
      await p.evaluate(() => { document.querySelector('#player .ptitle').innerHTML = 'Watch the clip online<small>Click to open the interactive presentation</small>'; });
    }
    await p.screenshot({ path: path.join(out, kode + '.png') });
    halaman.push(Object.assign({ kode: kode, slide: i, langkah: s }, info));
  }
  const data = await p.evaluate(() => ({
    catatan: window.CATATAN,
    narasi: window.NARASI_KLIP,
    segmen: (window.KLIP.segmen || []).map((g) => g.t),
    langkah: window.__deck.slides.map((_, k) => window.__deck.steps(k))
  }));
  fs.writeFileSync(path.join(out, 'halaman.json'), JSON.stringify(Object.assign({ halaman: halaman }, data), null, 1));
  console.log(halaman.length + ' halaman · galat konsol: ' + (log.length ? log.join(' | ') : 'tidak ada'));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
