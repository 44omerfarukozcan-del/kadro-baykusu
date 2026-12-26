export type CertificateCategory =
  | 'all'
  | 'bilgisayar'
  | 'guvenlik'
  | 'ulasim'
  | 'destek_myk'
  | 'uzmanlik'
  | 'bilisim';

export interface CertificateCatalogItem {
  id: string;
  category: Exclude<CertificateCategory, 'all'>;
  title: string;
  shortTitle: string;
  codeHint: string;
  description: string;
}

export const CERTIFICATE_CATEGORIES: Array<{ key: CertificateCategory; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'bilgisayar', label: '💻 Bilgisayar & Büro' },
  { key: 'guvenlik', label: '🛡️ Güvenlik' },
  { key: 'ulasim', label: '🚛 SRC & Ulaşım' },
  { key: 'destek_myk', label: '🛠️ Destek & MYK' },
  { key: 'uzmanlik', label: '⚖️ Uzmanlık' },
  { key: 'bilisim', label: '🔐 Bilişim' },
];

export const CERTIFICATES_CATALOG: CertificateCatalogItem[] = [
  // 💻 Bilgisayar & Büro
  {
    id: 'cert_6225',
    category: 'bilgisayar',
    title: 'MEB Onaylı 6225 Bilgisayar İşletmenliği Sertifikası',
    shortTitle: '6225 Bilgisayar',
    codeHint: 'ÖSYM 6225',
    description: 'VHKİ, Büro Personeli ve Adliye kadrolarında tam onay verir.',
  },
  {
    id: 'cert_6225_transkript',
    category: 'bilgisayar',
    title: 'Transkriptte Bilgisayar Dersi (6225 Eşdeğeri)',
    shortTitle: 'Transkript (6225)',
    codeHint: '6225 Eşdeğer',
    description: 'Lise/Üniversite transkriptindeki bilgisayar dersiyle 6225 şartını sağlar.',
  },
  {
    id: 'cert_klavye_f',
    category: 'bilgisayar',
    title: 'F Klavye / Hızlı Yazı Sertifikası',
    shortTitle: 'F Klavye',
    codeHint: 'Adliye / Büro',
    description: 'Zabıt Katipliği, Daktilograf ve icra katipliği alımlarında avantaj sağlar.',
  },
  {
    id: 'cert_bilgisayarli_muhasebe',
    category: 'bilgisayar',
    title: 'Bilgisayarlı Muhasebe / Ön Muhasebe Sertifikası',
    shortTitle: 'Bilgisayarlı Muhasebe',
    codeHint: 'MEB / Halk Eğitim',
    description: 'Belediye, üniversite ve KİT mali hizmet/büro ilanlarında istenir.',
  },
  {
    id: 'cert_ebys',
    category: 'bilgisayar',
    title: 'EBYS / Resmî Yazışma ve Arşiv Sertifikası',
    shortTitle: 'EBYS / Yazışma',
    codeHint: 'Kamu Ofis',
    description: 'Bakanlık, üniversite ve valilik büro/evrak kadrolarında öne çıkar.',
  },

  // 🛡️ Güvenlik & Savunma
  {
    id: 'cert_ogg_silahli',
    category: 'guvenlik',
    title: 'Özel Güvenlik Kimlik Kartı (Silahlı — 5188)',
    shortTitle: 'Özel Güvenlik (Silahlı)',
    codeHint: '5188 Silahlı',
    description: 'KYK, üniversite, hastane ve bakanlık Koruma ve Güvenlik ilanları için (Silahsız şartını da sağlar).',
  },
  {
    id: 'cert_ogg_silahsiz',
    category: 'guvenlik',
    title: 'Özel Güvenlik Kimlik Kartı (Silahsız — 5188)',
    shortTitle: 'Özel Güvenlik (Silahsız)',
    codeHint: '5188 Silahsız',
    description: 'Silahsız Koruma ve Güvenlik Görevlisi 4/B ve İŞKUR kadrolarında geçerlidir.',
  },
  {
    id: 'cert_cankurtaran',
    category: 'guvenlik',
    title: 'TSSF Cankurtaran Belgesi (Bronz / Gümüş)',
    shortTitle: 'Cankurtaran',
    codeHint: 'TSSF / GSB',
    description: 'Gençlik ve Spor Bakanlığı ile belediye yüzme havuzu ve plaj kadrolarında aranır.',
  },

  // 🚛 SRC, Ulaşım & Operatörlük
  {
    id: 'cert_src1_2',
    category: 'ulasim',
    title: 'SRC 1 / SRC 2 (Yolcu Taşımacılığı Belgesi)',
    shortTitle: 'SRC 1 / SRC 2',
    codeHint: 'Şoför / Yolcu',
    description: 'Kamu kurumları servis, minibüs ve otobüs şoförü kadrolarında istenir.',
  },
  {
    id: 'cert_src3_4',
    category: 'ulasim',
    title: 'SRC 3 / SRC 4 (Yük & Eşya Taşımacılığı Belgesi)',
    shortTitle: 'SRC 3 / SRC 4',
    codeHint: 'Şoför / Yük',
    description: 'Kamyonet, kamyon ve lojistik destek şoförü alımlarında şart koşulur.',
  },
  {
    id: 'cert_src5_adr',
    category: 'ulasim',
    title: 'SRC 5 (ADR Tehlikeli Madde Taşımacılığı)',
    shortTitle: 'SRC 5 (ADR)',
    codeHint: 'ADR',
    description: 'Enerji, KİT ve belediye akaryakıt/tehlikeli madde taşıma kadroları için.',
  },
  {
    id: 'cert_psikoteknik',
    category: 'ulasim',
    title: 'Psikoteknik Değerlendirme Belgesi',
    shortTitle: 'Psikoteknik',
    codeHint: 'Şoför Zorunlu',
    description: 'SRC belgeleriyle birlikte hemen tüm kamu şoförü ilanlarında zorunludur.',
  },
  {
    id: 'cert_operator_g',
    category: 'ulasim',
    title: 'İş Makinesi Operatörlük Belgesi (Forklift / Kepçe / Vinç)',
    shortTitle: 'İş Makinesi Operatörü',
    codeHint: 'G Sınıfı / MEB',
    description: 'DSİ, Karayolları, belediye ve İŞKUR operatör alımlarında zorunlu belgedir.',
  },
  {
    id: 'cert_gemi_adami',
    category: 'ulasim',
    title: 'Gemi Adamı Cüzdanı / STCW Sertifikası',
    shortTitle: 'Gemi Adamı / STCW',
    codeHint: 'Denizcilik',
    description: 'Kıyı Emniyeti, Tarım ve Orman Bakanlığı ile liman denizcilik ilanlarında istenir.',
  },

  // 🛠️ Destek Personeli, MYK & Ustalık
  {
    id: 'cert_hijyen',
    category: 'destek_myk',
    title: 'MEB Onaylı Hijyen Belgesi',
    shortTitle: 'Hijyen Belgesi',
    codeHint: 'Destek / KYK',
    description: 'Temizlik, yemekhane, hastane ve KYK Destek Personeli ilanlarında sıkça istenir.',
  },
  {
    id: 'cert_kalorifer',
    category: 'destek_myk',
    title: 'Kalorifer Ateşçiliği (Doğalgaz / Katı-Sıvı Yakıt)',
    shortTitle: 'Kalorifer Ateşçiliği',
    codeHint: 'MEB / İklimlendirme',
    description: 'Üniversite, hastane, okul ve belediye Destek Personeli kadrolarında çok aranan belgedir.',
  },
  {
    id: 'cert_ascilik',
    category: 'destek_myk',
    title: 'Aşçılık Kalfalık / Ustalık veya MYK Belgesi',
    shortTitle: 'Aşçılık Belgesi',
    codeHint: 'Ustalık / MYK',
    description: 'KYK, hastane, bakanlık ve belediye aşçı / aşçı yardımcısı ilanları için.',
  },
  {
    id: 'cert_myk_ustalik',
    category: 'destek_myk',
    title: 'MEB Ustalık / Kalfalık veya MYK Mesleki Yeterlilik',
    shortTitle: 'Ustalık / MYK',
    codeHint: 'Teknik / İŞKUR',
    description: 'Elektrik, sıhhi tesisat, kaynak, iklimlendirme, marangoz ve bakım-onarım kadroları için.',
  },
  {
    id: 'cert_isg',
    category: 'destek_myk',
    title: 'İş Sağlığı ve Güvenliği (İSG) Uzmanlığı (A / B / C)',
    shortTitle: 'İSG Uzmanlığı',
    codeHint: '6331 İSG',
    description: 'Bakanlık, belediye, üniversite ve KİT İSG uzmanı kadrolarında zorunludur.',
  },
  {
    id: 'cert_ilk_yardim',
    category: 'destek_myk',
    title: 'Sağlık Bakanlığı Onaylı İlk Yardım Sertifikası',
    shortTitle: 'İlk Yardım',
    codeHint: 'Sağlık Bak.',
    description: 'GSB, belediye, güvenlik ve saha destek kadrolarında artı şart olarak aranır.',
  },

  // ⚖️ Sağlık, Eğitim & Özel Uzmanlık
  {
    id: 'cert_hasta_yasli',
    category: 'uzmanlik',
    title: 'Hasta ve Yaşlı Bakım / Refakat Sertifikası',
    shortTitle: 'Hasta & Yaşlı Bakım',
    codeHint: 'Aile Bak. / Sağlık',
    description: 'Aile ve Sosyal Hizmetler Bakanlığı, huzurevi ve hastane bakım personeli ilanlarında istenir.',
  },
  {
    id: 'cert_cocuk_bakim',
    category: 'uzmanlik',
    title: 'Çocuk Bakımı / Okul Öncesi Yardımcı Sertifikası',
    shortTitle: 'Çocuk Bakımı',
    codeHint: 'Aile Bak. / Kreş',
    description: 'Kurum kreşleri, çocuk evleri ve belediye sosyal tesis alımlarında geçerlidir.',
  },
  {
    id: 'cert_pedagojik',
    category: 'uzmanlik',
    title: 'Pedagojik Formasyon Belgesi',
    shortTitle: 'Pedagojik Formasyon',
    codeHint: 'Eğitim / MEB',
    description: 'Eğitimci, antrenörlük ve kurum içi eğitim uzmanlığı kadrolarında aranır.',
  },
  {
    id: 'cert_isaret_dili',
    category: 'uzmanlik',
    title: 'Türk İşaret Dili (TİD) Tercümanlık Sertifikası',
    shortTitle: 'İşaret Dili (TİD)',
    codeHint: 'MEB / Aile Bak.',
    description: 'Aile Bakanlığı, adliye ve belediye tercümanlık / engelli hizmet kadroları için.',
  },
  {
    id: 'cert_avukatlik',
    category: 'uzmanlik',
    title: 'Avukatlık Ruhsatnamesi (Baro Kaydı)',
    shortTitle: 'Avukatlık Ruhsatı',
    codeHint: 'Hukuk / Baro',
    description: 'Bakanlık, Hazine, belediye ve üniversite kurum avukatlığı kadrolarında zorunludur.',
  },
  {
    id: 'cert_smmm',
    category: 'uzmanlik',
    title: 'SMMM / YMM Ruhsatı',
    shortTitle: 'SMMM / YMM',
    codeHint: 'TÜRMOB / Mali',
    description: 'Mali denetim, muhasebe müdürlüğü ve KİT uzmanlık kadrolarında istenir.',
  },

  // 🔐 Bilişim & Teknik (375 KHK Ek 6)
  {
    id: 'cert_siber_iso',
    category: 'bilisim',
    title: 'Siber Güvenlik / ISO 27001 / Ağ (CEH, CCNA, CCNP)',
    shortTitle: 'Siber / Ağ Sertifikası',
    codeHint: '375 KHK Bilişim',
    description: 'Bakanlık, Adalet, Sağlık ve Üniversite Sözleşmeli Bilişim Personeli ilanlarında istenir.',
  },
  {
    id: 'cert_bulut_yazilim',
    category: 'bilisim',
    title: 'Bulut / Veritabanı / Yazılım (AWS, Azure, Oracle, Linux, PMP)',
    shortTitle: 'Bulut / Yazılım',
    codeHint: '375 KHK Bilişim',
    description: 'Büyük ölçekli kamu yazılım, sistem ve proje yönetimi bilişim kadrolarında aranır.',
  },
];

export const DRIVER_LICENSE_OPTIONS: Array<{ code: string; label: string; hint?: string }> = [
  { code: 'B', label: 'B', hint: 'Otomobil' },
  { code: 'BE', label: 'BE', hint: 'Römorklu' },
  { code: 'C', label: 'C', hint: 'Kamyon' },
  { code: 'CE', label: 'CE', hint: 'Tır / Çekici' },
  { code: 'D', label: 'D', hint: 'Otobüs' },
  { code: 'DE', label: 'DE', hint: 'Römorklu Otobüs' },
  { code: 'A', label: 'A', hint: 'Motosiklet' },
  { code: 'A2', label: 'A2', hint: 'Orta Moto' },
  { code: 'G', label: 'G', hint: 'İş Makinesi' },
];

export function getEffectiveCertificateIds(profile: {
  hasCert6225: boolean;
  hasTranscriptComputerCourse: boolean;
  certificates?: string[];
}): string[] {
  const set = new Set<string>(profile.certificates || []);
  if (profile.hasCert6225) set.add('cert_6225');
  else set.delete('cert_6225');
  if (profile.hasTranscriptComputerCourse) set.add('cert_6225_transkript');
  else set.delete('cert_6225_transkript');
  return Array.from(set);
}
