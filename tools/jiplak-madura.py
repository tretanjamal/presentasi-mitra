"""Menjiplak garis pantai Madura dan batas empat kabupaten dari peta acuan (gambar dari Bapak) menjadi path SVG.

Pakai: python -I tools/jiplak-madura.py <peta.png> <keluar.json> [cek.png]
Hanya numpy + Pillow. Warna acuan: Bangkalan merah muda, Sampang biru muda, Pamekasan ungu, Sumenep hijau.
Hasil: path tiap kabupaten (koordinat gambar), kotak batas, dan posisi titik Robatal.

Posisi Robatal: 7.0094 LS, 113.3283 BT (id.wikipedia.org/wiki/Robatal,_Sampang), sekitar 27 km di utara kota Sampang.
Karena peta acuan bergaya bebas (bukan proyeksi tepat), titik ditaruh relatif terhadap bentuk Sampang di peta:
sekitar 70% dari batas barat ke batas timur Sampang, dan 40% dari pantai utara ke pantai selatan.
"""
import json
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(int)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
H, W = R.shape
yy, xx = np.mgrid[0:H, 0:W]
pita = (yy > 85) & (yy < 390)          # buang judul dan laut jauh

KAB = {
    'bangkalan': (R > 195) & (G > 100) & (G < 205) & (B > 130) & (B < 220) & (R - G > 35),
    'sampang': (R > 70) & (R < 165) & (G > 172) & (G < 238) & (B > 198),
    'pamekasan': (R > 120) & (R < 210) & (G > 95) & (G < 178) & (B > 175) & (B - G > 25),
    'sumenep': (G > 145) & (B < 115) & (R > 105) & (R < 205),
}


def tutup(m, k=7):
    """penutupan morfologi (isi teks/titik kecil) dengan filter Pillow"""
    img = Image.fromarray((m * 255).astype(np.uint8))
    img = img.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.MinFilter(k))
    return np.asarray(img) > 127


def komponen(m):
    lab = np.zeros(m.shape, int)
    n = 0
    ukuran = []
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]:
            continue
        n += 1
        q = deque([(y0, x0)])
        lab[y0, x0] = n
        c = 0
        while q:
            y, x = q.popleft()
            c += 1
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                v, u = y + dy, x + dx
                if 0 <= v < H and 0 <= u < W and m[v, u] and not lab[v, u]:
                    lab[v, u] = n
                    q.append((v, u))
        ukuran.append(c)
    return lab, ukuran


def isi_lubang(m):
    luar = np.zeros(m.shape, bool)
    q = deque()
    for y in range(H):
        for x in (0, W - 1):
            if not m[y, x]:
                q.append((y, x)); luar[y, x] = True
    for x in range(W):
        for y in (0, H - 1):
            if not m[y, x] and not luar[y, x]:
                q.append((y, x)); luar[y, x] = True
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            v, u = y + dy, x + dx
            if 0 <= v < H and 0 <= u < W and not m[v, u] and not luar[v, u]:
                luar[v, u] = True
                q.append((v, u))
    return ~luar


def jejak(m):
    """penelusuran batas Moore pada satu komponen; hasil daftar titik (x, y)"""
    p = np.pad(m, 1)
    ys, xs = np.nonzero(p)
    i = np.lexsort((xs, ys))[0]
    awal = (ys[i], xs[i])
    arah = [(-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1)]
    titik = [awal]
    cur, dari = awal, 7
    for _ in range(200000):
        ketemu = False
        for k in range(8):
            d = (dari + 1 + k) % 8
            v, u = cur[0] + arah[d][0], cur[1] + arah[d][1]
            if p[v, u]:
                dari = (d + 4) % 8
                cur = (v, u)
                ketemu = True
                break
        if not ketemu or cur == awal:
            break
        titik.append(cur)
    return [(x - 1, y - 1) for y, x in titik]


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    n = np.hypot(*ab) or 1e-9
    d = [abs(ab[0] * (p[1] - a[1]) - ab[1] * (p[0] - a[0])) / n for p in pts[1:-1]]
    i = int(np.argmax(d)) + 1
    if d[i - 1] > eps:
        return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]


def utama(m):
    """komponen terbesar saja"""
    lab, uk = komponen(m)
    return lab == (int(np.argmax(uk)) + 1) if uk else m


