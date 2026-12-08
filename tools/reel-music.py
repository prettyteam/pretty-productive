#!/usr/bin/env python3
"""Free music for Reels the auto-poster posts (Dec 8 2026, Alexandra: "dom puts it in marketing checked, and note the
music and then you add the song into it").

The auto-poster (Zapier) can't pick songs from Instagram's music list, and a real copyrighted song baked into the video
gets muted or taken down. So the Reel gets ORIGINAL music made right here, in the style of the song Dom typed in the
Music box on the proof (saved as text 'music:<post id>'). Everything below is made from scratch by this script (no
samples, no downloads), so it is free to use. Her standing music rules (reel-audio skill): 90s pop, 90s rom-com songs,
hit movie songs like Dirty Dancing, oldies like Hall & Oates and Billy Joel. Happy, fun, light, nostalgic.

  python3 tools/reel-music.py styles                      # list the styles
  python3 tools/reel-music.py pick "<Dom's music note>"   # which style fits her note
  python3 tools/reel-music.py make <style> <out.wav> [seconds]
  python3 tools/reel-music.py mix <in video> <out.mp4> <style or audio file> [keep]   # keep = Dom's own sound at 25%

mix makes the .mp4 Instagram-ready the same way as tools/ig-video.py reel (1080x1920, H.264/AAC, max 90 s), with the
music faded in and out. Write what was added back as text 'musicdone:<post id>' (for example
"Oldies style, like Rich Girl (free music made for us)") so the proof shows it under the Music box.
"""
import sys, os, subprocess, tempfile, wave
import numpy as np

SR = 44100
STYLES = {
    'pop90':    dict(name='90s pop', bpm=100, key=60, prog=[0, 7, 9, 5], minor=[False, False, True, False], voice='pluck', drums='pop', words=['90', 'pop', 'rom', 'romcom', 'rom-com', 'notting', 'pretty woman', 'clueless', 'spice', 'backstreet', 'nsync', 'britney', 'mariah', 'whitney', 'shania', 'happy', 'fun', 'upbeat']),
    'oldies':   dict(name='Oldies', bpm=118, key=62, prog=[0, 9, 5, 7], minor=[False, True, False, False], voice='organ', drums='motown', words=['hall', 'oates', 'rich girl', 'billy joel', 'motown', 'oldies', '60', '70', 'classic', 'supremes', 'temptations', 'beach boys', 'abba', 'disco', 'elton', 'feel-good', 'feel good']),
    'movie80':  dict(name='80s movie', bpm=108, key=57, prog=[0, 5, 9, 7], minor=[False, False, True, False], voice='pad', drums='gated', words=['dirty dancing', 'time of my life', '80', 'movie', 'footloose', 'flashdance', 'breakfast club', 'top gun', 'ghostbusters', 'madonna', 'cyndi', 'soundtrack', 'synth']),
    'acoustic': dict(name='Soft acoustic', bpm=84, key=64, prog=[0, 7, 9, 5], minor=[False, False, True, False], voice='guitar', drums='shaker', words=['acoustic', 'soft', 'calm', 'chill', 'relax', 'spa', 'cozy', 'slow', 'piano', 'guitar', 'lofi', 'lo-fi', 'christmas', 'holiday', 'jazz']),
}


def pick(note):
    n = (note or '').lower()
    best, score = 'pop90', 0
    for k, s in STYLES.items():
        sc = sum(1 for w in s['words'] if w in n)
        if sc > score: best, score = k, sc
    return best


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-3))
    return e


def tone(m, dur, voice):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    if voice == 'organ':
        w = sum(np.sin(2 * np.pi * f * h * t) / h for h in (1, 2, 3, 4)) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * t))
        return w * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.03).clip(0)
    if voice == 'pad':
        w = sum(np.sin(2 * np.pi * f * (1 + d) * t) for d in (-0.004, 0, 0.004)) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
        return w * np.minimum(1, t / 0.12) * np.minimum(1, (dur - t) / 0.2).clip(0)
    if voice == 'guitar':   # Karplus-Strong plucked string
        p = int(SR / f); buf = np.random.default_rng(int(m * 7)).uniform(-1, 1, p); out = np.zeros(n)
        for i in range(n):
            out[i] = buf[i % p]; buf[i % p] = 0.996 * 0.5 * (buf[i % p] + buf[(i + 1) % p])
        return out
    # pluck: bright saw-ish, quick decay
    w = sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 7))
    return w * env(n, 0.003, 0.25)


def drum(kind, n, seed):
    t = np.arange(n) / SR; rng = np.random.default_rng(seed)
    if kind == 'kick':
        f = 50 + 90 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    if kind == 'snare':
        return (rng.uniform(-1, 1, n) * 0.7 + 0.3 * np.sin(2 * np.pi * 190 * t)) * np.exp(-t * 18)
    if kind == 'gated':
        return rng.uniform(-1, 1, n) * (t < 0.16) * 0.9
    if kind == 'hat':
        x = rng.uniform(-1, 1, n); x = np.diff(np.concatenate([[0], x])); return x * np.exp(-t * 60) * 0.5
    if kind == 'tamb':
        x = rng.uniform(-1, 1, n); x = np.diff(np.concatenate([[0], x])); return x * np.exp(-t * 25) * 0.6
    if kind == 'shaker':
        x = rng.uniform(-1, 1, n); return x * np.exp(-((t - 0.03) ** 2) / 0.0004) * 0.25
    return np.zeros(n)


