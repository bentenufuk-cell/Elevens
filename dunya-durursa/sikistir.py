"""Seslendirmedeki uzun sessizlikleri kısaltır; kelime zamanlamalarını da kaydırır.
Kullanım: python3 sikistir.py ses/kadir3 -> ses/anlatim.wav + zamanlama.json"""
import json, re, subprocess, sys

src = sys.argv[1]
KEEP = 0.25      # bir duraklamada bırakılacak sessizlik (sn)
MIN = 0.32       # bundan uzun duraklamalar kısaltılır

log = subprocess.run(["ffmpeg", "-hide_banner", "-i", src + ".mp3", "-af", "silencedetect=noise=-35dB:d=0.3", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", log)]
ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", log)]
cuts = []  # (kesim başı, kesim sonu)
for s, e in zip(starts, ends):
    if e - s > MIN:
        mid = (s + e) / 2
        half = (e - s - KEEP) / 2
        cuts.append((mid - half, mid + half))
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src + ".mp3"],
                           capture_output=True, text=True).stdout)
keeps, cur = [], 0.0
for a, b in cuts:
    keeps.append((cur, a)); cur = b
keeps.append((cur, dur))
fl = []
for i, (a, b) in enumerate(keeps):
    fl.append(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0, b - a - 0.01):.4f}:d=0.01[k{i}]")
fl.append("".join(f"[k{i}]" for i in range(len(keeps))) + f"concat=n={len(keeps)}:v=0:a=1[out]")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src + ".mp3", "-filter_complex", ";".join(fl), "-map", "[out]",
                "-ar", "44100", "ses/anlatim.wav"], check=True)

def remap(t):
    removed = sum(max(0, min(t, b) - a) for a, b in cuts)
    return t - removed

d = json.load(open(src + ".json"))
al = d["alignment"]; chars = al["characters"]
st = [remap(x) for x in al["character_start_times_seconds"]]
en = [remap(x) for x in al["character_end_times_seconds"]]
text = "".join(chars)
words, cw = [], None
for i, c in enumerate(chars):
    if c.isspace():
        if cw: words.append(cw); cw = None
        continue
    if cw is None: cw = {"w": "", "s": st[i], "e": en[i]}
    cw["w"] += c; cw["e"] = en[i]
if cw: words.append(cw)
segs, pos = [], 0
for s in d["segments"]:
    i = text.find(s, pos); j = i + len(s) - 1
    segs.append({"s": st[i], "e": en[j], "text": s}); pos = j
for w in words:
    w["seg"] = next(k for k, s in enumerate(segs) if s["s"] - 0.01 <= w["s"] <= s["e"] + 0.01)
json.dump({"segments": segs, "words": words, "duration": en[-1]}, open("zamanlama.json", "w"), ensure_ascii=False, indent=0)
print(f"{len(cuts)} duraklama kısaltıldı, {dur:.2f} -> {en[-1]:.2f} sn")
for k, s in enumerate(segs): print(k, f"{s['s']:.2f}-{s['e']:.2f}", s["text"][:40])
