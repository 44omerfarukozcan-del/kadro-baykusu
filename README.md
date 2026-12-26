# Kadro Baykuşu — Akıllı KPSS & Kamu İlan Takip Mobil Uygulaması

**Kadro Baykuşu**, Türkiye'deki KPSS (Lisans P3, Önlisans P93, Ortaöğretim P94, KPSS A Grubu P48, EKPSS) ve İŞKUR kamu alımlarını profilinize göre milimetrik eşleştiren, yapay zeka (**Baykuş AI**) destekli, başvuru sonrası **yedek liste ve kurum duyuru avcılığı** sunan çapraz platform (iOS, Android, Web) mobil uygulamasıdır.

## Proje Yapısı

- `mobile/` — **React Native (Expo SDK 58 + TypeScript)** mobil uygulaması (iOS, Android, Web)
- `backend/` — **Node.js 24 + Express + TypeScript** API sunucusu, milimetrik eşleştirme motoru ve **Baykuş AI (Google Gemini API + Madde-Kanıtlı Yerel Motor)** servisi

## Öne Çıkan Özellikler

1. **Milimetrik Profil Eşleştirme & 3 Renkli Şart Matrisi (🟢/🟡/🔴):** Gün bazlı yaş hesabı (1 Ocak vs son başvuru günü), ÖSYM nitelik kodu eşleştirmesi (`4001/3001/2001/6225/...`) ve **Transkript Bilgisayar Dersi 6225 Eşdeğerlik Asistanı**.
2. **Doğrudan Resmi "Başvur" Akışı:** İlan detayında sabit alt bar üzerinden doğrulanmış `.gov.tr` portalına (`Kariyer Kapısı`, `ÖSYM AİS`, `İŞKUR e-Şube`) tek tık güvenli yönlendirme + başvuru sonrası otomatik süreç takibine alma.
3. **Baykuş AI (Yapay Zeka Merkezi):**
   - **Taslak Tercih Listesi Danışmanı (ÖSYM Merkezi & Karma):** Puan, bölüm kodu, 4/B durumu ve şehir önceliğinize göre `Hayal/Sürpriz → Dengeli Hedef → Emniyet Kemeri` sırasıyla gerekçeli ("1. sıraya DHMİ yazalım çünkü...") taslak tercih listesi oluşturur, doğal dil komutlarıyla ("Samsun'u öne al", "Sürprizleri azalt") günceller ve mevcut listenizdeki **ölü tercih / ters sıralama** hatalarını denetler!
   - **Bu İlana Sor:** İlan maddelerine ve profilinize dayalı kaynak kanıtlı soru-cevap.
   - **AI Kariyer & Atama Strateji Koçu:** Profilinize göre en mantıklı kadro sıralaması ve eksik sertifika kaldıraç raporu.
   - **AI Mülakat Simülatörü:** Kuruma özel komisyon soruları, 0–100 kriter puanlaması ve örnek model cevap.
   - **AI İlan Metni / PDF Çözümleyici:** Herhangi bir belediye/üniversite ilan metnini yapıştırıp şartları otomatik çıkarma ve profille eşleştirme.
4. **Başvurularım & Yedek Liste Avcısı:** 5 aşamalı süreç çizelgesi (`Başvuruldu → Evrak → Mülakat → Sonuç/Yedek → Atama`) ve kurum duyuruları/yedek çağrı alarmları.
5. **4/B 1 Yıl Ceza Kalkanı & Merkezi Atama Kalkanı:** Yanlış istifa veya tekrar tercih kaynaklı hak kayıplarını önleyen otomatik mevzuat uyarıları.
6. **Atanma Şansı & Anonim Puan Havuzu:** Normal KPSS ile EKPSS'yi kesinlikle ayırarak geçmiş dönem kapanış puanları, mülakat katı hesabı ve canlı anonim aday sıralaması.
7. **4 Seviyeli Sıfır-Spam Bildirim Merkezi:** Tam Eşleşme, Yedek/Süreç, Son 48 Saat Yoğunluk Uyarısı ve Akşam Sessiz Özeti.
8. **KPSS Araçları:** KPSS Puan/Net Hesaplayıcı (tek tıkla profile uygula), ÖSYM 30'lu Merkezi Tercih Simülatörü, Nitelik Kodu Sözlüğü, 2026 Kamu Maaş & Tediye Karşılaştırıcı, Geri Sayım Takvimi ve Yan Yana İlan Karşılaştırma.

---

## Çalıştırma Adımları

### 1. Backend API Sunucusunu Başlatma (Opsiyonel — Mobil uygulama çevrimdışı da tam çalışır)
```powershell
cd backend
npm install
# (Opsiyonel) Google Gemini API anahtarı eklemek için .env.example dosyasını .env olarak kopyalayıp GEMINI_API_KEY girin
npm start
```
Birim testlerini ve tip kontrolünü çalıştırmak için:
```powershell
cd backend
npm run typecheck
npm test
```

### 2. Mobil Uygulamayı Başlatma (Android, iOS & Web)
```powershell
cd mobile
npm install
# Tarayıcı önizlemesi (Web):
npm run web
# Telefonunuzda Expo Go ile QR kod okutarak açmak için:
npx expo start
```