# Sampang: biru muda daratan mirip laut selatan; batasi dengan rona (daratan 188-196, laut 197+),
# kejenuhan (laut utara pucat) dan pita di antara tepi timur Bangkalan dan tepi barat Pamekasan.
mb = isi_lubang(utama(tutup(KAB['bangkalan'] & pita)))
mp = isi_lubang(utama(tutup(KAB['pamekasan'] & pita)))
rgb = a / 255.0
mx, mn = rgb.max(axis=2), rgb.min(axis=2)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-9), 0)
rona = np.zeros((H, W))
c = mx - mn
nz = c > 1e-9
r_, g_, b_ = rgb[..., 0], rgb[..., 1], rgb[..., 2]
rona[nz & (mx == b_)] = (60 * ((r_ - g_) / np.where(nz, c, 1)) + 240)[nz & (mx == b_)]
rona = rona % 360
pita_s = np.zeros((H, W), bool)
for y in range(H):
    kb, kp = np.nonzero(mb[y])[0], np.nonzero(mp[y])[0]
    kiri = kb.max() - 2 if kb.size else None
    kanan = kp.min() + 2 if kp.size else None
    if kiri is not None and kanan is not None and kanan > kiri:
        pita_s[y, kiri:kanan] = True
KAB['sampang'] = pita_s & (rona > 186) & (rona < 196.5) & (sat > 0.40) & (mx > 0.70)

hasil = {'kab': {}, 'sumber': src}
gabung = np.zeros((H, W), bool)
for nama, m in KAB.items():
    m = tutup(m & pita, 9 if nama == 'sampang' else 7)
    m = isi_lubang(m)
    lab, uk = komponen(m)
    batas_min = 120 if nama == 'sumenep' else 2000
    poli = []
    for k, c in enumerate(uk, 1):
        if c < batas_min:
            continue
        bagian = lab == k
        if nama == 'sumenep' and np.nonzero(bagian)[1].mean() < 330:
            continue   # pesisir Jawa (hijau) di kiri bawah, bukan Sumenep
        gabung |= bagian
        pts = jejak(bagian)
        # garis tertutup: belah di titik terjauh dari awal agar ujung-ujung RDP tidak berimpit
        jauh = int(np.argmax([(x - pts[0][0]) ** 2 + (y - pts[0][1]) ** 2 for x, y in pts]))
        pts = rdp(pts[:jauh + 1], 1.1)[:-1] + rdp(pts[jauh:] + [pts[0]], 1.1)[:-1]
        poli.append([[int(x), int(y)] for x, y in pts])
        hasil.setdefault('luas', {}).setdefault(nama, []).append(c)
    hasil['kab'][nama] = poli

ys, xs = np.nonzero(gabung)
hasil['kotak'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]

# titik Robatal relatif terhadap bentuk Sampang di peta
s = np.zeros((H, W), bool)
for poli in hasil['kab']['sampang']:
    img = Image.new('L', (W, H), 0)
    ImageDraw.Draw(img).polygon([tuple(p) for p in poli], fill=255)
    s |= np.asarray(img) > 127
sy, sx = np.nonzero(s)
y_tengah = int(np.median(sy))
baris = np.nonzero(s[y_tengah])[0]
x_rob = int(baris.min() + 0.70 * (baris.max() - baris.min()))
kolom = np.nonzero(gabung[:, x_rob])[0]
y_rob = int(kolom.min() + 0.40 * (kolom.max() - kolom.min()))
hasil['robatal'] = [x_rob, y_rob]
hasil['label_sampang'] = [int(np.median(sx)), int(np.percentile(sy, 72))]
json.dump(hasil, open(out, 'w', encoding='utf-8'))
print('kotak', hasil['kotak'], 'robatal', hasil['robatal'], 'luas', hasil.get('luas'))
print('titik per kabupaten', {k: [len(p) for p in v] for k, v in hasil['kab'].items()})

if len(sys.argv) > 3:
    cek = im.copy()
    d = ImageDraw.Draw(cek)
    for nama, polys in hasil['kab'].items():
        for poli in polys:
            d.line([tuple(p) for p in poli] + [tuple(poli[0])], fill=(0, 0, 0), width=2)
    x, y = hasil['robatal']
    d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=(220, 30, 30), outline=(255, 255, 255), width=2)
    cek.save(sys.argv[3])
