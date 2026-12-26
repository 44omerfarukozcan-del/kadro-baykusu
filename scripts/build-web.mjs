import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const mobileDir = path.join(root, 'mobile');
const outDir = path.join(root, 'backend', 'web-dist');

console.log('[Kadro Baykuşu Web] Expo üretim web paketi derleniyor...');
fs.rmSync(outDir, { recursive: true, force: true });
execSync(`npx expo export --platform web --output-dir "${outDir}"`, {
  cwd: mobileDir,
  stdio: 'inherit',
});

// Google SEO, OpenGraph, Twitter Card ve Schema.org JSON-LD enjeksiyonu
const indexPath = path.join(outDir, 'index.html');
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace(/<html[^>]*>/i, '<html lang="tr">');
  const seoHead = `
  <title>Kadro Baykuşu — KPSS İlanları, Tercih Listesi, Katiplik Klavye ve Mülakat Testleri</title>
  <meta name="description" content="81 ildeki KPSS, valilik, kaymakamlık, adliye ve belediye alımlarını tek yerden takip et. Puanına uygun ilanları gör, taslak tercih listesi hazırla, zabıt katibi klavye testi ve kamu mülakatı denemeleri çöz." />
  <meta name="keywords" content="KPSS ilanları, memur alımı, zabıt katibi klavye testi, kamu mülakat soruları, valilik ilanları, belediye personel alımı, ÖSYM tercih listesi, Kadro Baykuşu" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://kadrobaykusu.com/" />
  <meta name="theme-color" content="#0B2545" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://kadrobaykusu.com/" />
  <meta property="og:locale" content="tr_TR" />
  <meta property="og:site_name" content="Kadro Baykuşu" />
  <meta property="og:title" content="Kadro Baykuşu — KPSS İlanları, Klavye Testi ve Mülakat Hazırlık" />
  <meta property="og:description" content="81 ildeki valilik, adliye ve belediye alımları, taslak tercih listesi, zabıt katibi klavye hız testi ve kamu mülakatı denemeleri." />
  <meta property="og:image" content="https://kadrobaykusu.com/owl-icon.png" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="Kadro Baykuşu — KPSS İlanları, Klavye Testi ve Mülakat Hazırlık" />
  <meta name="twitter:description" content="81 il kamu ilanları, puanına göre eşleştirme, zabıt katibi klavye testi ve mülakat soruları." />
  <meta name="twitter:image" content="/owl-icon.png" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Kadro Baykuşu",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "Web, Android, iOS",
    "inLanguage": "tr-TR",
    "description": "81 ilde KPSS, Valilik, Adliye, Belediye kamu alımları, yapay zeka tercih danışmanı, Zabıt Katibi klavye testi ve kamu mülakatı hazırlık platformu.",
    "offers": {
      "@type": "AggregateOffer",
      "priceCurrency": "TRY",
      "lowPrice": "0",
      "highPrice": "749.99"
    }
  }
  </script>`;
  html = html.replace(/<title>.*?<\/title>/is, '');
  html = html.replace('</head>', `${seoHead}\n</head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('[Kadro Baykuşu Web] Google SEO & OpenGraph etiketleri index.html içine eklendi!');
}
