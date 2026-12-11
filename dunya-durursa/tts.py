"""Seslendirmeyi ElevenLabs ile üretir; karakter zamanlamalarını da kaydeder.
API anahtarı ortamdaki ağ vekili tarafından eklenir; yerelde ELEVENLABS_API_KEY kullanılır."""
import base64, json, os, sys, urllib.request

VOICE = sys.argv[1] if len(sys.argv) > 1 else "j82ax9yhzfYwq9lDvRWL"  # Kadir Kayışcı
MODEL = sys.argv[2] if len(sys.argv) > 2 else "eleven_multilingual_v2"
OUT = sys.argv[3] if len(sys.argv) > 3 else "ses/anlatim"

SEGMENTS = [
    "Dünya beş saniyeliğine dursa, ses hızından hızlı fırlarsın.",
    "Çünkü Türkiye'de şu an bile, saatte bin üç yüz kilometreyle dönüyorsun.",
    "Dünya durur, ama sen ve üstündeki her şey doğuya fırlar.",
    "Hava da durmaz: en güçlü hortumun neredeyse üç katı hızda bir rüzgâr eser.",
    "Okyanuslar kıtaların üzerine yürür.",
    "Tek kurtulan? Tam kutup noktasındakiler. Orada hız neredeyse sıfır.",
    "Beş saniye sonra Dünya yeniden döner, ve yerde kalan her şey bu kez batıya savrulur.",
    "Sen nerede olmak isterdin? Yorumlara yaz.",
]
text = " ".join(SEGMENTS)

body = {
    "text": text,
    "model_id": MODEL,
    "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.35,
                       "use_speaker_boost": True, "speed": 1.15},
}
req = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192",
    data=json.dumps(body).encode(), method="POST",
    headers={"Content-Type": "application/json",
             "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")})
with urllib.request.urlopen(req, timeout=300) as r:
    d = json.load(r)
open(OUT + ".mp3", "wb").write(base64.b64decode(d["audio_base64"]))
al = d.get("normalized_alignment") or d["alignment"]
json.dump({"text": text, "segments": SEGMENTS, "alignment": d["alignment"],
           "normalized_alignment": d.get("normalized_alignment")},
          open(OUT + ".json", "w"), ensure_ascii=False)
print("sure:", al["character_end_times_seconds"][-1])
