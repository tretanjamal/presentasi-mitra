"""Menyusun paket unggah LMS dari tangkapan tools/lms/tangkap-lms.js.

Pakai: python -I tools/lms/buat-lms.py <folder-tangkapan>
Hasil di untuk-lms/ (tidak ikut repo GitHub):
  MITRA-Jamaluddin-Final-Presentation.pdf   16 halaman 16:9, tautan bisa diklik, penanda bab
  MITRA-Jamaluddin-Final-Presentation.pptx  gambar slide + naskah di catatan pembicara + klip tertanam
  MITRA-Jamaluddin-Short-Clip.mp4           klip 1 menit versi ringan (720p)
Presentasi interaktif (index.html) tidak diubah.
"""
import io
import json
import os
import re
import subprocess
import sys

import pymupdf
from PIL import Image
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Emu

AKAR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SUMBER = sys.argv[1]
KELUAR = os.path.join(AKAR, 'untuk-lms')
NAMA = 'MITRA-Jamaluddin-Final-Presentation'
KLIP = os.path.join(KELUAR, 'MITRA-Jamaluddin-Short-Clip.mp4')
FFMPEG = os.environ.get('FFMPEG') or os.path.join(
    os.environ['APPDATA'], 'Python', 'Python314', 'site-packages', 'imageio_ffmpeg',
    'binaries', 'ffmpeg-win-x86_64-v9.0.2.exe')
PRIORITAS_RENDAH = 0x00004000  # BELOW_NORMAL_PRIORITY_CLASS (Windows)
JUDUL = 'The Secret of the Golden Harvest: MITRA Final Presentation'
W, H = 1920, 1080

os.makedirs(KELUAR, exist_ok=True)
data = json.load(open(os.path.join(SUMBER, 'halaman.json'), encoding='utf-8'))
halaman = data['halaman']


def jpeg(path, kualitas=86):
    buf = io.BytesIO()
    Image.open(path).convert('RGB').save(buf, 'JPEG', quality=kualitas, optimize=True, progressive=True)
    return buf.getvalue()


def mmss(t):
    return '%d:%02d' % (int(t) // 60, int(t) % 60)


# ------------------------------------------------------------------ naskah per halaman
TANDA = re.compile(r'^\{[^}]+\}\s*')


def kelompok(say):
    """Paragraf dikelompokkan per {TANDA}: kelompok 0 sebelum tanda pertama, kelompok k = langkah k."""
    grup = [[]]
    for par in say:
        if TANDA.match(par):
            grup.append([])
        grup[-1].append(TANDA.sub('', par))
    return grup


def naskah_halaman():
    hasil = {}
    per_slide = {}
    for h in halaman:
        per_slide.setdefault(h['id'], []).append(h)
    for sid, daftar in per_slide.items():
        c = data['catatan'].get(sid, {})
        grup = kelompok(c.get('say', []))
        mulai = 0
        for k, h in enumerate(daftar):
            akhir = len(grup) - 1 if k == len(daftar) - 1 else h['langkah']
            teks = [p for g in grup[mulai:akhir + 1] for p in g]
            mulai = akhir + 1
            if sid == 's-clip':
                # di PowerPoint tidak ada teleprompter: baris narasi klip ditulis lengkap dengan waktunya
                teks = [p for p in teks if not p.startswith('(')]
                baris = ['%s  %s' % (mmss(t), n) for t, n in zip(data['segmen'], data['narasi'])]
                teks = teks[:1] + ['While the clip plays (lines in brackets = pause and let the students be heard):'] + baris + teks[1:]
            hasil[h['kode']] = teks
    return hasil


naskah = naskah_halaman()

# ------------------------------------------------------------------ 1. klip ringan
if not os.path.exists(KLIP):
    sementara = KLIP.replace('.mp4', '.baru.mp4')
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', os.path.join(AKAR, 'assets', 'video', 'klip-1-menit.mp4'),
                    '-vf', 'scale=1280:720:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-profile:v', 'high',
                    '-pix_fmt', 'yuv420p', '-threads', '2', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', sementara],
                   check=True, creationflags=PRIORITAS_RENDAH)
    os.replace(sementara, KLIP)
print('klip', round(os.path.getsize(KLIP) / 1e6, 1), 'MB')

