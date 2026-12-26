# Kadro Baykuşu — Google Play & App Store Yayın Rehberi

## 1. Android APK / AAB ve iOS IPA Derleme (Expo EAS Build)

`mobile/eas.json` ve özel 1024×1024 uygulama ikonları (`mobile/assets/icon.png`, `android-icon-foreground.png`, `splash-icon.png`, `favicon.png`) hazır durumdadır.

```powershell
# EAS CLI kurulumu (tek seferlik)
npm install -g eas-cli
eas login

cd mobile
# 1) Android telefona doğrudan kurulabilen test .APK dosyası üretmek için:
eas build -p android --profile preview

# 2) Google Play Store mağaza paketi (.AAB) üretmek için:
eas build -p android --profile production

# 3) Apple App Store paketi (.IPA) üretmek için:
eas build -p ios --profile production
```

---

## 2. Backend Bulut Yayını (Render / Railway / Docker)

1. Kök dizindeki `render.yaml` (Render Blueprint) veya `backend/Dockerfile` ile backend sunucusunu 2 dakikada HTTPS olarak yayınlayın.
2. Kalıcı veritabanı olarak yerel SQLite (`backend/data/kadrobaykusu.db`) hazır çalışır; çok sunuculu ölçekleme için `backend/schema.postgres.sql` dosyasını **Supabase / PostgreSQL** üzerinde çalıştırın.
3. Sunucu ortam değişkenleri (`backend/.env` — Git'e gönderilmez):
   - `PORT=4000`
   - `GEMINI_API_KEY=<Gemini API Anahtarınız>`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `AI_DAILY_LIMIT=80`
   - `ADMIN_SECRET=<Güçlü Admin Paneli Şifreniz>`
   - `SMTP_HOST=smtp.gmail.com` / `SMTP_PORT=465`
   - `SMTP_USER=kadrobaykusu@gmail.com`
   - `SMTP_PASS=<Gmail 16 Haneli Uygulama Şifreniz>` (6 haneli doğrulama kodları için)
4. Canlı HTTPS sunucu adresinizi aldıktan sonra `mobile/eas.json` içindeki `EXPO_PUBLIC_API_URL` değerini (`mobile/src/config.ts` otomatik okur) canlı adresinizle güncelleyin.
5. **Canlı Yönetim, İletişim ve Hukuki Bilgiler (Mağaza Formları İçin):**
   - **Resmi Web Sitesi:** `https://kadrobaykusu.com`
   - **Destek E-postası:** `kadrobaykusu@gmail.com`
   - **Resmi Instagram:** `@kadrobaykusu`
   - **Paket Kimliği (iOS & Android):** `com.kadrobaykusu.app`
   - **Admin İlan Onay Paneli:** `https://kadrobaykusu.com/admin` (`ADMIN_SECRET` ile korumalı)
   - **Gizlilik Politikası & KVKK (Mağazaya verilecek URL):** `https://kadrobaykusu.com/privacy`
   - **Google Sitemap:** `https://kadrobaykusu.com/sitemap.xml`

---

## 3. Google Play & App Store Hazır Mağaza Metinleri

### App Store (iOS)
- **Uygulama Adı:** `Kadro Baykuşu`
- **Alt Başlık (Subtitle — 28/30 krk):** `KPSS İlan, AI & Klavye Testi`
- **Anahtar Kelimeler (99/100 krk):** `kpss,kamu ilan,memur alımı,zabıt katibi,klavye testi,adliye,belediye,valilik,tercih robotu,işkur,ai`

### Google Play Store (Android)
- **Uygulama Adı:** `Kadro Baykuşu` *(veya arama destekli: `Kadro Baykuşu: KPSS & Kamu`)*
- **Kısa Açıklama (79/80 krk):** `KPSS, Adliye, Valilik ilanları, AI tercih listesi ve Zabıt Katibi klavye testi.`

### Tam Açıklama (Google Play Government Apps Politikasına %100 Uyumlu)
> **Kadro Baykuşu** ile 81 ildeki KPSS (Lisans P3, Önlisans P93, Lise P94, A Grubu, EKPSS), valilik, kaymakamlık, adliye, belediye ve İŞKUR alımlarını — 1 kontenjanlı ilanlar dahil — tek yerden takip et.
>
> **Uygulamada Neler Var?**
> - **Sana Uyan İlanları Hemen Gör:** Puanını, bölüm kodunu, doğum tarihini ve şehir tercihini gir; hangi ilana başvurabileceğini, hangisinde 1 şartının eksik kaldığını tek bakışta gör.
> - **Taslak Tercih Listesi ve Mülakat Provası:** ÖSYM merkezi atamalarda puanına göre taslak tercih sırası çıkar, sözlü mülakatlar için pratik yap.
> - **Zabıt Katibi Klavye Testi:** 3 dakikalık 90 kelime barajlı F/Q klavye hız testi, imlasız/imlalı çalışma ve anlık hata takibi.
> - **Kamu Mülakatı Denemeleri:** Her açılışta değişen Doğru/Yanlış ve 4 şıklı sorular, süreli deneme sınavları ve yanlış yaptığın soruların çözümleriyle biriktiği hata defteri.
> - **4/B Uyarıları ve Başvuru Takibi:** 4/B 1 yıl bekleme kuralını hatırlatır, başvurduğun kurumların sonuç ve yedek duyurularını takip etmene yardımcı olur.
>
> **ÖNEMLİ BİLGİLENDİRME (DEVLET KURUMU DEĞİLDİR):**
> Kadro Baykuşu hiçbir devlet kurumunun, T.C. Cumhurbaşkanlığının, ÖSYM’nin veya İŞKUR’un resmi uygulaması değildir ve hiçbir kamu kurumunu temsil etmez. İlan bilgileri kamuya açık resmi kaynaklardan (`kamuilan.sbb.gov.tr`, `kariyerkapisi.cbiko.gov.tr`, `ais.osym.gov.tr`, `ilan.gov.tr`, `resmigazete.gov.tr`, `esube.iskur.gov.tr`, `vakifilan.aile.gov.tr`, `pgm.adalet.gov.tr`) derlenir. Başvurular doğrudan ilgili kurumun resmi `.gov.tr` / `.bel.tr` adresinden yapılır; uygulama içinden T.C. kimlik numarası veya başvuru ücreti istenmez.
