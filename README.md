# Yunus Samet: Elazığ, Emanet

Tarayıcıda oynanan 3D açık dünya devriye oyunu. Aile içi hediye; resmi bir kurumla ilgisi yok, kişiler ve olaylar kurgu.

- Telefon: ekranı sürükleyerek sür, sağdaki düğmelerle in, bin, siren
- Bilgisayar: WASD ya da ok tuşları, F in ve bin, E siren, M harita

## Dosyalar

- `hikaye.js`: bölümler, diyaloglar, yan görevler
- `metinler.js`: çevirme ve kısa laflar
- `harita.js`: Elazığ merkezinin yol ağı ve bina yerleşimi
- `dunya.js`: ışık, binalar, yollar, insanlar
- `arac.js`: arabalar
- `oyun.js`: sürüş ve görevler
- `ses.js`: motor sesi (hesapla üretilir)
- `model/`: motor, araba ve karakter modelleri (GLB)

Derleme yok. Yerelde denemek için klasörde `python3 -m http.server` çalıştır.

Harita verisi © OpenStreetMap katkıda bulunanlar, ODbL. 3D için three.js ve GLTFLoader (MIT).
