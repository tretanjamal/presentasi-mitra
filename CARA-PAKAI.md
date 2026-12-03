# Presentasi MITRA: The Secret of the Golden Harvest

Presentasi interaktif 10 menit untuk *Final Presentation* program **Microcredential Institute for Teaching Readiness with AI (MITRA)**.
Mengikuti *suggested outline*: 1 About me and my class · 2 My lesson · 3 Why I used AI this way · 4 My action plan · 5 Short clip · 6 Reflection, ditambah sampul dan layar tanya-jawab.

## Versi online
- Alamat: **https://yukmain.id/presentasi-mitra/** (repo: https://github.com/tretanjamal/presentasi-mitra).
- Repo `tretanjamal/yukmain` menyalin repo ini ke folder `/presentasi-mitra/` setiap kali yukmain terbit: otomatis setiap hari pukul 03.00 WIB, atau segera lewat GitHub → repo yukmain → Actions → "Terbitkan Yuk Main" → Run workflow.
- Setelah mengubah presentasi: commit dan push folder ini ke GitHub, lalu jalankan workflow di atas (atau tunggu pukul 03.00 WIB).
- Halaman diberi tanda `noindex` agar tidak muncul di mesin pencari; tautannya tetap bisa dibuka siapa pun yang menerimanya.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `index.html` | **Presentasinya.** Buka dengan Chrome atau Edge. Jalan tanpa internet. |
| `naskah-pembicara.html` | Naskah bicara per slide (bahasa Inggris), pembagian waktu, daftar cek Zoom, persiapan tanya-jawab. |
| `assets/video/klip-1-menit.mp4` | Klip 1 menit (60,00 detik, 1080p) dari video mengajar. Bisa diputar terpisah. |
| `cadangan/Slide-MITRA-Jamaluddin.pdf` | Cadangan bila browser bermasalah (16 halaman, termasuk langkah penting slide 2, 3 dan 4). |
| `cadangan/Naskah-Pembicara-MITRA-Jamaluddin.pdf` | Naskah pembicara siap cetak (A4). |
| `js/hasil.js` | Tempat mengisi hasil nyata lembar kerja (lihat di bawah). |
| `js/narasi-klip.js` | Kalimat narasi yang Bapak bacakan saat klip diputar. Boleh diubah. |
| `js/catatan.js` | Naskah dan target waktu tiap slide (tampil di jendela pembicara). |
| `tools/` | Alat pembuat klip dan uji. Tidak perlu dibuka saat presentasi. |

Biarkan folder ini tetap di dalam folder gim. Dengan begitu tombol **Play the game live** membuka gim offline. Bila folder dipindah sendirian, tombol itu membuka versi online (perlu internet).

## Cara tampil

1. Klik dua kali `index.html` (atau klik kanan → Open with → Chrome).
2. Tekan **F** untuk layar penuh.
3. Tekan **S** untuk membuka **jendela pembicara**: naskah, slide berikutnya, timer total (10:00) dan timer per slide. Kedua jendela selalu sinkron.
4. Maju dengan **→**, **Spasi**, **PageDown**, atau clicker presentasi. Mundur dengan **←** atau **PageUp**.

Tombol lain: **O** semua slide · **0–7** lompat ke slide · **G** gim langsung · **B** layar gelap · **T** timer di pojok · **R** ulang timer · **C** kurangi animasi · **?** daftar tombol.
Bilah kontrol di bawah muncul hanya saat tetikus didekatkan ke tepi bawah layar.

### Di Zoom
- **Share Screen** → pilih jendela slide saja (jendela pembicara tetap pribadi).
- Centang **Share sound** dan **Optimize for video clip** agar musik klip terdengar halus.
- Coba sekali sebelum acara: putar klip, atur volume laptop.

## Bagian interaktif
- **Slide 1**: kata bertitik (*Fase D*, *2 JP*) bisa diklik untuk penjelasan, seperti kata bertitik di gim.
- **Slide 2**: garis waktu 80 menit dengan gambar besar per kegiatan. Tiap → memilih kegiatan berikutnya (Opening → Picture vocabulary → Game start → Play → Mission Mirror → Worksheet → Closing). Kegiatan dengan beberapa foto bisa digeser (seret tetikus, sentuh, atau tombol panah di foto) dan bergeser sendiri pelan-pelan.
- **Slide 3**: kartu *prompt* dibalik satu per satu dengan → (atau diklik) untuk menunjukkan "What I changed".
- **Slide 4**: rencana aksi sebagai *story mountain*. Tiap → naik satu langkah: Problem → Goal → AI strategy → Implementation → Evidence. Di Implementation ada galeri foto yang bisa digeser (tugas yang sama di tiga level, lalu foto kelas). Di Evidence tampil **dinding bukti**: 8 foto nyata dari video, dipetakan ke 4 indikator RPP (tokoh, latar, alur, inferensi) plus level, menceritakan ulang, lembar kerja, dan refleksi. Klik foto untuk memperbesar.
- **Slide 5**: tekan → sekali untuk memutar klip, → lagi untuk lanjut. Tombol bab di bawah pemutar untuk melompat.
- **Slide 6**: kartu refleksi muncul satu per satu (What worked → What I would change → My next step). Kartu pertama memuat lencana hasil dari `js/hasil.js`.
- **Penutup**: tautan gim, video lengkap, dan CV (yukmain.id/cv). Tombol **Play the game live** membuka gim di atas slide (tombol "Back to the slides" untuk kembali).

