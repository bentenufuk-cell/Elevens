"""Ses efektlerini ve arka plan müziğini ElevenLabs ile üretir."""
import json, os, sys, urllib.request, urllib.error

KEY = os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")

def post(url, body, out):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "xi-api-key": KEY})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            open(out, "wb").write(r.read())
        print("ok", out)
    except urllib.error.HTTPError as e:
        print("HATA", out, e.code, e.read()[:300])

SFX = {
    "fren": ("Massive planetary brake: deep metallic screech and colossal low boom impact, cinematic, earth-shaking", 2.5),
    "darbe": ("Huge cinematic sub bass impact boom with debris, trailer hit", 2.0),
    "whoosh": ("Very fast whoosh, object flying past at supersonic speed, sonic boom crack at the end", 1.5),
    "ruzgar": ("Violent hurricane wind roar, howling extreme wind gusts, debris", 5.0),
    "dalga": ("Gigantic ocean wave rising and crashing, deep roaring water, tsunami", 3.5),
    "tik": ("Single loud clock tick, dramatic, dry", 0.5),
    "yukselis": ("Cinematic tension riser building up, rising pitch, ends abruptly", 3.0),
    "glitch": ("Short digital glitch stutter sound, electronic", 0.6),
}
only = sys.argv[1:]
for name, (prompt, dur) in SFX.items():
    if only and name not in only:
        continue
    post("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192",
         {"text": prompt, "duration_seconds": dur, "prompt_influence": 0.5}, f"ses/sfx_{name}.mp3")

if not only or "muzik" in only:
    post("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192",
         {"prompt": "Dark cinematic sci-fi documentary underscore for a short vertical video. "
                    "Pulsing low synth bass, ticking hi-hat, tense and mysterious, steadily building "
                    "energy, big hit at the end. Instrumental, no vocals. 110 BPM.",
          "music_length_ms": 36000, "force_instrumental": True}, "ses/muzik.mp3")
