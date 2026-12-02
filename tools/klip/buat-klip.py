"""Merakit klip 1 menit dari video mengajar.

Pakai (dari folder presentasi-mitra):
    python -I tools/klip/buat-klip.py            # rakit klip
    python -I tools/klip/buat-klip.py --rencana  # hanya cetak rencana potong

Langkah:
1. Titik in/out di klip.json digeser ke jeda suara terdekat (energi pita suara 300-3400 Hz).
2. Durasi kartu penutup dihitung agar total tepat klip.json:total.
3. Tiap segmen diberi lower-third (out/cap_*.png, dari render.js) dan disambung dengan crossfade.
4. Audio: bila suaraAsli = false (bawaan sekarang) seluruh suara video sumber (narator + kelas) dibuang
   dan diganti musik gim yang diulang dengan crossfade, -23 LUFS agar guru bisa menarasikan langsung.
   Bila suaraAsli = true, suara asli tiap segmen diseimbangkan dan musik turun di segmen 'jelas' (-16 LUFS).
5. Hasil: H.264 1080p + AAC, plus js/klip-data.js (waktu adegan untuk pemutar dan teleprompter).
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

DIR = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(DIR, 'out')
CACHE = os.path.join(tempfile.gettempdir(), 'mitra-klip-cache')   # wav analisis, di luar folder presentasi
FFMPEG = os.environ.get('FFMPEG') or os.path.join(
    os.environ['APPDATA'], 'Python', 'Python314', 'site-packages', 'imageio_ffmpeg',
    'binaries', 'ffmpeg-win-x86_64-v9.0.2.exe')
PRIORITAS_RENDAH = 0x00004000  # BELOW_NORMAL_PRIORITY_CLASS (Windows)
HOP = 0.02


def jalankan(args, **kw):
    flags = PRIORITAS_RENDAH if os.name == 'nt' else 0
    return subprocess.run(args, check=True, creationflags=flags, **kw)


def baca_wav(path):
    w = wave.open(path, 'rb')
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    return x, w.getframerate()


def wav_analisis(sumber, nama):
    """WAV mono 16 kHz untuk analisis; nama cache memuat nama, ukuran dan waktu berkas sumber."""
    os.makedirs(CACHE, exist_ok=True)
    st = os.stat(sumber)
    kunci = ''.join(c if c.isalnum() else '_' for c in os.path.basename(sumber))[:60]
    path = os.path.join(CACHE, f'{os.path.splitext(nama)[0]}_{kunci}_{st.st_size}_{int(st.st_mtime)}.wav')
    if not os.path.exists(path):
        jalankan([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', sumber,
                  '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', path])
    return baca_wav(path)


def energi_suara(x, sr):
    hop, win = int(sr * HOP), int(sr * 0.04)
    n = (len(x) - win) // hop
    f = np.fft.rfftfreq(win, 1 / sr)
    pita = (f >= 300) & (f <= 3400)
    jendela = np.hanning(win).astype(np.float32)
    idx = np.arange(win)[None, :] + hop * np.arange(n)[:, None]
    e = np.empty(n, dtype=np.float32)
    for a in range(0, n, 4096):                       # per blok agar hemat memori
        blok = x[idx[a:a + 4096]] * jendela
        e[a:a + 4096] = (np.abs(np.fft.rfft(blok, axis=1)) ** 2)[:, pita].sum(axis=1)
    db = 10 * np.log10(e + 1e-10)
    return np.convolve(db, np.ones(5) / 5, mode='same')


def geser_ke_jeda(e, t, r):
    a, b = max(0, int((t - r) / HOP)), int((t + r) / HOP)
    return round((a + int(np.argmin(e[a:b]))) * HOP, 2)


def rms_db(x, sr, a, b):
    seg = x[int(a * sr):int(b * sr)]
    return 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)


def ekspresi_linear(titik):
    """titik = [(t, nilai), ...] -> ekspresi ffmpeg interpolasi linear."""
    expr = f'{titik[-1][1]:.4f}'
    for (t0, v0), (t1, v1) in reversed(list(zip(titik, titik[1:]))):
        expr = f'if(lt(t,{t1:.3f}),{v0:.4f}+({v1 - v0:.4f})*(t-{t0:.3f})/{max(t1 - t0, 1e-3):.3f},{expr})'
    return expr


def main():
    data = json.load(open(os.path.join(DIR, 'klip.json'), encoding='utf-8'))
    sumber = os.path.normpath(os.path.join(DIR, data['sumber']))
    musik = os.path.normpath(os.path.join(DIR, data['musik']))
    hasil = os.path.normpath(os.path.join(DIR, data['hasil']))
    T, TOTAL, R = data['transisi'], data['total'], data['snap']
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(hasil), exist_ok=True)

    x, sr = wav_analisis(sumber, '_analisis16k.wav')
    e = energi_suara(x, sr)

    seg = []
    for s in data['segmen']:
        if s.get('src'):   # cuplikan dari berkas lain (gim): tanpa geser ke jeda, tanpa audio
            seg.append(dict(s, a=s['in'], b=s['out'], file=os.path.normpath(os.path.join(DIR, s['src'])), suara='gim'))
        elif s.get('snap', R) <= 0:   # titik potong pas di pergantian kamera: jangan digeser
            seg.append(dict(s, a=s['in'], b=s['out'], file=sumber))
        else:
            r = s.get('snap', R)
            a, b = geser_ke_jeda(e, s['in'], r), geser_ke_jeda(e, s['out'], r)
            seg.append(dict(s, a=a, b=b, file=sumber))

    # durasi kartu penutup: total = jumlah segmen + penutup - transisi x jumlah sambungan
    def penutup():
        return TOTAL - sum(s['b'] - s['a'] for s in seg) + T * len(seg)
    akhir = penutup()
    if akhir < 3.0 or akhir > 4.5:
        target = 3.6
        s = seg[-1]
        s['b'] = geser_ke_jeda(e, s['b'] - (target - akhir), 0.25) if not s.get('src') else s['b'] - (target - akhir)
        akhir = penutup()
    print(f'{"id":4} {"in":>8} {"out":>8} {"durasi":>7}  keterangan')
    for s in seg:
        print(f'{s["id"]:4} {s["a"]:8.2f} {s["b"]:8.2f} {s["b"] - s["a"]:7.2f}  {s.get("suara", "latar"):5} {s["kicker"]}: {s["teks"]}')
    print(f'penutup {akhir:.2f} dtk; total {sum(s["b"] - s["a"] for s in seg) + akhir - T * len(seg):.2f} dtk')

    suara_asli = data.get('suaraAsli', True)
    pakai_musik = data.get('pakaiMusik', True)

    # waktu mulai tiap segmen pada linimasa hasil
    mulai, L = [], 0.0
    for i, s in enumerate(seg):
        mulai.append(0.0 if i == 0 else L - T)
        L = (s['b'] - s['a']) if i == 0 else L + (s['b'] - s['a']) - T
    mulai_akhir = L - T

    # data waktu untuk pemutar slide 5 dan teleprompter (narasinya sendiri ada di js/narasi-klip.js)
    if data.get('dataBab'):
        bab = [{'t': round(mulai[i], 2), 'label': s['bab']} for i, s in enumerate(seg) if s.get('bab')]
        segmen = [{'t': round(mulai[i], 2), 'kicker': s['kicker'], 'teks': s['teks']} for i, s in enumerate(seg)]
        segmen.append({'t': round(mulai_akhir, 2), 'kicker': 'End card', 'teks': data['penutup']['judul']})
        isi = ('/* Dibuat otomatis oleh tools/klip/buat-klip.py dari klip.json. Jangan diedit manual. */\nwindow.KLIP = ' +
               json.dumps({'durasi': TOTAL, 'suaraAsli': suara_asli, 'bab': bab, 'segmen': segmen}, ensure_ascii=False, indent=2) + ';\n')
        with open(os.path.normpath(os.path.join(DIR, data['dataBab'])), 'w', encoding='utf-8') as fh:
            fh.write(isi)
        print('penanda bab:', ', '.join(f'{b["label"]} {b["t"]}' for b in bab))
    if '--rencana' in sys.argv:
        return

    # tingkat suara: ukur RMS tiap segmen lalu arahkan ke sasaran
    SASARAN = {'jelas': data.get('suaraJelasDb', -21.0), 'latar': data.get('suaraLatarDb', -31.0)}
    for s in seg:
        if s.get('src'):
            continue
        ukur = rms_db(x, sr, s['a'], s['b'])
        s['gain'] = float(np.clip(SASARAN[s.get('suara', 'latar')] - ukur, -12, 12))
    xm, srm = wav_analisis(musik, '_musik16k.wav')
    musik_db = rms_db(xm, srm, 0, len(xm) / srm)

    def lin(db):
        return 10 ** (db / 20)
    if suara_asli:
        # musik turun saat suara guru/murid ditonjolkan
        m_latar, m_jelas = lin(data.get('musikLatarDb', -30.0) - musik_db), lin(data.get('musikJelasDb', -41.0) - musik_db)
        m_gim = lin(data.get('musikGimDb', -26.0) - musik_db)
        titik = [(0.0, m_jelas)]
        for i, s in enumerate(seg):
            v = {'jelas': m_jelas, 'gim': m_gim}.get(s.get('suara'), m_latar)
            t0 = mulai[i] + (0.0 if i == 0 else T / 2)
            titik += [(t0, titik[-1][1]), (t0 + 0.6, v)]
        titik += [(mulai_akhir + T / 2, titik[-1][1]), (mulai_akhir + 0.9, m_latar * 1.15), (TOTAL, m_latar * 1.15)]
        titik = sorted({round(t, 3): v for t, v in titik}.items())
        vol_musik = f"volume='{ekspresi_linear(titik)}':eval=frame"
    else:
        vol_musik = 'volume=1.0'

    n = len(seg)
    args = [FFMPEG, '-hide_banner', '-loglevel', 'warning', '-stats', '-y']
    for s in seg:
        args += ['-ss', f'{s["a"]:.3f}', '-t', f'{s["b"] - s["a"]:.3f}', '-i', s['file']]
    for s in seg:
        args += ['-loop', '1', '-framerate', '30', '-t', f'{s["b"] - s["a"]:.3f}', '-i', os.path.join(OUT, f'cap_{s["id"]}.png')]
    args += ['-loop', '1', '-framerate', '30', '-t', f'{akhir:.3f}', '-i', os.path.join(OUT, 'penutup.png')]
    args += ['-i', musik, '-i', musik]   # dua salinan: diulang dengan crossfade agar sambungan tak terdengar
    im1, im2 = 2 * n + 1, 2 * n + 2

    f = []
    for i, s in enumerate(seg):
        d = s['b'] - s['a']
        f.append(f'[{i}:v]setpts=PTS-STARTPTS,scale=1920:1080:force_original_aspect_ratio=decrease,'
                 f'pad=1920:1080:-1:-1:color=black,fps=30,setsar=1,format=yuv420p[v{i}r]')
        cap = f'[{n + i}:v]format=rgba,setpts=PTS-STARTPTS'
        if i == 0:
            cap += ',fade=t=in:st=0.35:d=0.5:alpha=1'
        f.append(cap + f'[c{i}]')
        vid = f'[v{i}r][c{i}]overlay=0:0:shortest=1,format=yuv420p,settb=AVTB,trim=duration={d:.3f}'
        if i == 0:
            vid += ',fade=t=in:st=0:d=0.45'
        f.append(vid + f'[v{i}]')
        if suara_asli and s.get('src'):
            f.append(f'anullsrc=r=48000:cl=stereo,atrim=duration={d:.3f}[a{i}]')
        elif suara_asli:
            aud = (f'[{i}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,'
                   f'volume={s["gain"]:.2f}dB,atrim=duration={d:.3f}')
            if i == 0:
                aud += ',afade=t=in:st=0:d=0.35'
            f.append(aud + f'[a{i}]')
    f.append(f'[{2 * n}:v]format=yuv420p,fps=30,setsar=1,settb=AVTB,trim=duration={akhir:.3f},'
             f'fade=t=out:st={akhir - 0.7:.3f}:d=0.7[vz]')
    if suara_asli:
        f.append(f'anullsrc=r=48000:cl=stereo,atrim=duration={akhir:.3f}[az]')

    cur, L = 'v0', seg[0]['b'] - seg[0]['a']
    acur = 'a0'
    for i in range(1, n + 1):
        vin, ain = (f'v{i}', f'a{i}') if i < n else ('vz', 'az')
        d = (seg[i]['b'] - seg[i]['a']) if i < n else akhir
        f.append(f'[{cur}][{vin}]xfade=transition=fade:duration={T}:offset={L - T:.3f}[x{i}]')
        if suara_asli:
            f.append(f'[{acur}][{ain}]acrossfade=d={T}:c1=tri:c2=tri[ax{i}]')
            acur = f'ax{i}'
        cur, L = f'x{i}', L + d - T

    if pakai_musik:
        f.append(f'[{im1}:a][{im2}:a]acrossfade=d=2.5:c1=qsin:c2=qsin,atrim=0:{TOTAL:.3f},asetpts=PTS-STARTPTS,aresample=48000,'
                 f'aformat=sample_fmts=fltp:channel_layouts=stereo,{vol_musik},'
                 f'afade=t=in:st=0:d=1.5,afade=t=out:st={TOTAL - 3.0:.3f}:d=3.0[mus]')
    if suara_asli and pakai_musik:
        f.append(f'[{acur}][mus]amix=inputs=2:duration=first:normalize=0[mix]')
        akhir_audio = 'mix'
    elif suara_asli:
        akhir_audio = acur
    elif pakai_musik:
        akhir_audio = 'mus'
    else:
        f.append(f'anullsrc=r=48000:cl=stereo,atrim=duration={TOTAL:.3f}[hening]')
        akhir_audio = 'hening'
    keras = data.get('loudness', -16 if suara_asli else -23)
    if suara_asli or pakai_musik:
        f.append(f'[{akhir_audio}]loudnorm=I={keras}:TP=-2:LRA=11,aresample=48000,atrim=duration={TOTAL:.3f}[aout]')
    else:
        f.append(f'[{akhir_audio}]anull[aout]')
    f.append(f'[{cur}]trim=duration={TOTAL:.3f}[vout]')

    args += ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]',
             '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-profile:v', 'high', '-level', '4.1',
             '-pix_fmt', 'yuv420p', '-r', '30', '-g', '60', '-threads', '2', '-filter_complex_threads', '2',
             '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart',
             '-metadata', 'title=The Secret of the Golden Harvest - Teaching demo highlights (60 s)',
             '-metadata', 'artist=Jamaluddin, UPTD SMPN 2 Robatal', hasil + '.baru.mp4']
    jalankan(args)
    os.replace(hasil + '.baru.mp4', hasil)   # berkas lama baru diganti setelah perakitan berhasil
    poster = os.path.splitext(hasil)[0] + '-poster.jpg'
    jalankan([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{mulai[5] + 1.5:.2f}', '-i', hasil,
              '-frames:v', '1', '-q:v', '3', poster])
    print('selesai:', hasil)


if __name__ == '__main__':
    main()
