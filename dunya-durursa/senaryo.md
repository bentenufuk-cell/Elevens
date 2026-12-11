# Dünya 5 saniyeliğine dönmeyi bıraksaydı? (v2, 29,3 sn)

| # | Zaman | Seslendirme |
|---|-------|-------------|
| 1 | 0.0–3.7 sn | Dünya beş saniyeliğine dursa, ses hızından hızlı fırlarsın. |
| 2 | 4.0–7.7 sn | Çünkü Türkiye'de şu an bile, saatte bin üç yüz kilometreyle dönüyorsun. |
| 3 | 7.9–11.2 sn | Dünya durur, ama sen ve üstündeki her şey doğuya fırlar. |
| 4 | 11.3–15.4 sn | Hava da durmaz: en güçlü hortumun neredeyse üç katı hızda bir rüzgâr eser. |
| 5 | 15.7–17.7 sn | Okyanuslar kıtaların üzerine yürür. |
| 6 | 17.9–21.8 sn | Tek kurtulan? Tam kutup noktasındakiler. Orada hız neredeyse sıfır. |
| 7 | 21.9–26.1 sn | Beş saniye sonra Dünya yeniden döner, ve yerde kalan her şey bu kez batıya savrulur. |
| 8 | 26.2–28.8 sn | Sen nerede olmak isterdin? Yorumlara yaz. |

## Ekranda
1. Kanca: hızla dönen Dünya + "DÜNYA 5 SANİYE DURSA?" → 1,3 sn'de fren/sarsıntı → "SEN" ses hızında fırlar, "SES HIZINDAN HIZLI FIRLARSIN".
2. Türkiye vurgulu küre, 39. paralel akıyor, sayaç 1.300 km/sa, "SES HIZI: 1.225 km/sa".
3. "DURDU!" → şehir yakın çekim, araçlar ve insanlar doğuya savrulur ("DOĞU →").
4. Rüzgâr çizgileri küreyi sarar; hortum 480 km/sa vs bu rüzgâr 1.300 km/sa (~3×).
5. Dev dalga kıyı şehrinin üzerine yürür.
6. Dönüş hızı haritası: EKVATOR 1.670 km/sa, TAM KUTUP ≈ 0 km/sa.
7. 5-4-3-2-1 geri sayım → Dünya yeniden döner → yerde kalanlar batıya savrulur ("← BATI", "2. DARBE").
8. "NEREDE OLMAK İSTERDİN?" + EKVATOR / TÜRKİYE / KUTUP + "YORUMLARA YAZ ▶".

## Hesaplar
- Yüzey hızı = 1.670 km/sa × cos(enlem). İstanbul (41°K) ≈ 1.260, Ankara (40°K) ≈ 1.280 km/sa → "1.300".
- Ses hızı (15 °C) ≈ 1.225 km/sa → Türkiye'de dönüş hızı ses hızının biraz üstünde.
- En güçlü ölçülen hortum rüzgârı ≈ 480 km/sa (Oklahoma, 1999) → 1.300 / 480 ≈ 2,7 ("neredeyse üç katı").
- Yalnızca tam kutup noktasında hız ≈ 0 (80°K'de bile ≈ 290 km/sa).
- Dünya yeniden dönünce hâlâ doğuya uçan cisimler zeminle yeniden aynı hıza gelir; savrulan, yerde durmuş olanlardır ve bu kez batıya savrulurlar.

## Üretim
- Seslendirme: ElevenLabs, "Kadir Kayışcı" sesi, eleven_multilingual_v2 (tts.py), duraklamalar kısaltıldı (sikistir.py).
- Müzik ve efektler: ElevenLabs Music + Sound Effects (sfx.py), karışım miks.py (-14 LUFS).
- Görüntü: index.html + render.js (d3-geo, Natural Earth kara verisi), kare.mjs ile Playwright'ta 30 fps çizildi.
- v1 eleştirisi bir alt ajan tarafından yapıldı; v2'de kanca, tempo, okunabilirlik ve fizik düzeltildi.
