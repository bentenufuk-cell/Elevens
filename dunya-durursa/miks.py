"""Seslendirme + müzik + efektleri tek ses dosyasında karıştırır (cikti/ses_miks.wav).
Efekt zamanları zamanlama.json'daki kelimelerden hesaplanır (render.js ile aynı kelimeler)."""
import json, subprocess

TM = json.load(open("zamanlama.json"))
def WT(seg, i): return [w for w in TM["words"] if w["seg"] == seg][i]["s"]

DUR = round(TM["duration"] + 0.55, 2)
T_STOP, T_FLY = WT(0, 3), WT(0, 4)
T_DURUR, T_SEN = WT(2, 1), WT(2, 3)
S4 = TM["segments"][3]["s"]
S5 = TM["segments"][4]["s"]
T_BES, T_DONER, T_YERDE = WT(6, 0), WT(6, 5), WT(6, 7)
MUSIC_PEAK = 30.19                        # müzik dosyasındaki en güçlü an
MUSIC_OFFSET = max(0.0, MUSIC_PEAK - T_DONER)  # zirve "yeniden döner" anına denk gelsin
step = (T_DONER - 0.04 - T_BES) / 5

# (dosya, başlangıç sn, kazanç dB)
SFX = [
    ("whoosh", 0.00, -4), ("fren", T_STOP - 0.05, 0), ("whoosh", T_FLY - 0.05, -2),
    ("darbe", T_DURUR - 0.04, -3),
    ("darbe", T_SEN - 0.04, -6), ("whoosh", T_SEN - 0.05, -3), ("ruzgar", T_SEN - 0.1, -12),
    ("ruzgar", S4 - 0.1, -11),
    ("dalga", S5 - 0.4, -9),
    ("yukselis", T_DONER - 2.9, -10),
    *[("tik", T_BES + i * step, 20) for i in range(5)],
    ("fren", T_DONER - 0.05, 0), ("darbe", T_DONER - 0.02, -2),
    ("whoosh", T_YERDE + 0.05, -3), ("ruzgar", T_YERDE, -12),
]
inputs = ["-i", "ses/anlatim.wav", "-ss", f"{MUSIC_OFFSET:.2f}", "-i", "ses/muzik.mp3"]
for name, _, _ in SFX:
    inputs += ["-i", f"ses/sfx_{name}.mp3"]
f = []
f.append("[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=2.0,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,asplit=3[v][vsc0][vsc1]")
f.append("[vsc0]apad[vsc]")
f.append("[vsc1]apad[vsc2]")
f.append(f"[1:a]aresample=48000,volume=-9dB,apad,afade=t=out:st={DUR-1.0}:d=1.0[m]")
f.append("[m][vsc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=300[md]")
labels = []
for i, (name, st, db) in enumerate(SFX):
    ms = max(0, int(st * 1000))
    f.append(f"[{i+2}:a]aresample=48000,aformat=channel_layouts=stereo,volume={db}dB,adelay={ms}|{ms}[s{i}]")
    labels.append(f"[s{i}]")
f.append(f"{''.join(labels)}amix=inputs={len(SFX)}:normalize=0:duration=longest[fx]")
f.append("[fx][vsc2]sidechaincompress=threshold=0.03:ratio=5:attack=10:release=250[fxd]")
f.append(f"[v][md][fxd]amix=inputs=3:normalize=0:duration=longest,"
         f"apad=whole_dur={DUR},atrim=0:{DUR},loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]")
cmd = ["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(f), "-map", "[out]",
       "-c:a", "pcm_s16le", "cikti/ses_miks.wav"]
subprocess.run(cmd, check=True)
print(f"ok  sure={DUR}  muzik_ofset={MUSIC_OFFSET:.2f}")