## Klip 1 menit
- 14 adegan yang memadukan kelas dan **dunia 3D gim**: Opening, Apperception, Game start, hero berjalan di perpustakaan (gim), dunia pensil berubah berwarna (gim), membaca nyaring, berjalan di desa (gim), Who's Who, Raja Gagak (gim), Teacher Time, Worksheet, murid tersenyum, murid tertawa, murid menjawab, lalu kartu penutup. Daftar lengkap dengan waktunya ada di `LANJUTAN.md`.
- Saat **murid berbicara bahasa Inggris** (pembukaan, apersepsi, membaca, menjawab di akhir) dan saat **murid tertawa**, suara asli dikeraskan. Di teleprompter baris ini berwarna hijau dalam kurung: jeda, biarkan murid terdengar.
- Cuplikan gim direkam ulang dengan `tools/klip/rekam-gim.js` (server presentasi harus berjalan).
- Dibuat dari **video tanpa narator** (`Action Plan Video MITRA - Jamaluddin (Tanpa Narator).mp4`): suara kelas asli dibiarkan pelan, ditambah musik gim yang lebih pelan lagi (keseluruhan -23 LUFS), agar Bapak bisa menarasikan langsung. Tombol speaker di pemutar mematikan suara klip bila ingin hening.
- Saat klip diputar, jendela pembicara menampilkan **narasi per adegan** dan menyorot baris yang sedang berjalan, lengkap dengan hitungan mundur ke baris berikutnya. Ubah kalimatnya di `js/narasi-klip.js`.
- Membuat ulang klip (misal ingin hanya musik): ubah `tools/klip/klip.json` (`"suaraAsli": false`), lalu dari folder ini jalankan `python -I tools/klip/buat-klip.py`.

## Paket untuk LMS
Folder `untuk-lms/` berisi versi yang bisa diunggah ke LMS tanpa zip. Folder ini tidak ikut repo GitHub.
- `MITRA-Jamaluddin-Final-Presentation.pdf`: berkas utama, 19 halaman 16:9 (slide "My lesson" memuat ketujuh kegiatan) dengan tautan yang bisa diklik.
- `MITRA-Jamaluddin-Short-Clip.mp4`: klip 1 menit versi ringan (720p).
- `MITRA-Jamaluddin-Final-Presentation.pptx`: gambar slide, naskah di catatan pembicara, dan klip tertanam di slide 17.
- `Teks-untuk-LMS.txt`: judul, deskripsi, dan tautan untuk ditempel di kolom deskripsi LMS.

Ajakan yang hanya berlaku di versi interaktif ("Press to begin", "click a card", "Click to enlarge", panah galeri foto) disembunyikan, dan sampul diberi alamat versi interaktif. Keenam tautan di slide penutup bisa diklik, baik di PDF maupun di PPTX. Penyesuaian ini hanya ada di tangkapan; `index.html` tidak diubah untuk itu.

Membuat ulang setelah slide diubah:
1. Bila klip juga berubah, hapus `untuk-lms/MITRA-Jamaluddin-Short-Clip.mp4` terlebih dahulu.
2. Dari folder gim, jalankan `tools\uji-ringan.cmd presentasi-mitra\tools\lms\tangkap-lms.js <folder-sementara>`.
3. Dari folder ini, jalankan `python -I tools/lms/buat-lms.py <folder-sementara>`.

## Bukti keberhasilan dan skor
Dinding bukti di slide 4 memakai foto nyata dari video Bapak, tanpa angka karangan. Bila Bapak punya skor Story Detective Worksheet, buka `js/hasil.js` dan isi jumlah murid per kategori, misalnya `MB: 3, BSH: 6, SB: 4`. Kalimat "Result: x of 13 students reached BSH or SB" lalu muncul otomatis di kotak hijau dinding bukti.

## Perlu Bapak cek sebelum tampil
Bagian ini disusun dari Action Plan, video, dan gim, tetapi isinya perlu keputusan Bapak:
1. **Slide 4, Evidence**: kalimat tindak lanjut untuk 1 murid MB di naskah ("extra support in the follow-up retelling lesson") masih usulan. Rumusan Problem sudah dirapikan (3 Des 2026) dari konteks kelas di Action Plan.
2. **Slide 6, Reflection**: sudah dirapikan (3 Des 2026). Poin "Fair device time" berasal dari pengamatan video (murid bergantian di papan interaktif); ganti bila pengalaman Bapak berbeda.
3. **Slide 1**: deskripsi murid dan titik Robatal di peta Madura (posisinya perkiraan).
4. **Narasi klip** di `js/narasi-klip.js` dan naskah di `js/catatan.js`: sesuaikan dengan gaya bicara Bapak.
5. Musik klip dari Suno (sama dengan gim). Status lisensi paket Suno masih "belum dicek" di `KREDIT.md` gim.

## Kredit
- Huruf: Archivo dan Atkinson Hyperlegible Next (SIL Open Font License, lisensi di `assets/fonts/`).
- Ilustrasi, potret tokoh, tangkapan layar, dan musik dari gim *Lost in the Storybook World* (lihat `KREDIT.md` gim).
- Foto dan cuplikan kelas dari video mengajar Bapak (izin orang tua sesuai Responsible AI Check di Action Plan).