def make(style, seconds=30):
    s = STYLES[style]; beat = 60 / s['bpm']; bar = 4 * beat
    total = int(seconds * SR) + SR
    L = np.zeros(total); R = np.zeros(total)

    def add(x, at, gl, gr):
        i = int(at * SR); x = x[:max(0, total - i)]
        L[i:i + len(x)] += x * gl; R[i:i + len(x)] += x * gr

    nbars = int(np.ceil(seconds / bar)) + 1
    for b in range(nbars):
        ch = b % 4; root = s['key'] + s['prog'][ch] - (12 if s['prog'][ch] > 6 else 0)
        third = 3 if s['minor'][ch] else 4
        notes = [root, root + third, root + 7]
        t0 = b * bar
        # chords
        if s['voice'] in ('organ', 'pad'):
            for m in notes: add(tone(m, bar * 0.98, s['voice']) * 0.12, t0, 0.8, 1.0)
        else:   # arpeggio, 8ths
            arp = notes + [notes[1] + 12, notes[2], notes[1], notes[0] + 12, notes[2]]
            for k in range(8): add(tone(arp[k], beat * 0.5 * (3 if s['voice'] == 'guitar' else 1.6), s['voice']) * 0.16, t0 + k * beat / 2, 1.0 if k % 2 else 0.7, 0.7 if k % 2 else 1.0)
        # bass
        bpat = [0, 0, 7, 0] if s['drums'] != 'motown' else [0, 4 if not s['minor'][ch] else 3, 7, 9]
        for k in range(4):
            m = root - 24 + bpat[k]; n = int(beat * 0.9 * SR); tt = np.arange(n) / SR
            add(np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 2.5) * 0.35, t0 + k * beat, 1, 1)
        # a simple hook melody every other bar (major pentatonic)
        if b % 2 == 1 and s['voice'] != 'guitar':
            pent = [0, 2, 4, 7, 9]; rng = np.random.default_rng(b // 4)
            for k in range(4):
                m = s['key'] + 12 + pent[rng.integers(0, 5)]
                add(tone(m, beat * 0.9, 'pluck') * 0.09, t0 + k * beat, 0.9, 0.9)
        # drums
        for k in range(4):
            at = t0 + k * beat
            if s['drums'] != 'shaker':
                if k in (0, 2) or s['drums'] == 'pop': add(drum('kick', int(0.4 * SR), b * 9 + k), at, 0.5, 0.5)
                if k in (1, 3): add(drum('gated' if s['drums'] == 'gated' else 'snare', int(0.25 * SR), b * 7 + k), at, 0.28, 0.28)
                if s['drums'] == 'motown' and k in (1, 3): add(drum('tamb', int(0.2 * SR), b * 5 + k), at, 0.15, 0.25)
                for h in range(2): add(drum('hat', int(0.08 * SR), b * 11 + k * 2 + h), at + h * beat / 2, 0.12, 0.08)
            else:
                for h in range(2): add(drum('shaker', int(0.12 * SR), b * 3 + k * 2 + h), at + h * beat / 2, 0.15, 0.2)
                if k == 0: add(drum('kick', int(0.4 * SR), b) * 0.6, at, 0.3, 0.3)
    st = np.stack([L, R], 1)[:int(seconds * SR)]
    st /= max(1e-6, np.abs(st).max()) / 0.85
    return st


def write_wav(st, path):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())


def dur_of(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip() or 0)


def has_audio(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return bool(r.stdout.strip())


def mix(src, out, music, keep=False):
    d = min(90.0, dur_of(src) or 30.0)
    tmp = None
    if music in STYLES:
        tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False).name; write_wav(make(music, d + 1), tmp); music = tmp
    vf = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p"
    fade = f"afade=t=in:d=0.6,afade=t=out:st={max(0, d - 1.5):.2f}:d=1.5"
    if keep and has_audio(src):
        af = f"[1:a]volume=0.8,{fade}[m];[0:a]volume=0.25[v];[m][v]amix=inputs=2:duration=first:normalize=0[a]"
    else:
        af = f"[1:a]volume=0.8,{fade}[a]"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-stream_loop', '-1', '-i', music, '-t', f'{d:.2f}',
                    '-filter_complex', af, '-map', '0:v:0', '-map', '[a]', '-vf', vf,
                    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '19', '-maxrate', '20M', '-bufsize', '20M',
                    '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', out], check=True)
    if tmp: os.remove(tmp)
    print('made', out, f'{d:.1f}s')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] == 'styles':
        for k, s in STYLES.items(): print(k, '-', s['name'])
    elif a[0] == 'pick':
        k = pick(' '.join(a[1:])); print(k, '-', STYLES[k]['name'])
    elif a[0] == 'make':
        write_wav(make(a[1], float(a[3]) if len(a) > 3 else 30), a[2]); print('made', a[2])
    elif a[0] == 'mix':
        mix(a[1], a[2], a[3], len(a) > 4 and a[4] == 'keep')
