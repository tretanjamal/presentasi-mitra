"""Membuat peta Madura (SVG sebaris) untuk slide 1 dari tools/madura.json, lalu memasangnya di index.html.

Pakai (dari folder presentasi-mitra): python -I tools/peta-madura.py
Gaya: garis pantai hijau, tiga kabupaten pucat, Sampang disorot hijau, pin emas untuk Robatal.
Posisi Robatal perkiraan: 7.0094 LS, 113.3283 BT (id.wikipedia.org/wiki/Robatal,_Sampang),
yaitu bagian tengah-timur Kabupaten Sampang, di utara kota Sampang.
"""
import json
import os
import re

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(AKAR, 'tools', 'madura.json'), encoding='utf-8'))

ROBATAL = (257, 246)            # koordinat pada peta acuan (disesuaikan dari jiplak-madura.py)
x0, y0, x1, y1 = d['kotak']
PAD, ATAS = 10, 44              # ruang label di atas pulau
vb = (x0 - PAD, y0 - ATAS, (x1 - x0) + 2 * PAD, (y1 - y0) + ATAS + PAD)


def halus(poli):
    """path tertutup melewati titik-tengah, sudut menjadi kurva kuadrat"""
    n = len(poli)
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    m0 = mid(poli[-1], poli[0])
    s = 'M%.1f %.1f' % m0
    for i in range(n):
        p, q = poli[i], poli[(i + 1) % n]
        m = mid(p, q)
        s += 'Q%d %d %.1f %.1f' % (p[0], p[1], m[0], m[1])
    return s + 'Z'


warna = {'bangkalan': '#E4EDD6', 'pamekasan': '#E9F0DE', 'sumenep': '#DFEACF', 'sampang': '#1F6B4A'}
semua = [(k, halus(p)) for k, ps in d['kab'].items() for p in ps]
pantai = ''.join('<path d="%s"/>' % s for _, s in semua)
isi = ''.join('<path d="%s" fill="%s"/>' % (s, warna[k]) for k, s in semua if k != 'sampang')
samp = ''.join('<path d="%s"/>' % s for k, s in semua if k == 'sampang')
rx, ry = ROBATAL
# label SAMPANG: di tengah baris terlebar bagian selatan Sampang (agar tidak keluar ke Pamekasan)
from PIL import Image, ImageDraw   # noqa: E402
W, H = x1 + 20, y1 + 20
m = Image.new('L', (W, H), 0)
for poli in d['kab']['sampang']:
    ImageDraw.Draw(m).polygon([tuple(p) for p in poli], fill=255)
px = m.load()
terbaik = None
for y in range(ry + 22, y1 - 18):
    xs = [x for x in range(W) if px[x, y]]
    if xs:
        lebar = xs[-1] - xs[0]
        if terbaik is None or lebar > terbaik[0]:
            terbaik = (lebar, (xs[0] + xs[-1]) // 2, y)
_, lx, ly = terbaik

svg = ('<svg class="island" viewBox="%d %d %d %d" role="img" aria-label="Map of Madura island: Robatal is in Sampang regency">\n'
       '        <g fill="none" stroke="#1F6B4A" stroke-width="5" stroke-linejoin="round">%s</g>\n'
       '        <g stroke="#FFFDF7" stroke-width="1.6" stroke-linejoin="round">%s</g>\n'
       '        <g fill="#1F6B4A" stroke="#E8A92A" stroke-width="2.4" stroke-linejoin="round">%s</g>\n'
       '        <text x="%d" y="%d" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="14" letter-spacing="1" fill="#FFF8E8">SAMPANG</text>\n'
       '        <path d="M%d %dV%d" stroke="#22314F" stroke-width="2.2" stroke-linecap="round"/>\n'
       '        <circle cx="%d" cy="%d" r="11" fill="#E8A92A" opacity=".35"><animate attributeName="r" values="8;18;8" dur="2.4s" repeatCount="indefinite"/></circle>\n'
       '        <circle cx="%d" cy="%d" r="7.5" fill="#E8A92A" stroke="#FFF8E8" stroke-width="3"/>\n'
       '        <text x="%d" y="%d" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="26" fill="#22314F" stroke="#FFFDF7" stroke-width="6" paint-order="stroke" stroke-linejoin="round">Robatal</text>\n'
       '      </svg>') % (vb + (pantai, isi, samp, lx, ly + 5, rx, y0 - 10, ry - 9, rx, ry, rx, ry, rx, y0 - 16))

p = os.path.join(AKAR, 'index.html')
h = open(p, encoding='utf-8').read()
a = h.index('<svg class="island"')
b = h.index('</svg>', a) + len('</svg>')
h = h[:a] + svg + h[b:]
open(p, 'w', encoding='utf-8').write(h)
print('viewBox', vb, 'rasio %.2f' % (vb[2] / vb[3]), 'panjang svg', len(svg))
