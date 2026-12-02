"""Menyusun PDF cadangan slide dari tangkapan tools/tangkap.js.

Pakai: python -I tools/pdf-slide.py <folder-tangkapan>
Halaman: tiap slide, plus langkah penting di slide 2 (kegiatan), 3 (kartu) dan 4 (gunung + dinding bukti).
"""
import os
import sys

from PIL import Image

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUMBER = sys.argv[1]
HALAMAN = ['00-0', '01-0', '02-0', '02-1', '02-3', '02-4', '03-0', '03-4', '04-0', '04-1', '04-2', '04-3', '04-4', '05-0', '06-2', '07-0']

hasil = os.path.join(AKAR, 'cadangan', 'Slide-MITRA-Jamaluddin.pdf')
os.makedirs(os.path.dirname(hasil), exist_ok=True)
gambar = []
for nama in HALAMAN:
    im = Image.open(os.path.join(SUMBER, nama + '.png')).convert('RGB')
    gambar.append(im)
gambar[0].save(hasil, 'PDF', save_all=True, append_images=gambar[1:], resolution=144, quality=88)
print(hasil, round(os.path.getsize(hasil) / 1e6, 1), 'MB,', len(gambar), 'halaman')