# ------------------------------------------------------------------ 2. PDF
S = 0.5  # 1920 px -> 960 pt
doc = pymupdf.open()
toc = []
for n, h in enumerate(halaman):
    pg = doc.new_page(width=W * S, height=H * S)
    pg.insert_image(pg.rect, stream=jpeg(os.path.join(SUMBER, h['kode'] + '.png')))
    for t in h['tautan']:
        x, y, w, hh = t['kotak']
        r = pymupdf.Rect(x * S, y * S, (x + w) * S, (y + hh) * S)
        if t['href'].startswith('page:'):
            pg.insert_link({'kind': pymupdf.LINK_GOTO, 'from': r, 'page': int(t['href'][5:]) - 1, 'to': pymupdf.Point(0, 0)})
        else:
            pg.insert_link({'kind': pymupdf.LINK_URI, 'from': r, 'uri': t['href']})
    if n == 0 or halaman[n - 1]['id'] != h['id']:
        toc.append([1, h['judul'], n + 1])
doc.set_toc(toc)
doc.set_metadata({'title': JUDUL, 'author': 'Jamaluddin, UPTD SMPN 2 Robatal',
                  'subject': 'MITRA (Microcredential Institute for Teaching Readiness with AI) final presentation. Interactive version: https://yukmain.id/presentasi-mitra/',
                  'keywords': 'MITRA, narrative text, Grade 8, game-based learning, AI', 'creator': 'presentasi-mitra/tools/lms'})
pdf = os.path.join(KELUAR, NAMA + '.pdf')
doc.save(pdf, garbage=4, deflate=True)
print('pdf', round(os.path.getsize(pdf) / 1e6, 1), 'MB,', len(halaman), 'halaman')

# ------------------------------------------------------------------ 3. PPTX
E = 6350  # EMU per piksel kanvas (12192000 / 1920)
prs = Presentation()
prs.slide_width, prs.slide_height = Emu(W * E), Emu(H * E)
kosong = prs.slide_layouts[6]
slide_pptx = []
for h in halaman:
    sl = prs.slides.add_slide(kosong)
    slide_pptx.append(sl)
    gambar = os.path.join(SUMBER, h['kode'] + ('-pptx' if h['id'] == 's-clip' else '') + '.png')
    pic = sl.shapes.add_picture(io.BytesIO(jpeg(gambar, 88)), 0, 0, prs.slide_width, prs.slide_height)
    pic.name = h['judul']
    pic._element.nvPicPr.cNvPr.set('descr', h['judul'])
    sl.notes_slide.notes_text_frame.text = '\n\n'.join(naskah.get(h['kode'], []))

for sl, h in zip(slide_pptx, halaman):
    if h['id'] == 's-clip':
        x, y, w, hh = h['pemutar']
        poster = os.path.join(SUMBER, 'poster-klip.jpg')
        Image.open(os.path.join(SUMBER, h['kode'] + '-pptx.png')).convert('RGB').crop((x, y, x + w, y + hh)).save(poster, quality=88)
        film = sl.shapes.add_movie(KLIP, Emu(x * E), Emu(y * E), Emu(w * E), Emu(hh * E), poster_frame_image=poster, mime_type='video/mp4')
        film.name = 'Short clip (1 min)'
    for t in h['tautan']:
        if h['id'] == 's-clip' and t['href'].endswith('#5'):
            continue  # pemutar: klip diputar langsung di PowerPoint
        x, y, w, hh = t['kotak']
        kotak = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Emu(x * E), Emu(y * E), Emu(w * E), Emu(hh * E))
        kotak.fill.background()
        kotak.line.fill.background()
        kotak.shadow.inherit = False
        if t['href'].startswith('page:'):
            kotak.click_action.target_slide = slide_pptx[int(t['href'][5:]) - 1]
            kotak.name = 'Link: back to start'
        else:
            kotak.click_action.hyperlink.address = t['href']
            kotak.name = 'Link: ' + t['href']

prs.core_properties.title = JUDUL
prs.core_properties.author = 'Jamaluddin'
prs.core_properties.subject = 'MITRA final presentation'
pptx = os.path.join(KELUAR, NAMA + '.pptx')
baru = os.path.join(KELUAR, NAMA + '.baru.pptx')
prs.save(baru)
try:
    os.replace(baru, pptx)
    print('pptx', round(os.path.getsize(pptx) / 1e6, 1), 'MB')
except PermissionError:
    # berkas lama sedang terbuka di PowerPoint: versi baru disimpan di .baru.pptx
    print('pptx TERKUNCI (tutup PowerPoint), versi baru di', os.path.basename(baru), round(os.path.getsize(baru) / 1e6, 1), 'MB')
