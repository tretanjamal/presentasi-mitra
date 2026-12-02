"""Menyiapkan aset presentasi MITRA dari folder gim dan video mengajar.

Jalankan dari folder presentasi-mitra:
    python -I tools/siapkan-aset.py

1. Menyalin gambar gim yang dipakai slide (assets/img gim -> assets/img presentasi).
2. Mengubah tangkapan layar gim (PNG) menjadi WebP yang lebih ringan.
3. Mengambil still kelas dari video mengajar: bar hitam dibuang, label bawaan
   video di kiri bawah dipotong, rasio tetap 16:9.
"""
import os
import shutil
import subprocess
import sys

from PIL import Image

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # presentasi-mitra
GIM = os.path.dirname(AKAR)                                          # folder gim
TUJUAN = os.path.join(AKAR, 'assets', 'img')
VIDEO = os.path.join(GIM, 'Action Plan Video MITRA - Jamaluddin.mp4')
FFMPEG = os.environ.get('FFMPEG') or os.path.join(
    os.environ['APPDATA'], 'Python', 'Python314', 'site-packages', 'imageio_ffmpeg',
    'binaries', 'ffmpeg-win-x86_64-v9.0.2.exe')

GAMBAR_GIM = [
    'muat_buku.webp', 'pengembang.webp', 'tangan_penunjuk.webp',
    'por_nadia_senang.webp', 'por_nadia_berpikir.webp', 'por_bayu_senang.webp',
    'por_raja_gagak_marah.webp', 'por_raja_gagak_lega.webp', 'por_tetua_senang.webp',
    'por_hero_putri_senang.webp', 'por_hero_putra_senang.webp',
    'ilu_p02a.webp', 'ilu_p02b.webp', 'ilu_b2_05.webp', 'ilu_b3_06.webp', 'ilu_b4_04.webp', 'ilu_e03.webp',
    'kosa_book.webp', 'kosa_wind.webp', 'kosa_seed.webp', 'kosa_crow.webp',
    'kosa_hungry.webp', 'kosa_share.webp', 'kosa_brave.webp', 'kosa_harvest.webp',
]

# (berkas sumber relatif terhadap folder gim, nama hasil)
TANGKAPAN = [
    ('test/shots/layar/1920x1080-judul.png', 'gim-judul.webp'),
    ('test/shots/layar/1920x1080-cerita-L1.png', 'gim-tell-l1.webp'),
    ('test/shots/layar/1920x1080-cerita-L2.png', 'gim-tell-l2.webp'),
    ('test/shots/layar/1920x1080-cerita-L3.png', 'gim-tell-l3.webp'),
    ('test/shots/layar/1920x1080-storylens.png', 'gim-storylens.webp'),
    ('test/shots/layar/1920x1080-checkpoint.png', 'gim-teacher-time.webp'),
    ('test/shots/layar/1920x1080-guru-murid.png', 'gim-pojok-guru.webp'),
    ('test/shots/layar/1920x1080-pengaturan.png', 'gim-pengaturan.webp'),
    ('test/shots/layar/1920x1080-sertifikat.png', 'gim-sertifikat.webp'),
    ('test/shots/layar/1920x1080-tanya-pilihan-benar.png', 'gim-tantangan.webp'),
    ('test/shots/smoke/http-1920x1080-hasil-aksi.png', 'gim-catatan-guru.webp'),
    ('test/shots/smoke/http-1920x1080-bab1.png', 'gim-bab1.webp'),
    ('test/shots/smoke/http-1920x1080-bab4.png', 'gim-bab4.webp'),
    ('docs/thumbnail-besar-putri.png', 'gim-key-art.webp'),
]

# (detik di video, nama hasil)
STILL = [
    (14.0, 'kelas-lebar'), (52.5, 'kelas-apersepsi'), (133.0, 'kelas-grouping'),
    (220.0, 'kelas-pilih-level'), (230.0, 'kelas-pc'), (300.5, 'kelas-kata-bertitik'),
    (346.0, 'kelas-whoswho'), (406.0, 'kelas-raja-gagak'), (429.5, 'kelas-teacher-time'),
    (466.0, 'kelas-resolution'), (489.0, 'kelas-story-mountain'), (498.0, 'kelas-worksheet'),
    (540.0, 'kelas-guru-depan'), (584.0, 'kelas-refleksi'),
    # bukti keberhasilan (slide 4) per indikator
    (347.0, 'bukti-tokoh'), (334.5, 'bukti-inferensi'), (366.0, 'bukti-latar'), (471.0, 'bukti-retelling'),
    (610.0, 'bukti-refleksi'), (213.0, 'kelas-hero'), (513.0, 'kelas-worksheet2'), (372.0, 'kelas-setting'),
]

BATAS_LABEL = 935   # label bawaan video mulai di y = 945 (dari 1080)


def potong_still(src, dst):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    abu = im.convert('L')
    # cari bar hitam atas dan bawah
    def gelap(y):
        baris = abu.crop((0, y, w, y + 1)).resize((64, 1))
        return max(baris.getdata()) < 20
    y0 = 0
    while y0 < h // 4 and gelap(y0):
        y0 += 1
    y1 = h - 1
    while y1 > h * 3 // 4 and gelap(y1):
        y1 -= 1
    y1 = min(y1, BATAS_LABEL)
    tinggi = y1 - y0
    lebar = int(tinggi * 16 / 9)
    x0 = (w - lebar) // 2
    im = im.crop((x0, y0, x0 + lebar, y0 + tinggi)).resize((1600, 900), Image.LANCZOS)
    im.save(dst, quality=84, optimize=True, progressive=True)


def main():
    os.makedirs(TUJUAN, exist_ok=True)
    for nama in GAMBAR_GIM:
        shutil.copy2(os.path.join(GIM, 'assets', 'img', nama), os.path.join(TUJUAN, nama))
    print('gambar gim:', len(GAMBAR_GIM))

    for src, nama in TANGKAPAN:
        im = Image.open(os.path.join(GIM, src)).convert('RGB')
        if im.width > 1600:
            im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
        im.save(os.path.join(TUJUAN, nama), 'WEBP', quality=84, method=6)
    print('tangkapan gim:', len(TANGKAPAN))

    sementara = os.path.join(AKAR, 'tools', 'klip', 'out', '_still.png')
    for detik, nama in STILL:
        subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(detik),
                        '-i', VIDEO, '-frames:v', '1', sementara], check=True)
        potong_still(sementara, os.path.join(TUJUAN, nama + '.jpg'))
    os.remove(sementara)
    print('still kelas:', len(STILL))


if __name__ == '__main__':
    sys.exit(main())
