# TOP SAVAŞI: AI REHBERİ
> Yeni bir sohbete geçtiğinde **önce bu dosyayı** gönder. Sonra sadece aşağıdaki tabloda yazan dosyaları ekle. Bütün projeyi göndermene gerek yok.

## 1. Oyun ne?
Tarayıcıda oynanan, 2-6 kişilik bir "top savaşı". Her oyuncu maçtan önce gizlice bir karakter seçer: Elektrik, Kalkan, Ateş, Buz, Rüzgar, Zehir, Vampir ya da Diken. Toplar kare bir arenada **kendi kendine** fizikle sekip çarpışır, çarpıştıkça birbirlerinin canını yer. Her karakterin bir antisi var. Anti küçük bir avantaj (yaklaşık %65-75 kazanma), kesin galibiyet değil. Her karakterin güçlü olduğu bir anı ve savunmasız kaldığı bir anı var. Aynı maçta iki kişi aynı karakteri alamaz. Sonuçlar sıralama puanına işlenir.
- Teknik: vanilla JS (ES module), Canvas 2D, derleme yok. GitHub Pages'te yayında, çok oyunculu kısım Firebase Realtime Database ile çalışıyor.
- Firebase ayarı boşsa oyun **demo mod**da açılır: odalar tek cihazda, rakipler bot.

## 2. Altın kurallar (bozma!)
1. **Deterministik simülasyon:** Maçı her cihaz kendisi hesaplar ve hepsi aynı sonucu bulmalı. Bu yüzden `js/game/`, `js/core/` dosyalarında ve karakter/durum dosyalarının **SİMÜLASYON** bölümlerinde (`init`, `onStep`, `hitMul`, `hurtMul`, `dodgeChance`, `onHit`, `onHurt`, `apply`, `tick`):
   - `Math.random`, `Math.sin/cos/atan2/exp/pow`, `Date.now` **yasak**.
   - Rastgelelik gerekiyorsa `sim.rng()`, karekök gerekiyorsa `Math.sqrt` kullan.
   - **GÖRSEL** bölümlerde (`draw*`, `tint`, `onEvent`, `onApply`) ve `js/render/` içinde her şey serbest.
2. Sim tarafı DOM'a ya da çizime dokunmaz. Görsel tarafı sim durumunu **değiştirmez**, sadece okur.
3. Bir dosya tek bir işi yapar. Yeni özellik eklerken yeni dosya açmak, var olan bir dosyayı şişirmekten iyidir.
4. Değişiklik yaptıktan sonra denge testlerini çalıştır: `node tools/denge-testi.mjs 150` (genel oranlar) ve `node tools/eslesme-tablosu.mjs 100` (kim kimi yener). Hedefler: anti eşleşmeleri %60-75, diğer 1v1 eşleşmeleri %35-65, 6 kişilikte her karakter %11-22.
5. Tasarım ilkesi: **kimse kimseden üstün olmasın.** Her güç, yeri gelince büyük bir dezavantaja dönüşmeli (karakter dosyasındaki `plus` ve `minus` alanları).
6. **Performans:** Her karede çalışan çizim kodunda `shadowBlur`, `createRadialGradient` ve `createLinearGradient` KULLANMA, bunlar telefonda FPS düşürüyor. Parıltı için `render/cache.js` içindeki `drawGlow()` fonksiyonunu kullan, top gövdesi de oradan önbellekli geliyor. Diziyi her karede `filter` ile yeniden üretme.
7. Metinler Türkçe. Kullanıcıdan gelen yazıyı (isim, oda adı) DOM'a her zaman `textContent` ile koy (`el()` bunu zaten yapıyor).

