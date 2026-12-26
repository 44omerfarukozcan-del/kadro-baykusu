import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const root = process.cwd();
const mobileDir = path.join(root, 'mobile');
const publicDir = path.join(root, 'backend', 'public');
const outDir = path.join(root, 'backend', 'web-dist');

console.log('[Kadro Baykuşu Web] Expo üretim web paketi derleniyor...');
fs.rmSync(outDir, { recursive: true, force: true });
execSync(`npx expo export --platform web --output-dir "${outDir}"`, {
  cwd: mobileDir,
  stdio: 'inherit',
});

// 1) Ionicons font dosyasını .gitignore'dan etkilenmeyen /fonts/ klasörüne taşı
//    ve JS paketindeki /assets/node_modules/.../Fonts/ yollarını /fonts/ olarak güncelle
const oldFontsDir = path.join(
  outDir,
  'assets',
  'node_modules',
  '@expo',
  'vector-icons',
  'build',
  'vendor',
  'react-native-vector-icons',
  'Fonts'
);
const newFontsDir = path.join(outDir, 'fonts');
let ioniconsFileName = '';

if (fs.existsSync(oldFontsDir)) {
  fs.mkdirSync(newFontsDir, { recursive: true });
  const fontFiles = fs.readdirSync(oldFontsDir);
  for (const file of fontFiles) {
    // Uygulamada yalnızca Ionicons kullanılıyor; gereksiz 4 MB'lık diğer fontları bırakma
    if (/^Ionicons\..*\.ttf$/i.test(file)) {
      fs.copyFileSync(path.join(oldFontsDir, file), path.join(newFontsDir, file));
      ioniconsFileName = file;
    }
  }
  // assets/node_modules dizinini temizle (Git .gitignore çakışmasını sıfırla)
  fs.rmSync(path.join(outDir, 'assets', 'node_modules'), { recursive: true, force: true });

  const jsDir = path.join(outDir, '_expo', 'static', 'js', 'web');
  const indexHtmlPath = path.join(outDir, 'index.html');
  if (fs.existsSync(jsDir)) {
    const oldPrefix =
      '/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/';
    for (const file of fs.readdirSync(jsDir)) {
      if (!file.endsWith('.js')) continue;
      const full = path.join(jsDir, file);
      let js = fs.readFileSync(full, 'utf8');
      if (js.includes(oldPrefix)) {
        js = js.split(oldPrefix).join('/fonts/');
        // İçerik değiştiği için tarayıcı eski immutable önbellekte kalmasın diye dosya adını yeniden hash'le
        const newHash = crypto.createHash('sha256').update(js).digest('hex').slice(0, 12);
        const hashedName = `index-${newHash}.js`;
        const hashedPath = path.join(jsDir, hashedName);
        fs.writeFileSync(hashedPath, js, 'utf8');
        if (hashedName !== file) {
          fs.unlinkSync(full);
          if (fs.existsSync(indexHtmlPath)) {
            const idxHtml = fs.readFileSync(indexHtmlPath, 'utf8');
            fs.writeFileSync(
              indexHtmlPath,
              idxHtml.split(`/${file}`).join(`/${hashedName}`),
              'utf8'
            );
          }
        }
      }
    }
  }
  console.log(`[Kadro Baykuşu Web] Ionicons fontu /fonts/${ioniconsFileName} yoluna taşındı!`);
}

// 2) iOS Ana Ekran (apple-touch-icon) & PWA ikonlarını + manifest.json dosyasını ekle
const pwaAssets = ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'favicon-64.png'];
for (const asset of pwaAssets) {
  const src = path.join(publicDir, asset);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outDir, asset));
  }
}

const manifest = {
  name: 'Kadro Baykuşu',
  short_name: 'Kadro Baykuşu',
  description:
    '81 ilde KPSS, valilik, adliye ve belediye ilanları, tercih listesi, katiplik klavye testi ve mülakat hazırlık.',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0B2545',
  theme_color: '#0B2545',
  lang: 'tr',
  icons: [
    { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

// 3) Google SEO, OpenGraph, iOS PWA & Safari Font/Safe-Area etiketlerini index.html'e ekle
const indexPath = path.join(outDir, 'index.html');
if (fs.existsSync(indexPath)) {
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html.replace(/<html[^>]*>/i, '<html lang="tr">');
  html = html.replace(
    /<meta\s+name="viewport"[^>]*>/i,
    '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />'
  );

  const fontPreloadAndCss = ioniconsFileName
    ? `
  <link rel="preload" href="/fonts/${ioniconsFileName}" as="font" type="font/ttf" crossorigin />
  <style id="kb-web-polish">
    @font-face {
      font-family: 'ionicons';
      src: url('/fonts/${ioniconsFileName}') format('truetype');
      font-weight: normal;
      font-style: normal;
      font-display: block;
    }
    @font-face {
      font-family: 'Ionicons';
      src: url('/fonts/${ioniconsFileName}') format('truetype');
      font-weight: normal;
      font-style: normal;
      font-display: block;
    }
    html, body {
      height: 100%;
      height: 100dvh;
      background-color: #F4F7FA;
      overscroll-behavior-y: none;
      -webkit-tap-highlight-color: transparent;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    input:focus, textarea:focus {
      outline: none;
    }
    #root {
      height: 100%;
      height: 100dvh;
      padding-top: env(safe-area-inset-top, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      box-sizing: border-box;
    }
  </style>`
    : '';

  const seoHead = `
  <title>Kadro Baykuşu — KPSS İlanları, Tercih Listesi, Katiplik Klavye ve Mülakat Testleri</title>
  <meta name="description" content="81 ildeki KPSS, valilik, kaymakamlık, adliye ve belediye alımlarını tek yerden takip et. Puanına uygun ilanları gör, taslak tercih listesi hazırla, zabıt katibi klavye testi ve kamu mülakatı denemeleri çöz." />
  <meta name="keywords" content="KPSS ilanları, memur alımı, zabıt katibi klavye testi, kamu mülakat soruları, valilik ilanları, belediye personel alımı, ÖSYM tercih listesi, Kadro Baykuşu" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://kadrobaykusu.com/" />
  <meta name="theme-color" content="#0B2545" />
  <meta name="application-name" content="Kadro Baykuşu" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="Kadro Baykuşu" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="apple-touch-icon-precomposed" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
  <link rel="manifest" href="/manifest.json" />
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
  <meta name="twitter:image" content="/owl-icon.png" />${fontPreloadAndCss}
  <script src="https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js" async></script>
  <script src="https://accounts.google.com/gsi/client" async defer></script>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Kadro Baykuşu",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "Web, Android, iOS",
    "inLanguage": "tr-TR",
    "description": "81 ilde KPSS, Valilik, Adliye, Belediye kamu alımları, tercih danışmanı, Zabıt Katibi klavye testi ve kamu mülakatı hazırlık platformu.",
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
  console.log('[Kadro Baykuşu Web] SEO, iOS Ana Ekran ikonu, PWA manifest ve Ionicons fontu eklendi!');
}
