# Top Savaşı: kurulum ve dosya haritası

## Neden iki mod var?
- **Demo mod** (Firebase ayarı boşken): her şey tek cihazda çalışır, rakipler bottur. Arayüzü ve dengeyi denemek içindir.
- **Online mod** (`js/firebase-config.js` doluyken): bütün arkadaşlar aynı odaları, aynı canlı maçı ve aynı sıralamayı görür.
- Online moddayken bile adresin sonuna `#demo` yazarsan demo moda geçersin.

## 1) Firebase
1. https://console.firebase.google.com → **Create a project** → `topsavasi` (Analytics kapalı).
2. **Build → Authentication → Get started → Sign-in method → Email/Password** → aç → Save.
3. **Build → Realtime Database → Create database** → Belgium (europe-west1) → **locked mode**.
4. Realtime Database → **Rules** sekmesi → içindekini sil, bu klasördeki **database.rules.json** dosyasının içeriğini yapıştır → **Publish**.
5. ⚙️ **Project settings → Your apps → </> (Web)** → kaydet → çıkan `firebaseConfig` bloğunu `js/backend/firebase-config.js` içine yapıştır.
6. **Authentication → Settings → Authorized domains** → **Add domain** → `KULLANICIADIN.github.io`

## 2) GitHub Pages
1. GitHub'da `top-savasi` adında **Public** repo aç.
2. Repo sayfasında **uploading an existing file** linkine tıkla → bu klasördeki **her şeyi** (index.html, css, js, assets, ... ) sürükleyip bırak → **Commit changes**.
3. **Settings → Pages → Branch: main, / (root) → Save**. 1-2 dakika sonra adres: `https://KULLANICIADIN.github.io/top-savasi/`
4. Güncelleme yaparken sadece değişen dosyayı aynı yoldan tekrar yükle (Add file → Upload files, klasör yapısını koruyarak).

> Bilgisayarda test: klasörde `python3 -m http.server` çalıştırıp `http://localhost:8000` aç (çift tıklamayla açılmaz).

## 3) Telefonda
- Safari'de linki aç → Paylaş → **Ana Ekrana Ekle**. Uygulama gibi tam ekran açılır.
- **Profil** sekmesinin en altındaki **Motor kodu** herkeste aynı olmalı. Farklı çıkan olursa haber ver.

## Oyun mantığı (kısa)
- **Oda:** Kurucu kişi sayısını (2-6) ve başlama zamanını (30 sn / 1-2-5 dk / belirli bir saat) seçer. Oda dolar ve herkes karakterini seçerse beklemeden başlar. Süre dolunca en az 2 kişi varsa başlar, yoksa iptal olur. Kurucu "Hemen başlat" ile de başlatabilir.
- **Gizli seçim:** Kimin ne seçtiği maç başlayınca açıklanır. Seçim yapmayana rastgele karakter atanır.
- **Aynı maç herkeste:** Maç başlarken bir "tohum" (seed) sayısı üretilir. Her cihaz maçı bu tohumla kendisi hesaplar, bu yüzden herkes birebir aynı maçı görür. Sonradan giren izleyici maçın olduğu ana atlar.
- **Hakem:** Uygulaması açık olan herhangi bir oyuncu odayı başlatabilir veya bitirebilir. Firebase transaction'ları sayesinde bu iş yalnızca bir kez yapılır, puan iki kere yazılmaz.
- **Puan:** `kişi sayısı + 1 − 2 × sıra`. 1v1'de +1/−1, 6 kişilikte +5 +3 +1 −1 −3 −5 dağıtılır. Her maçta dağıtılan puanların toplamı 0'dır.

## Dosya haritası ve geliştirme
Hangi dosyanın ne işe yaradığı ve neyi değiştirmek için hangi dosyaların gönderileceği **AI_REHBER.md** dosyasında anlatılıyor.

## Bilinen sınırlar
- Giriş isim + 4 haneli PIN ile Firebase Auth üzerinden yapılıyor. Kurallar puanın bir seferde en fazla ±5 değişmesine izin veriyor; tam hile koruması için sunucu fonksiyonu (Firebase Blaze planı) gerekir.
- Gizli seçim arayüzde gizli. Veritabanını elle kurcalayan biri kimin ne seçtiğini görebilir.
- PIN unutulursa: Firebase konsolu → Authentication → o kullanıcıyı sil, Realtime Database → players → o ismi sil.
- Hakem rolünü uygulaması açık oyuncular üstlendiği için, odadaki herkes uygulamayı kapatırsa oda ilk açan kişide başlar veya biter.