## 3. Ne değiştireceksen, hangi dosyaları göndermen yeterli?
| İş | Gönderilecek dosyalar |
|---|---|
| Bir karakterin gücü, sayıları ya da görseli (örn. elektrik topu) | `js/characters/elektrik.js` |
| Yanma / donma / zehir / şok etkisi | `js/status/<durum>.js` |
| Anti zinciri, anti gücü (eşleşme bazında) | `js/characters/anti.js` (+ genel çarpan için `js/core/config.js`) |
| Karakter dağıtımı (ana seçim, yedek, kura) | `js/game/referee.js` (`assignChars`) + `js/screens/room.js` |
| Yeni karakter eklemek | `js/characters/index.js` + `anti.js` + yeni dosya (şablon: 6. bölüm) |
| Top fiziği (sekme, ağırlık, hız, dönme) | `js/core/config.js` (PHYS) + gerekirse `js/game/physics.js` |
| Hasar formülü, kritik vuruş, kalkan emmesi | `js/game/damage.js` + `js/core/config.js` |
| Maç süresi, arenanın daralması, puan formülü | `js/core/config.js` |
| Topun çizimi (gövde, can halkası, isim, ezilme) | `js/render/ball.js` |
| Parçacık, yazı ve şimşek efektleri | `js/render/fx.js` |
| Arena zemini ve duvarlar | `js/render/arena.js` |
| CraftPix asset bağlamak | `js/assets/manifest.js` (+ PNG'leri `assets/` altına koy) |
| Ana ekran (oda listesi, sekmeler) | `js/screens/home.js` + `css/arena-list.css` (+ gerekirse `index.html`) |
| Sıralama sekmesi | `js/screens/rank.js` + `css/rank.css` |
| Karakterler sekmesi | `js/screens/chars.js` + `css/chars.css` |
| Oda kurma penceresi | `js/screens/create.js` + `css/modal.css` |
| Oda / lobi ekranı | `js/screens/room.js` + `css/room.css` |
| Maç izleme ekranı | `js/screens/match.js` + `css/match.css` |
| Maç sonu penceresi | `js/screens/results.js` + `css/match.css` |
| Giriş ekranı | `js/screens/login.js` + `css/login.css` |
| Renkler, butonlar, yazı tipleri (genel) | `css/base.css` |
| Üst bar / alt sekme çubuğu | `css/layout.css` |
| Oda ne zaman başlar ya da biter (hakem) | `js/game/referee.js` |
| Firebase veri yapısı / giriş | `js/backend/firebase.js` (demo karşılığı: `js/backend/local.js`) + `database.rules.json` |
| Oda kuralları (katılma, çıkma, kuruculuk devri, atma, iptal, geçmiş kaydı, temizlik) | `js/game/room-rules.js` |
| Profil sekmesi (istatistik, son maçlar, motor kodu) | `js/screens/profile.js` + `css/profile.css` |
| Ses efektleri | `js/audio/sfx.js` |
| Uygulama ikonu / ana ekrana ekle | `manifest.webmanifest` + `assets/ui/icon-*.png` |
| Botlar (sadece demo) | `js/backend/local.js` |

`index.html` sadece ekranların HTML iskeleti. Bir ekrana yeni bir buton ya da kutu eklenecekse o zaman gönder.

## 4. Dosya haritası
```
database.rules.json     Firebase güvenlik kuralları (konsola yapıştırılır)
manifest.webmanifest    ana ekrana ekle (PWA)
index.html              ekran iskeletleri (scr-login, scr-home, scr-room, scr-match, modal-create)
css/                    base, layout, login, arena-list, rank, chars, room, match, modal
js/main.js              açılış: arka uç seçimi, sprite yükleme, saniyelik hakem döngüsü
js/core/   config.js    CFG (maç kuralları) + PHYS (fizik) + placementPoints (puan)
           rng.js       tohumlu rastgele sayı üreteci
           util.js      isim → anahtar, PIN özeti, saat biçimi, Türkçe ek (genitive)
           state.js     S: paylaşılan durum (be, me, rooms, board)
js/game/   sim.js       maç motoru: adım, çarpışma döngüsü, durum etkisi tikleri, sonuç
           physics.js   kütle, momentum, esneklik, sürtünme, dönme, duvar pürüzü
           damage.js    bütün hasarlar buradan geçer
           referee.js   odayı başlatma, bitirme, iptal etme + sonuç ve puan hesabı
js/characters/          her karakter kendi dosyasında + anti.js + index.js (kayıt)
js/status/              yanma, donma, zehir, sok + index.js (kayıt)
js/render/ renderer.js  kamera, olay→efekt yönlendirme, çizim sırası
           ball.js      top gövdesi (dönme, ezilme, durum rengi, can halkası, isim)
           fx.js        parçacıklar, yazılar, halkalar, şimşek, sprite animasyonları
           arena.js     zemin + daralan alan + kenar
           sprites.js   manifest'teki PNG'leri yükler, oynatır
           icons.js     ikon önbelleği
js/assets/manifest.js   CraftPix PNG → efekt anahtarı eşlemesi
js/backend/             firebase.js (online), local.js (demo + botlar), firebase-config.js
js/audio/  sfx.js       WebAudio ses efektleri (dosyasız) + sessiz düğmesi
js/game/   room-rules.js oda kuralları  ·  selftest.js motor kodu (cihazlar aynı mı)
js/ui/     dom.js       el(), ballEl(), toast()
           nav.js       ekran geçişi: register() / go()
js/screens/             login, home, rank, chars, profile, create, room, match, results
tools/denge-testi.mjs   node ile denge testi
tools/eslesme-tablosu.mjs  kim kimi yener tablosu
tools/asset-paketle.py  CraftPix PNG → sprite sheet
assets/                 fx/ arena/ ui/ (CraftPix PNG'leri buraya)
```

## 5. Bir maç nasıl akıyor?
1. Oda `lobby` durumunda açılır, oyuncular katılıp gizlice karakter seçer.
2. Başlama koşulu oluşunca hakem (`referee.js`) odayı başlatır: oda dolup herkes seçtiyse, başlama saati geldiyse ve en az 2 kişi varsa, ya da kurucu "Hemen başlat"a bastıysa. Odaya `seed`, `matchStart` ve `chars` yazılır, durum `live` olur.
3. Herkes `new Sim(seed, entriesFromRoom(room))` ile maçı **kendisi** oynatır. Maç saati `server zamanı − matchStart` ile ölçülür, geç gelen izleyici maçın olduğu ana atlar.
4. Maç bitince ilk gören istemci `tryFinish` çağırır. Transaction sayesinde puan **bir kez** yazılır ve oda `done` olur.

### Sim'in bir adımı (1/60 sn, `PHYS.SUBSTEPS` alt adım)
`propel` (topun motoru seyir hızına çeker) → `integrate` → `collideWalls` (sekme, sürtünme, pürüz) → `collideBalls` (momentum ve dönme). Çarpışma hızı `MIN_IMPACT`'in üstündeyse ve aynı ikili yakın zamanda vuruşmadıysa iki top da `sim.hit()` ile birbirine vurur. Hasar `damage.js`'den geçer, sonra karakterin `onHit`'i, vurulanın `onHurt`'ü çalışır. Adım sonunda karakterlerin `onStep`'i ve durumların `tick`'i işler.

### Karakter mekanikleri (v3)
| Karakter | Güçlü anı | Savunmasız anı |
|---|---|---|
| Kalkan | Etrafında dönen ~130°'lik kalkan: oraya gelen darbenin %12'si geçer | Boşluğa gelen darbe 1.5 kat vurur (`block` / `exposed` olayı) |
| Diken | 4 sn'de bir 1.6 sn dikenler çıkar: 2 kat vurur, hasarın %70'ini yansıtır | İçerideyken %20 fazla hasar alır, %80 güçte vurur |
| Elektrik | 6 sn'de dolan şarj: dolu vuruş 1.7 kat vurur, sıçrar ve şok eder | Boş şarjla %30 güçte vurur, kalabalıkta şarjı boşa gider |
| Ateş | Her vuruşta +%15 güçlenir, hedefi yakar | 5. vuruşta aşırı ısınır: 2.5 sn kendini yakar ve yarı güçte vurur |
| Buz | Yük hazırsa dondurur (buz kalıbı + yavaşlama, donan %30 fazla hasar alır) | Yük 3 sn'de dolar, bu sürede %55 güçte vurur |
| Rüzgar | Tam hızdayken %55 kaçar | Yavaşken, donmuşken ya da çarpılmışken kaçamaz, isabet alırsa 1.25 kat yer |
| Zehir | Canı %40'ın altına inince zehri 2 kat güçlenir | Canı az, çarpışma hasarı düşük |
| Vampir | Verdiği hasarın %40'ı kadar iyileşir | 4.5 sn kimseye vuramazsa saniyede 1.2 can kaybeder |

### Karakter dağıtımı (aynı karakter yok)
Oyuncu gizlice bir **ana seçim** (`players[k].char`) ve bir **yedek** (`players[k].alt`) seçer. Maç başlarken `assignChars` çalışır: aynı ana seçimi yapanlar arasında kura çekilir, kaybeden yedeğini alır. Yedeği de doluysa ya da hiç seçim yapmadıysa boş karakterlerden rastgele biri atanır. Sonuç `room.chars`'a, kurayı kaybedenler `room.swapped`'a yazılır; maç ekranı kaybeden oyuncuya bunu bildirir.

### Olaylar (sim → görsel)
`sim.emit({type,...})` ile çıkar. `renderer.consume()` bunları efektlere çevirir ve kaynak ile hedef karakterin `onEvent(fx, e, 'src'|'tgt', sim)` fonksiyonunu çağırır.
`bump` (a, b, nx, ny, impact) · `block` / `exposed` (kalkan) · `discharge` (elektrik) · `overheat` (ateş) · `iceReady` (buz) · `hit` / `chain` / `reflect` / `dot` (src, tgt, amt, crit, anti, kind2) · `dodge` · `heal` (fx1, fy1 = can çalınan topun yeri) · `shieldHit` · `shieldBreak` · `status` (id, isNew) · `statusEnd` · `thaw` · `zap` (x1, y1, x2, y2) · `death` · `end`

## 6. Karakter dosyası şablonu
```js
export default {
  id: 'ornek', name: 'Örnek', color: '#ff00aa',
  hp: 100, dmg: 7, speed: 1.0, mass: 1.0,      // mass: ağır top az savrulur, çok savurur
  icon: { d: 'SVG path (24x24)', stroke: false },
  p: { /* gücün ayarları */ },
  desc: (p) => `Açıklama ${p.x}`,
  plus: 'Güçlü yanı (yazı ya da (p) => yazı)',
  minus: 'Zayıf yanı',
  // ---- SİMÜLASYON (deterministik!) ----  karakterin kendi durumu: me.cs = {}
  init(sim, me) {},                     // maç başında (me.cs'yi kur)
  onStep(sim, me, dt) {},               // her adım
  hitMul(sim, me, tgt) { return 1; },   // benim çarpışma vuruşumun çarpanı
  hurtMul(sim, me, from, ex) { return 1; }, // bana gelen çarpışma vuruşunun çarpanı
  dodgeChance(sim, me) { return 0; },   // (yoksa p.dodge)
  onHit(sim, me, tgt, dealt, hit) {},   // ben birine çarptıktan sonra
  onHurt(sim, me, from, dealt) {},      // biri bana çarptıktan sonra
  // ---- GÖRSEL ----
  drawUnder(g, b, v) {}, drawOver(g, b, v) {},   // v: { t, simT, sim, fx, R, flash, sprite(key,x,y,size,opts) }
  onEvent(fx, e, role, sim) {},
};
```
Sim API'si: `sim.deal(src, tgt, miktar, tür)`, `sim.applyStatus(id, tgt, src, opts)`, `sim.nearest(top, hariç[], menzil)`, `sim.emit(e)`, `sim.rng()`, `sim.t`
Kaçınma şansı için `p.dodge` alanı yeterli (`damage.js` okur). Başlangıç kalkanı için `p.shield` alanı yeterli.

## 7. Durum dosyası şablonu (`js/status/x.js`)
```js
export default {
  id: 'x', label: 'YAZI', color: '#hex',
  apply(sim, tgt, src, opts) { tgt.st.x = {...}; return yeniMi; },
  tick(sim, b, s, dt) { /* hasar */ return devamMi; },
  speedMul: (b, s) => 0.5,  noPropel: (b, s) => true,  dmgTakenMul: (b, s) => 1.3,
  tint(g, b, s, v) {}, drawOver(g, b, s, v) {}, onApply(fx, e, sim) {},
};
```
Yeni bir durumu `js/status/index.js`'e eklemeyi unutma.

## 8. CraftPix asset'leri
**Durum:** 17 efekt ve arena zemini bağlı, toplam yaklaşık 3 MB. Her animasyon kırpılıp küçültüldü ve tek bir sprite sheet'e (`assets/fx/<anahtar>.png`) toplandı. Kaynak paketler Furkan'ın Mac'inde `Desktop/Ball War` klasöründe.

| Anahtar | Kaynak (paket / klasör) | Nerede görünür |
|---|---|---|
| elektrik.hit | Wind & Lightning / Lightning Strike | dolu şarjla vuruş |
| elektrik.charged | Magic Shield / Lightning Shield | şarj doluyken topun arkasında |
| kalkan.block | Explosion Vector / 10 | kalkana gelen darbe |
| ates.hit | Explosion Vector / 9 | ateş vuruşu |
| ates.aura | Cartoon Fire Flame / 10 | ateş topunun üstünde (ısındıkça büyür) |
| ates.overheat / ates.overheatAura | Fire & Earth / Fire Explosion, Magic Shield / Fire Shield | aşırı ısınma |
| yanma.flame | Cartoon Fire Flame / 6 | yanan topun üstünde |
| buz.hit | Spell Effects Top Down / Waterball (sıçrama kareleri) | buz vuruşu |
| donma.hit / donma.block | Explosion Vector / 5, Magic Shield / Water Shield | donma anı / buz kalıbı |
| ruzgar.dodge | Explosion Vector / 4 | kaçma |
| zehir.hit / zehir.aura | Explosion Vector / 7, Cartoon Fire Flame / 7 (yeşil alev) | zehir vuruşu / zehirli top |
| vampir.heal | Magic Buff / Life Recovery (kırmızıya boyandı) | can çekme |
| diken.spike | Fire & Earth / Earth Spike | diken yansıtması |
| death.explosion | Explosion Vector / 3 | elenme |
| arena.floor | Battle Location / Ground_Tile_01_B | zemin (turkuaz karartmayla) |

**Yeni efekt eklemek ya da birini değiştirmek:**
1. `tools/asset-paketle.py` dosyasındaki SPEC'e satır ekle ya da var olanı değiştir (klasör, kare aralığı, boyut, fps).
2. Şunu çalıştır: `python3 tools/asset-paketle.py "<Ball War klasörü>" assets`. `assets/fx/*.png` ve `assets/meta.json` güncellenir.
3. `js/assets/manifest.js` dosyasına o anahtarın satırını yaz (`sheet`, `cols`, `rows`, `count`, `fps`, `loop`, `anchor`; değerler meta.json'da).
4. `anchor`, efektin hangi noktasının hedefe denk geleceğini söyler: [0.5, 0.5] orta, [0.5, 0.88] alt kısım (örneğin yıldırımın yere çarptığı yer).
- Kod, manifest'te bir anahtarı görünce kendi çizdiği yedek efekt yerine sprite'ı oynatır. Dosya bulunamazsa konsola `[asset] yüklenemedi` yazar ve yedek efektle devam eder.
- Top gövdesi için `ball.<karakter>` anahtarı destekleniyor ama şu an boş. Paketlerdeki kalkan küreleri 8 karakterin sadece 4'üne uyduğu için toplar kodla çiziliyor.

## 9. Denge (son ölçüm, v3)
`node tools/eslesme-tablosu.mjs 120` ve `node tools/denge-testi.mjs 120`:
- Anti eşleşmeleri %61-74. Anti gücü `anti.js` → `ANTI_POWER` ile eşleşme bazında ayarlanıyor; mekaniği zaten avantaj veren eşleşmelerde (Ateş>Buz, Zehir>Vampir, Kalkan>Ateş, Rüzgar>Zehir) daha hafif tutuldu.
- Diğer 1v1 eşleşmeleri çoğunlukla %36-63. Karakter ortalamaları %45-54 arasında.
- 6 kişilikte (adil oran %17): Zehir yaklaşık %11 ile en zayıf, Kalkan yaklaşık %21 ile en güçlü, diğerleri %14-20.
- Ortalama süre: 1v1 34 sn, 6 kişi 50 sn.

## 10. Sürüm notları
- **v1:** İlk oyun: odalar, gizli seçim, sıralama, demo botlar, Firebase arka ucu.
- **v2:** Gerçekçi fizik eklendi: kütle, momentum, esneklik, sürtünme, dönme ve duvar pürüzü. Hasar artık çarpışma hızına bağlı. Durum etkileri eklendi: yanma, donma (buz kalıbı + yavaşlama), zehir, şok. Toplar çarpışınca eziliyor ve yuvarlandıkça dönüyor. Sprite altyapısı (manifest) kuruldu. Dosyalar modüllere bölündü ve bu rehber yazıldı.
- **v3:** Her karaktere zamanlama ve yön mekaniği eklendi (tablo: 5. bölüm). Anti 2.5 kattan 1.15/0.9'a düşürüldü, eşleşme bazında ayarlanabiliyor. Ana seçim + yedek ve kura sistemiyle aynı maçta aynı karakter yasaklandı. Top gövdesi için sprite desteği (`ball.<karakter>`) eklendi. `tools/eslesme-tablosu.mjs` aracı eklendi.
- **v4:** CraftPix efektleri bağlandı (17 sprite sheet + zemin, ~3 MB). Sprite'lara `anchor` desteği ve zemin döşeme ölçeği (`tile`) eklendi. `tools/asset-paketle.py` aracı eklendi.
- **v5 (yayın):** Firebase Auth (isim+PIN → e-posta/şifre) ve güvenlik kuralları eklendi (puan değişimi en fazla ±5, maç sayısı +1). Maç geçmişi ve Profil sekmesi geldi. Oda yönetimi eklendi: iptal, oyuncu atma, kuruculuk devri, davet linki (`#oda-<id>`). Eski odalar otomatik siliniyor. WebAudio sesler + sessiz düğmesi, PWA ikonları, zayıf cihazlar için hafif mod, motor kodu testi geldi. Zehir artık bulaşıcı (6 kişilik denge: %14-20).
- **v5.1:** Senkron hatası düzeltildi. Firebase transaction'ları artık `applyLocally: false` ile çalışıyor, yani telefon sunucu onaylamadan kendi maç denemesini başlatmıyor. Maç ekranı odayı dinlemeye devam ediyor ve tohum değişirse sunucudakine göre baştan kuruyor. İki telefonda test edildi: aynı maç oynuyor, motor kodu aynı. **Kural: oda başlatan/bitiren transaction'larda applyLocally'yi asla açma.**
- **v5.2 (akıcılık):** Gölge (shadowBlur) ve her karede yeniden hesaplanan gradyanlar kaldırıldı, yerine önbellekli sprite'lar geldi (`render/cache.js`). Arena zemini bir kez çiziliyor. Sprite'lar yüklenirken önceden çözülüyor (createImageBitmap), böylece efekt ilk göründüğünde takılma olmuyor. Parçacık ve yazı sayısına sınır kondu. Hafif modda çözünürlük düşüyor ve bu karar cihazda hatırlanıyor. Saat sadece değişince DOM'a yazılıyor.
