import type { Announcement } from '../types';

/**
 * Kurum seçim butonlarında aynı kurumun farklı kadrolarını ayırt etmek için
 * kısa ve anlaşılır kadro etiketi çıkarır (örn. "İtfaiye Eri", "Bilişim", "Vergi Müfettişi").
 */
export function getCompactRoleLabel(title: string): string {
  const low = title.toLocaleLowerCase('tr-TR');
  if (/hava trafik/.test(low)) return 'Hava Trafik';
  if (/pilot/.test(low)) return 'Pilot Subay';
  if (/subay/.test(low)) return 'Subay';
  if (/uzman erbaş/.test(low)) return 'Uzman Erbaş';
  if (/sözleşmeli er/.test(low)) return 'Sözleşmeli Er';
  if (/komiser/.test(low)) return 'Komiser Yrd.';
  if (/itfaiye/.test(low)) return 'İtfaiye Eri';
  if (/zabıta/.test(low)) return 'Zabıta';
  if (/bilişim|yazılım|sistem/.test(low)) return 'Bilişim';
  if (/vergi müfettiş/.test(low)) return 'Vergi Müfettişi';
  if (/gelir uzman/.test(low)) return 'Gelir Uzman Yrd.';
  if (/muhasebat kontrol/.test(low)) return 'Muhasebat Kontr.';
  if (/müfettiş/.test(low)) return 'Müfettiş Yrd.';
  if (/din işleri/.test(low)) return 'Din İşleri Uzm.';
  if (/diyanet.*uzman/.test(low)) return 'Diyanet Uzm.';
  if (/il planlama/.test(low)) return 'İl Planlama Uzm.';
  if (/uzman yardımc/.test(low)) return 'Uzman Yrd.';
  if (/restorat/.test(low)) return 'Restoratör';
  if (/mimar/.test(low)) return 'Mimar';
  if (/mühendis/.test(low)) return 'Mühendis';
  if (/gemi adam/.test(low)) return 'Gemi Adamı';
  if (/muhasebeci/.test(low)) return 'Muhasebeci';
  if (/veri hazırlama|vhki/.test(low)) return 'VHKİ';
  if (/zabıt|katip|kâtip/.test(low)) return 'Zabıt Kâtibi';
  if (/mübaşir/.test(low)) return 'Mübaşir';
  if (/infaz|koruma/.test(low)) return 'İKM';
  if (/sydv|sosyal yardım|adem/.test(low)) return 'SYDV';
  if (/işçi/.test(low)) return 'Kamu İşçisi';
  if (/memur/.test(low)) return 'Memur';
  if (/sözleşmeli/.test(low)) return '4/B Sözleşmeli';
  return 'Personel';
}

const GENERIC_PLACEHOLDER_PATTERNS = [
  /resm[îi]\s*pdf\s*metnini\s*kontrol/i,
  /mülakat\s*yoktur/i,
  /657 sayılı devlet memurları kanunu[’']?na göre memurların ödev ve sorumlulukları nelerdir/i,
  /görev alanları ve kuruma katkınız hakkında ne söyleyebilirsiniz/i,
  /5393 sayılı belediye kanunu ve yerel yönetimlerin görevleri nelerdir/i,
  /adalet teşkilatında görev ve gizlilik esasları nelerdir/i,
  /sosyal yardımlaşma ve dayanışma vakıflarının \(sydv\) temel görevleri nelerdir/i,
];

function isGenericPlaceholderQuestion(q: string): boolean {
  const trimmed = q.trim();
  if (trimmed.length < 14) return true;
  return GENERIC_PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed));
}

/**
 * Her kamu ilanı için ÖNCE kesin kadro/unvan uzmanlığına, ARDINDAN kurum mevzuatına özel
 * gerçek komisyon mülakat soruları üretir.
 * Böylece İtfaiye Eri, Pilot Subay, Bilişim Personeli, Restoratör, Vergi Müfettişi,
 * Zabıta, Mimar veya Adliye personeli asla birbiriyle alakasız soru görmez.
 */
export function getCommissionQuestionsForAnnouncement(ann: Announcement | null | undefined): string[] {
  if (!ann) {
    return [
      '657 sayılı Devlet Memurları Kanunu’na göre memurların temel ödev ve sorumlulukları nelerdir?',
      'Kamu hizmetinde tarafsızlık, liyakat ve kamu yararı ilkelerini nasıl tanımlarsınız?',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu kapsamında vatandaş başvuruları kaç iş günü içinde yanıtlanır?',
    ];
  }

  const inst = ann.institutionShort || ann.institution || 'Kurum';
  const instLow = `${ann.institution} ${ann.institutionShort}`.toLocaleLowerCase('tr-TR');
  const titleLow = `${ann.title} ${ann.statusType}`.toLocaleLowerCase('tr-TR');
  const fullLow = `${instLow} ${titleLow}`;
  const cat = ann.institutionCategory;

  const generated: string[] = [];

  // 1) TSK / Millî Savunma / Askerî Personel (Pilot Subay, Uzman Erbaş, Sözleşmeli Er)
  if (/milli savunma|millî savunma|kara kuvvet|hava kuvvet|deniz kuvvet|subay|astsubay|uzman erbaş|sözleşmeli er|jandarma|sahil güvenlik/.test(fullLow)) {
    if (/pilot/.test(titleLow)) {
      generated.push(
        'Hava Kuvvetleri Komutanlığı’nda pilot subay adayı olarak yüksek stres ve zaman baskısı altında ani karar alma sürecinizi nasıl yönetirsiniz?',
        '211 sayılı TSK İç Hizmet Kanunu ve 6413 sayılı TSK Disiplin Kanunu’nda mutlak itaat ve emir-komuta zincirinin havacılık emniyetindeki yeri nedir?',
        'Uçuş emniyeti ile görev başarısı arasında kritik bir durum oluştuğunda komutanlık sorumluluğu açısından nasıl hareket edersiniz?',
        'Subaylık mesleğinde liderlik, ekip içi güven ve astların moral-motivasyonunu koruma konusunda temel ilkeleriniz nelerdir?',
        'Türkiye’nin hava sahası güvenliği ve yerli-millî savunma sanayii projelerinin (KAAN, HÜRJET, SİHA) stratejik önemi hakkında ne düşünüyorsunuz?'
      );
    } else {
      generated.push(
        `${inst} bünyesinde görev alırken 6413 sayılı Türk Silahlı Kuvvetleri Disiplin Kanunu ve emir-komuta zincirine uyum neden hayati önem taşır?`,
        '211 sayılı TSK İç Hizmet Kanunu’na göre askerlik hizmetinde vazife bilinci, gizlilik ve silah arkadaşlığı kavramlarını nasıl tanımlarsınız?',
        'Zorlu arazi, nöbet veya operasyon koşullarında soğukkanlılığınızı ve fiziksel-zihinsel dayanıklılığınızı nasıl korursunuz?',
        'Birlik içinde amirinizden aldığınız bir görevi yerine getirirken beklenmedik bir güvenlik riskiyle karşılaşırsanız nasıl davranırsınız?',
        'Neden Türk Silahlı Kuvvetleri bünyesinde görev yapmak istiyorsunuz ve bu üniformanın size yüklediği en büyük sorumluluk sizce nedir?'
      );
    }
  }
  // 2) Denizcilik / Kıyı Emniyeti / Gemi Adamı (Emniyet GM'den önce kontrol edilir!)
  else if (/kıyı emniyeti|gemi adam|denizci|seyir emniyeti|liman/.test(fullLow)) {
    generated.push(
      `${inst} bünyesinde denizde seyir emniyeti, can-mal kurtarma ve çevre kirliliğini önleme görevlerinde en kritik güvenlik kuralları nelerdir?`,
      'Uluslararası denizcilik sözleşmeleri (SOLAS, MARPOL ve STCW) kapsamında gemi adamlarının temel sorumlulukları nelerdir?',
      'Kötü hava ve deniz koşullarında ani bir arıza veya acil kurtarma çağrısı geldiğinde kaptan-mürettebat koordinasyonu nasıl yürütülmelidir?',
      '6331 sayılı İş Sağlığı ve Güvenliği Kanunu’na göre güverte/makine dairesinde kişisel koruyucu donanım ve risk önleme kuralları nelerdir?',
      '4857 sayılı İş Kanunu ve kamu hizmeti bilinci çerçevesinde vardiyalı görev disiplini hakkında ne düşünüyorsunuz?'
    );
  }
  // 3) Emniyet Genel Müdürlüğü / Komiser Yardımcısı / Polis
  else if (/emniyet\s*(genel|gm|müdür)|komiser|polis|paem|pomem/.test(fullLow)) {
    generated.push(
      '2559 sayılı Polis Vazife ve Salahiyet Kanunu’na (PVSK) göre polisin zor ve silah kullanma yetkisinin sınırları ve orantılılık ilkesi nelerdir?',
      '3201 sayılı Emniyet Teşkilatı Kanunu kapsamında önleyici kolluk ile adli kolluk görevleri arasındaki temel farkları açıklayınız.',
      'Komiser Yardımcısı olarak sahadaki bir toplumsal olayda veya kriz anında hem kamu düzenini hem insan haklarını nasıl dengelersiniz?',
      'Cumhuriyet savcısının adli soruşturma talimatlarının uygulanmasında delil güvenliği ve hukuka uygunluk neden kritiktir?',
      'Emniyet teşkilatında amir-memur ilişkisi, disiplin sorumluluğu ve vatandaşla güven temelli iletişim nasıl kurulur?'
    );
  }
  // 4) DHMİ / Hava Trafik Kontrolörü / Sivil Havacılık
  else if (/hava trafik|hava meydan|dhmi|havacılık|shgm/.test(fullLow)) {
    if (/hava trafik/.test(titleLow)) {
      generated.push(
        'Devlet Hava Meydanları İşletmesi (DHMİ) bünyesinde bir Hava Trafik Kontrolörü olarak uçuş emniyetini ve hava sahası ayırımını (separation) korumak için temel öncelikleriniz nelerdir?',
        'ICAO (Uluslararası Sivil Havacılık Örgütü) ve EUROCONTROL standartlarının Türkiye hava sahasındaki uygulanışı hakkında ne biliyorsunuz?',
        'Yoğun trafik saatlerinde aynı anda birden fazla uçaktan acil durum (Mayday / Pan-Pan) veya olumsuz hava bildirimi alırsanız önceliklendirmeyi nasıl yaparsınız?',
        'Hava trafik kontrolünde havacılık İngilizcesi (RTF phraseology) standartlarına birebir uymak neden hayati önem taşır?',
        'Vardiyalı ve yüksek dikkat gerektiren kule/yaklaşma kontrolü ortamında odaklanmanızı ve stres yönetiminizi nasıl sağlarsınız?'
      );
    } else {
      generated.push(
        'Devlet Hava Meydanları İşletmesi’nin (DHMİ) Türkiye’deki havalimanı işletmeciliği ve seyrüsefer hizmetlerindeki görev alanı nedir?',
        '399 sayılı KHK kapsamında KİT sözleşmeli personeli olarak görev yapmanın hak, ödev ve disiplin esasları nelerdir?',
        'Havalimanlarında 7/24 kesintisiz operasyon, yolcu güvenliği ve acil durum koordinasyonunda kurum içi ekip çalışmasının önemi nedir?',
        'Sivil havacılıkta güvenlik kültürü, gizlilik ve uluslararası standartlara uyum neden diğer sektörlerden daha katıdır?',
        '657 sayılı DMK ve kamu etiği ilkeleri çerçevesinde tarafsızlık ve kamu kaynaklarının verimli kullanımı hakkında ne düşünüyorsunuz?'
      );
    }
  }
  // 5) İtfaiye Eri (Belediye / Büyükşehir)
  else if (/itfaiye/.test(titleLow)) {
    generated.push(
      'Belediye İtfaiye Yönetmeliği’ne göre itfaiye teşkilatının yangın söndürme dışındaki temel arama-kurtarma ve önleme görevleri nelerdir?',
      'Yangın sınıfları (A, B, C, D, F) nelerdir; elektrik ve akaryakıt yangınlarında neden su kullanılmaz, hangi söndürücü tercih edilir?',
      'Bir bina yangınına veya trafik kazasına ulaştığınızda ilk 5 dakikada olay yeri güvenliği ve hayat kurtarma önceliğini nasıl belirlersiniz?',
      'Dumanla dolu kapalı bir mekâna girerken temiz hava solunum cihazı (SCBA) ve ekip arkadaşıyla haberleşme kuralları neden hayati önem taşır?',
      `${inst} itfaiye teşkilatında 24 saat esaslı vardiya düzeni, fiziksel kondisyon ve komuta disiplini konusundaki yaklaşımınız nedir?`
    );
  }
  // 6) Zabıta Memuru (Belediye)
  else if (/zabıta/.test(titleLow)) {
    generated.push(
      'Belediye Zabıta Yönetmeliği’ne göre zabıta memurunun temel görev, yetki ve sorumluluk alanları nelerdir?',
      '5326 sayılı Kabahatler Kanunu kapsamında zabıta ekiplerinin idari para cezası ve tutanak düzenleme usulü nasıldır?',
      `${inst} sınırları içinde ruhsatsız işyeri, kaldırım işgali veya fahiş fiyat denetiminde gergin bir esnafla karşılaşırsanız krizi nasıl yönetirsiniz?`,
      '5393 sayılı Belediye Kanunu’na göre belediye meclisi ve belediye encümeninin zabıta uygulamalarındaki karar yetkisi nedir?',
      'Zabıta üniforması taşırken kamu görevlisi etik ilkeleri, tarafsızlık ve rüşvet/çıkar çatışmasına karşı duruş nasıl olmalıdır?'
    );
  }
  // 7) Sözleşmeli Bilişim Personeli / Yazılım / Siber Güvenlik (Adalet, Sağlık, DKMP, Hacettepe vb. hepsinde!)
  else if (/bilişim|yazılım|siber|sistem uzmanı|ağ uzmanı|veri tabanı|programcı/.test(titleLow)) {
    generated.push(
      `375 sayılı KHK Ek 6. madde kapsamında ${inst} bünyesinde görev yapan bir Sözleşmeli Bilişim Personelinin temel sorumlulukları nelerdir?`,
      `${inst} bilgi sistemlerinde 6698 sayılı KVKK, ISO 27001 ve Cumhurbaşkanlığı Bilgi ve İletişim Güvenliği Rehberi uyumu nasıl sağlanır?`,
      'Kritik bir kamu uygulamasında yüksek erişilebilirlik (High Availability), yedekleme ve felaket kurtarma (Disaster Recovery) mimarisini nasıl tasarlarsınız?',
      'Kurum sistemlerine yönelik bir siber saldırı (DDoS veya fidye yazılımı) tespit edildiğinde SOME / USOM koordinasyonuyla ilk hangi adımları atarsınız?',
      'Büyük ölçekli bir kamu dijital dönüşüm projesinde güvenli kod geliştirme (OWASP Top 10), performans darboğazı analizi ve teknik dokümantasyon nasıl yürütülür?'
    );
  }
  // 8) Diyanet İşleri Başkanlığı (Uzman Yrd., Din İşleri Yüksek Kurulu, Muhasebeci)
  else if (/diyanet|din işleri/.test(fullLow)) {
    if (/muhasebe/.test(titleLow)) {
      generated.push(
        '5018 sayılı Kamu Mali Yönetimi ve Kontrol Kanunu’na göre Diyanet İşleri Başkanlığı gibi genel bütçeli idarelerde harcama yetkisi ve muhasebe süreci nasıl işler?',
        'Devlet Muhasebesi Standartları ve Merkezi Yönetim Muhasebe Yönetmeliği kapsamında tahakkuk, ödeme emri ve kesin hesap işlemleri nelerdir?',
        'Kamu kurumlarında mali saydamlık, iç kontrol ve Sayıştay denetimine hazırlık süreçlerinde muhasebecinin sorumluluğu nedir?',
        '633 sayılı Diyanet İşleri Başkanlığı Kuruluş ve Görevleri Hakkında Kanun hakkında temel olarak neler biliyorsunuz?',
        '657 sayılı Devlet Memurları Kanunu’na göre mali sorumluluk ve kamu zararının tazmini esasları nelerdir?'
      );
    } else {
      generated.push(
        '633 sayılı Diyanet İşleri Başkanlığı Kuruluş ve Görevleri Hakkında Kanun’a göre Başkanlığın ve Din İşleri Yüksek Kurulunun temel görevleri nelerdir?',
        'Güncel ve karmaşık dini-fıkhi bir meselede kaynaklara başvuru, delil değerlendirme ve kurumsal istişare metodu nasıl olmalıdır?',
        'Dijital çağda gençlere ve ailelere yönelik sağlıklı, birleştirici ve doğru dini rehberlik hizmeti nasıl geliştirilebilir?',
        'T.C. Anayasası’nın 136. maddesi uyarınca Diyanet İşleri Başkanlığının laiklik ilkesi ve bütün siyasi görüşlerin dışında milletçe dayanışma hedefi ne anlama gelir?',
        'Diyanet uzman yardımcılığı sürecinde akademik araştırma, raporlama ve toplumla etkili iletişim açısından kuruma nasıl katkı sağlarsınız?'
      );
    }
  }
  // 9) Kültür ve Turizm / Restoratör / Kapadokya Alan Başkanlığı
  else if (/restorat|kapadokya|kültür ve turizm|müze|arkeolog|alan başkanı|alan bşk/.test(fullLow)) {
    if (/işçi/.test(titleLow)) {
      generated.push(
        `${inst} gibi doğal ve kültürel sit alanında görev yaparken tarihi dokunun ve ziyaretçi güvenliğinin korunmasında saha personelinin sorumlulukları nelerdir?`,
        '2863 sayılı Kültür ve Tabiat Varlıklarını Koruma Kanunu kapsamında koruma alanlarında dikkat edilmesi gereken temel kurallar nelerdir?',
        '6331 sayılı İş Sağlığı ve Güvenliği Kanunu ve 4857 sayılı İş Kanunu kapsamında saha görevlerinde nelere dikkat edilmelidir?',
        'Yerli ve yabancı ziyaretçilerle yoğun temas edilen bir turizm bölgesinde kriz anında iletişim ve yönlendirme nasıl olmalıdır?',
        'Kamu malını koruma, ekip uyumu ve düzenli vardiya disiplini hakkında düşünceleriniz nelerdir?'
      );
    } else {
      generated.push(
        '2863 sayılı Kültür ve Tabiat Varlıklarını Koruma Kanunu’na göre taşınmaz kültür varlıklarının tescil, koruma kurulu ve onarım süreçleri nasıl işler?',
        'Restorasyon ve konservasyon uygulamalarında Venedik Tüzüğü ilkeleri (özgün malzemeye saygı, geri döndürülebilirlik ve en az müdahale) ne anlama gelir?',
        `${inst} bünyesinde bir tarihi eserin rölöve, restitüsyon ve restorasyon aşamaları arasındaki temel farkları açıklayınız.`,
        'Arkeolojik veya mimari koruma projelerinde malzeme bozulma nedenlerini tespit ederken laboratuvar analizlerinden nasıl yararlanırsınız?',
        'Kültürel mirasın korunması ile turizm/kullanım dengesi nasıl kurulmalıdır?'
      );
    }
  }
  // 10) Devlet Arşivleri Başkanlığı
  else if (/devlet arşiv|arşiv/.test(fullLow)) {
    generated.push(
      'Devlet Arşiv Hizmetleri Hakkında Yönetmelik’e göre kurumlarda oluşan belgelerin tasnif, saklama süresi ve ayıklama-imha süreçleri nasıl yürütülür?',
      'Cumhurbaşkanlığı Devlet Arşivleri Başkanlığının Osmanlı ve Cumhuriyet dönemine ait millî hafızayı korumadaki görevleri nelerdir?',
      'Tarihi arşiv belgelerinin fiziki konservasyonu (ısı, nem, ışık kontrolü) ve dijitalleştirme (üstveri/kataloglama) aşamalarında nelere dikkat edilir?',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu ve arşiv erişim kuralları çerçevesinde araştırmacılara belge sunarken devlet sırrı ve kişisel veri gizliliği nasıl korunur?',
      'Elektronik Belge Yönetim Sistemi (EBYS) belgelerinin uzun dönemli arşivlenmesinde veri bütünlüğü nasıl sağlanır?'
    );
  }
  // 11) Hazine ve Maliye / Gelir İdaresi / Vergi Müfettişi / Muhasebat Kontrolörü
  else if (/vergi|gelir idare|gelir uzman|muhasebat|hazine ve maliye/.test(fullLow)) {
    if (/muhasebat/.test(titleLow)) {
      generated.push(
        '5018 sayılı Kamu Mali Yönetimi ve Kontrol Kanunu’na göre muhasebe yetkilisinin görevleri, harcama öncesi kontrol ve kamu zararının tespiti nasıl yapılır?',
        'Devlet Muhasebesi Standartları ve Merkezi Yönetim Muhasebe Yönetmeliği kapsamında tahakkuk, ödeme emri ve kesin hesap denetimi nelerdir?',
        'Muhasebat kontrolörlüğü görevinde saymanlık ve defterdarlık incelemelerinde en sık karşılaşılan mali riskler hangileridir?',
        'İç kontrol, mali saydamlık ve Sayıştay dış denetimi arasındaki kurumsal ilişkiyi açıklayınız.',
        '213 sayılı Vergi Usul Kanunu (VUK) ve 6183 sayılı Amme Alacaklarının Tahsil Usulü Hakkında Kanun arasındaki temel fark nedir?'
      );
    } else {
      generated.push(
        '213 sayılı Vergi Usul Kanunu’na (VUK) göre vergilendirme sürecinin dört aşaması (tarh, tebliğ, tahakkuk, tahsil) ve zamanaşımı türleri nelerdir?',
        '5018 sayılı Kamu Mali Yönetimi ve Kontrol Kanunu’na göre bütçe ilkeleri, mali saydamlık, hesap verme sorumluluğu ve iç kontrol kavramlarını açıklayınız.',
        'Vergi incelemesinde mükellef hakları, izaha davet müessesesi ve uzlaşma mekanizması vergiye gönüllü uyumu nasıl etkiler?',
        'Kayıt dışı ekonomiyle mücadelede e-Fatura, e-Defter ve dijital analiz sistemlerinin kamu gelirlerine katkısı nedir?',
        'Gelir Vergisi, Kurumlar Vergisi ve Katma Değer Vergisi (KDV) arasındaki temel vergi tekniği farklarını kısaca özetleyiniz.'
      );
    }
  }
  // 12) Vakıflar Genel Müdürlüğü
  else if (/vakıflar/.test(fullLow)) {
    generated.push(
      '5737 sayılı Vakıflar Kanunu’na göre mazbut vakıf, mülhak vakıf ve yeni vakıf kavramları arasındaki temel farklar nelerdir?',
      'Vakıflar Genel Müdürlüğü bünyesinde teftiş ve denetim süreçlerinde vakıf hayır şartlarının yerine getirilip getirilmediği nasıl incelenir?',
      'Vakıf kültür varlıklarının restorasyonu ve vakıf taşınmazlarının (akarların) ekonomiye kazandırılmasında kamu yararı nasıl gözetilir?',
      '4483 sayılı Kanun ve idari soruşturma usulleri çerçevesinde bir müfettiş yardımcısının tarafsızlık ve delil toplama ilkeleri nelerdir?',
      '5018 sayılı Kamu Mali Yönetimi Kanunu açısından özel bütçeli bir kurum olan Vakıflar Genel Müdürlüğünün mali denetimi nasıl yürütülür?'
    );
  }
  // 13) TCDD / Demiryolları
  else if (/demiryol|tcdd/.test(fullLow)) {
    generated.push(
      '6461 sayılı Türkiye Demiryolu Ulaştırmasının Serbestleştirilmesi Hakkında Kanun’a göre TCDD’nin demiryolu altyapı işletmecisi olarak rolü nedir?',
      '233 ve 399 sayılı KHK kapsamında bir Kamu İktisadi Teşebbüsü (KİT) olan TCDD’de müfettişlik ve iç denetim süreçlerinin önemi nedir?',
      'Demiryolu işletmeciliğinde emniyet yönetim sistemi, altyapı yatırımları ve kamu ihale süreçlerinin (4734) denetiminde hangi riskler öne çıkar?',
      'Türkiye’nin doğu-batı ve orta koridor demiryolu projelerinin lojistik ve dış ticaret açısından stratejik değeri hakkında ne düşünüyorsunuz?',
      'İdari soruşturmalarda objektif raporlama, mevzuata bağlılık ve kamu zararının önlenmesi nasıl sağlanır?'
    );
  }
  // 14) Tarım ve Orman Bakanlığı / Doğa Koruma ve Milli Parklar
  else if (/tarım|orman|doğa koruma|milli park/.test(fullLow)) {
    generated.push(
      '5996 sayılı Veteriner Hizmetleri, Bitki Sağlığı, Gıda ve Yem Kanunu’nun gıda güvenliği ve tüketici sağlığı açısından temel hedefleri nelerdir?',
      '6831 sayılı Orman Kanunu ve iklim değişikliği çerçevesinde orman yangınlarıyla mücadele ve biyolojik çeşitliliğin korunması için öncelikli politikalar neler olmalıdır?',
      `${inst} bünyesinde tarımsal destekleme politikaları, gıda arz güvenliği ve kırsal kalkınmanın sürdürülebilirliği nasıl güçlendirilebilir?`,
      'Uzman yardımcılığı/kurum görevinde saha verilerinin analizi, mevzuat hazırlığı ve kurumlar arası koordinasyon nasıl yürütülür?',
      'T.C. Anayasası’nda yer alan ormanların korunması ve tarım arazilerinin amaç dışı kullanımının önlenmesine ilişkin hükümleri özetleyiniz.'
    );
  }
  // 15) Nükleer Düzenleme Kurumu (NDK)
  else if (/nükleer/.test(fullLow)) {
    generated.push(
      '7381 sayılı Nükleer Düzenleme Kanunu’na göre Nükleer Düzenleme Kurumu’nun (NDK) bağımsız düzenleyici ve denetleyici görevleri nelerdir?',
      'Nükleer enerji ve radyasyon uygulamalarında Uluslararası Atom Enerjisi Ajansı (IAEA) emniyet ve güvenlik ilkeleri neden kritik önem taşır?',
      `${inst} bünyesinde VHKİ / idari personel olarak Elektronik Belge Yönetim Sistemi (EBYS), veri doğruluğu ve hassas evrak gizliliğini nasıl sağlarsınız?`,
      'Resmî Yazışmalarda Uygulanacak Usul ve Esaslar Hakkında Yönetmelik’e göre bir resmî belgede bulunması gereken temel unsurlar nelerdir?',
      '657 sayılı Devlet Memurları Kanunu ve kamu etiği ilkeleri çerçevesinde tarafsızlık ve çıkar çatışmasından kaçınma ne anlama gelir?'
    );
  }
  // 16) Sağlık Bakanlığı (Müfettiş Yardımcısı veya Sağlık Kadroları)
  else if (/sağlık bakanlığı|hemşire|ebe|sağlık teknik|tıbbi sekreter/.test(fullLow)) {
    if (/müfettiş|teftiş/.test(titleLow)) {
      generated.push(
        '3359 sayılı Sağlık Hizmetleri Temel Kanunu ve Sağlık Bakanlığı Teftiş Kurulu görevleri çerçevesinde kamu hastanelerinde denetim hangi başlıkları kapsar?',
        'Hasta Hakları Yönetmeliği kapsamında vatandaş şikâyeti veya tıbbi uygulama iddiası incelenirken tarafsızlık ve bilirkişi süreci nasıl işletilir?',
        '4483 sayılı Memurlar ve Diğer Kamu Görevlilerinin Yargılanması Hakkında Kanun’a göre ön inceleme süresi ve soruşturma izni mekanizması nasıldır?',
        'Sağlık tesislerinde 4734 sayılı Kamu İhale Kanunu kapsamındaki tıbbi cihaz/ilaç alımlarının denetiminde nelere dikkat edilir?',
        '5018 sayılı Kanun kapsamında döner sermaye ve kamu kaynaklarının etkin kullanımının denetiminde temel göstergeler nelerdir?'
      );
    } else {
      generated.push(
        '3359 sayılı Sağlık Hizmetleri Temel Kanunu ve Hasta Hakları Yönetmeliği’ne göre hastanın bilgilendirilme ve mahremiyet hakkı nelerdir?',
        '6698 sayılı KVKK’ya göre özel nitelikli kişisel veri sayılan sağlık verilerinin korunmasında personel sorumlulukları nelerdir?',
        'Yoğun hastane veya acil servis ortamında hasta yakınlarıyla yaşanan gerginliklerde sakin ve çözüm odaklı iletişimi nasıl kurarsınız?',
        'Sağlık hizmetlerinde ekip içi koordinasyon, kayıt doğruluğu ve hasta güvenliği kültürü neden hayati önem taşır?',
        '657 sayılı DMK kapsamında kamu sağlık personelinin temel ödev ve disiplin sorumlulukları nelerdir?'
      );
    }
  }
  // 17) Kalkınma Ajansları
  else if (/kalkınma ajans|oka|ipekyolu|kuzey anadolu/.test(fullLow)) {
    if (/işçi/.test(titleLow)) {
      generated.push(
        `4857 sayılı İş Kanunu kapsamında ${inst} bünyesinde sürekli işçi olarak görev yaparken temel hak, sorumluluk ve iş disiplini esasları nelerdir?`,
        '6331 sayılı İş Sağlığı ve Güvenliği Kanunu’na göre ofis ve kurum hizmet alanlarında iş kazalarını önleme sorumlulukları nelerdir?',
        `${inst} hizmet binasında resmi toplantı, misafir/yatırımcı ağırlama ve destek süreçlerinde ekip içi koordinasyon nasıl yürütülür?`,
        'Kamu malını özenle koruma, gizlilik bilinci ve kurumsal temsil ilkeleri hakkında ne düşünüyorsunuz?',
        'Bölgesel kalkınma ajanslarının bulunduğu ile sunduğu hizmetler hakkında temel olarak neler biliyorsunuz?'
      );
    } else {
      generated.push(
        '4 sayılı Cumhurbaşkanlığı Kararnamesi çerçevesinde Kalkınma Ajanslarının yerel kalkınmayı hızlandırmadaki temel görev ve araçları nelerdir?',
        `${inst} sorumluluk bölgesindeki ekonomik potansiyeli değerlendirdiğinizde öncelikli desteklenmesi gereken sektörler sizce hangileridir?`,
        'Kalkınma Ajansı mali destek (hibe) programlarında proje tekliflerinin objektif değerlendirilmesi, izlenmesi ve etki analizi nasıl yapılır?',
        'Yatırım Destek Ofisleri (YDO) yerli ve yabancı yatırımcıların bölgedeki izin ve teşvik süreçlerine nasıl katkı sağlar?',
        'Kamu-özel sektör-üniversite iş birliği projelerinde farklı paydaşları ortak hedef etrafında nasıl koordine edersiniz?'
      );
    }
  }
  // 17b) İl Özel İdaresi
  else if (cat === 'il_ozel_idare' || /il özel idare|özel idaresi/.test(fullLow)) {
    generated.push(
      '5302 sayılı İl Özel İdaresi Kanunu’na göre İl Genel Meclisi, İl Encümeni ve Vali’nin görev ve yetki paylaşımı nasıldır?',
      `${inst} sorumluluk alanındaki kırsal altyapı, köy yolları, içme suyu ve eğitim yatırımlarında önceliklendirme nasıl yapılmalıdır?`,
      '5018 sayılı Kamu Mali Yönetimi Kanunu çerçevesinde İl Özel İdaresi bütçesinin hazırlanması ve harcama denetimi nasıl yürütülür?',
      'T.C. Anayasası’nda yer alan mahalli idarelerin özerkliği ve merkezi idarenin idari vesayet yetkisini İl Özel İdaresi örneğiyle açıklayınız.',
      'Kırsal bölgelerde vatandaş taleplerinin hızlı karşılanmasında muhtarlıklar ve diğer kamu kurumlarıyla koordinasyon nasıl sağlanır?'
    );
  }
  // 18) Mimar / Mühendis / Şehir Plancısı (Belediye, Adalet, Bakanlık fark etmeksizin!)
  else if (/mimar|mühendis|şehir plancı/.test(titleLow)) {
    generated.push(
      /mimar/.test(titleLow)
        ? `3194 sayılı İmar Kanunu ve Türkiye Bina Deprem Yönetmeliği çerçevesinde ${inst} bünyesinde bir mimarın yapı ruhsatı ve proje denetimindeki temel sorumlulukları nelerdir?`
        : `${inst} bünyesinde bir kamu mühendisi olarak 4734 sayılı Kamu İhale Kanunu kapsamında teknik şartname hazırlama ve kontrollük sürecinde nelere dikkat edersiniz?`,
      '4735 sayılı Kamu İhale Sözleşmeleri Kanunu’na göre yapım/mal alımı işlerinde geçici kabul, kesin kabul ve hakediş denetimi nasıl yürütülür?',
      'Kamu projelerinde maliyet-kalite-zaman dengesini korurken kamu yararını ve yapı/sistem güvenliğini nasıl önceliklendirirsiniz?',
      '6331 sayılı İş Sağlığı ve Güvenliği Kanunu kapsamında şantiye veya teknik sahada risk değerlendirmesi nasıl yapılmalıdır?',
      'Mevzuata aykırı bir teknik talep veya proje değişikliğiyle karşılaştığınızda mesleki etik ve kamu sorumluluğu gereği nasıl hareket edersiniz?'
    );
  }
  // 19) İçişleri / İl Planlama / Valilik / Kaymakamlık / SYDV
  else if (cat === 'valilik' || /il planlama|içişleri|valilik|sydv|kaymakam/.test(fullLow)) {
    if (/il planlama/.test(titleLow)) {
      generated.push(
        '5442 sayılı İl İdaresi Kanunu’na göre Vali’nin ildeki kamu kurumları arasındaki koordinasyon yetkisi ve İl Planlama uzmanlarının rolü nedir?',
        'İl düzeyinde kamu yatırımlarının izlenmesi, kalkınma planlarıyla uyumu ve performans göstergelerinin takibi nasıl yapılır?',
        '5018 sayılı Kamu Mali Yönetimi Kanunu kapsamında stratejik plan, performans programı ve faaliyet raporu arasındaki ilişkiyi açıklayınız.',
        'Bir ilde yerel yönetimler, bakanlık taşra teşkilatları ve sivil toplum arasında veri temelli yatırım önceliklendirmesi nasıl kurulur?',
        'T.C. Anayasası’nda yer alan yetki genişliği, merkezden yönetim ve yerinden yönetim ilkelerini kısaca açıklayınız.'
      );
    } else if (/sydv|adem|sosyal yardım/.test(fullLow)) {
      generated.push(
        '3294 sayılı Sosyal Yardımlaşma ve Dayanışmayı Teşvik Kanunu’nun temel amacı ve SYDV mütevelli heyetinin çalışma esasları nelerdir?',
        /adem/.test(titleLow)
          ? 'Aile Destek Merkezlerinde (ADEM) kadınlara ve ailelere yönelik sosyal, kültürel ve mesleki eğitim programlarının koordinasyonu nasıl yürütülür?'
          : 'Sosyal inceleme ve hane ziyaretlerinde objektiflik, insan onuruna saygı ve vatandaş mahremiyeti nasıl korunur?',
        'Kamu kaynaklarının gerçek ihtiyaç sahiplerine adil ulaştırılmasında sosyal yardım veri doğrulamasının önemi nedir?',
        '5442 sayılı İl İdaresi Kanunu’na göre Vali ve Kaymakam’ın il/ilçedeki sosyal yardım koordinasyonundaki rolü nedir?',
        'T.C. Anayasası’ndaki sosyal devlet ilkesini SYDV hizmetleri üzerinden örneklendiriniz.'
      );
    } else {
      generated.push(
        '5442 sayılı İl İdaresi Kanunu’na göre Vali ve Kaymakam’ın il/ilçedeki temel yetki ve sorumlulukları nelerdir?',
        'Valilik bünyesinde vatandaş başvuruları, CİMER koordinasyonu ve resmî yazışma süreçleri nasıl yürütülür?',
        'T.C. Anayasası’nda yer alan yetki genişliği ilkesi Vali’ye hangi idari sorumlulukları yükler?',
        '657 sayılı Devlet Memurları Kanunu’na göre tarafsızlık, gizlilik ve kamu yararı ilkeleri neden önceliklidir?',
        'İl düzeyinde afet veya acil kriz anında Valilik birimleri arası koordinasyon nasıl sağlanır?'
      );
    }
  }
  // 20) Genel Müfettiş Yardımcısı / Uzman Yardımcısı / İSKİ / Denetçi
  else if (ann.scoreType === 'P48' || /müfettiş|teftiş|uzman yardımc|denetçi|kontrolör/.test(titleLow)) {
    generated.push(
      /iski|su ve kanalizasyon/.test(instLow)
        ? '2560 sayılı İSKİ Kanunu çerçevesinde su ve kanalizasyon idarelerinin görev alanı, bütçe yapısı ve teftiş kurulunun denetim sorumlulukları nelerdir?'
        : `${inst} bünyesinde kariyer meslek (${getCompactRoleLabel(ann.title)}) görevinde mevzuat yorumlama ve analitik raporlama sürecini nasıl yürütürsünüz?`,
      '5018 sayılı Kamu Mali Yönetimi ve Kontrol Kanunu’na göre mali saydamlık, hesap verme sorumluluğu ve iç kontrol kavramlarını açıklayınız.',
      '4483 sayılı Kanun kapsamında kamu görevlileri hakkında yapılan ön inceleme ve soruşturma izni süreci nasıl işler?',
      'İdari yargıda iptal davası ile tam yargı davası arasındaki temel farklar ve dava açma süreleri nelerdir?',
      'T.C. Anayasası’na göre idarenin bütünlüğü (hiyerarşi ve idari vesayet) ile kanuni idare ilkesi ne anlama gelir?'
    );
  }
  // 21) Adliye / Zabıt Kâtibi / Mübaşir / İKM
  else if (cat === 'adliye' || /adalet|adliye|zabıt|mübaşir|infaz|ceza/.test(fullLow)) {
    generated.push(
      'Mahkeme kaleminde duruşma zaptı tutarken veya dosya işlemlerini yürütürken yargısal gizlilik ve tarafsızlık neden hayati önem taşır?',
      'Adalet teşkilatında UYAP veri güvenliği, 6698 sayılı KVKK uyumu ve tebligat sürelerinin doğru takibi neden kritiktir?',
      'Resmî Yazışmalarda Uygulanacak Usul ve Esaslar Hakkında Yönetmelik’e göre bir resmî yazıda bulunması gereken zorunlu bölümler nelerdir?',
      'Yoğun duruşma veya evrak trafiği altında hatasız ve zamanında iş teslimi için nasıl bir çalışma disiplini kurarsınız?',
      '5275 sayılı Ceza ve Güvenlik Tedbirlerinin İnfazı Hakkında Kanun’un temel amacı ve insan haklarına saygı ilkesi nedir?'
    );
  }
  // 22) Üniversite (İdari / 4/B Personel)
  else if (cat === 'universite' || /üniversite|rektörlü/.test(fullLow)) {
    generated.push(
      `2547 sayılı Yükseköğretim Kanunu’na göre üniversitelerin yönetim organları (Rektör, Senato, Yönetim Kurulu) ve görevleri nelerdir?`,
      `${inst} bünyesinde 4/B sözleşmeli personel olarak çalışmanın hak, ödev ve disiplin esasları nelerdir?`,
      'Üniversite idari birimlerinde Elektronik Belge Yönetim Sistemi (EBYS) ve resmî yazışma kurallarında dikkat edilmesi gereken unsurlar nelerdir?',
      'Öğrenci, akademisyen ve idari personel arasındaki yoğun iş akışında önceliklendirme ve iletişimi nasıl yönetirsiniz?',
      '6698 sayılı KVKK kapsamında öğrenci not, disiplin ve personel verilerinin korunması konusunda nelere dikkat edilmelidir?'
    );
  }
  // 23) Belediye (Genel Memur / 4/B Sözleşmeli)
  else if (cat === 'belediye' || /belediye/.test(fullLow)) {
    generated.push(
      '5393 sayılı Belediye Kanunu’na göre belediye meclisi, belediye encümeni ve belediye başkanı arasındaki görev ayrımı nelerdir?',
      `${inst} bünyesinde görev yaptığınızda vatandaş şikâyeti veya acil yerel kriz anında nasıl bir iletişim ve çözüm süreci izlersiniz?`,
      'Yerel yönetimlerde şeffaflık, bütçe disiplini ve e-Belediye hizmetleri vatandaş memnuniyetini nasıl artırır?',
      'T.C. Anayasası’na göre yerel yönetimlerin idari ve mali özerkliği ile merkezi idarenin idari vesayet yetkisi ne anlama gelir?',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu ve CİMER başvurularında belediye personelinin uyması gereken süre ve gizlilik esasları nelerdir?'
    );
  }
  // 24) Kamu İşçisi / Sürekli İşçi
  else if (/işçi|destek personeli/.test(titleLow)) {
    generated.push(
      `4857 sayılı İş Kanunu kapsamında ${inst} bünyesinde görev yapan sürekli kamu işçisinin temel hak ve yükümlülükleri nelerdir?`,
      '6331 sayılı İş Sağlığı ve Güvenliği Kanunu’na göre çalışma ortamında risk tespiti ve iş kazalarını önleme sorumlulukları nelerdir?',
      'Kamu hizmet biriminde vardiya disiplini, ekip uyumu ve kamu malının özenli kullanımı konusunda yaklaşımınız nedir?',
      'Vatandaşların yoğun kullandığı bir kamu tesisinde beklenmedik bir aksaklık yaşandığında nasıl sakin ve çözüm odaklı davranırsınız?',
      'Kamu görevlileri etik ilkeleri ve kurum içi hiyerarşiye uyum hakkında ne düşünüyorsunuz?'
    );
  }
  // 25) Diğer Bakanlık / Genel Kurumlar
  else {
    generated.push(
      `Neden ${inst} bünyesinde (${ann.title}) görev almak istiyorsunuz ve bu kadroya hangi yetkinliklerinizle katkı sağlarsınız?`,
      '657 sayılı Devlet Memurları Kanunu’na göre kamu görevlisinin temel ödev, sorumluluk ve yasakları nelerdir?',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu ve CİMER süreçlerinde kamu personelinin uyması gereken süre ve gizlilik kuralları nelerdir?',
      'T.C. Anayasası’na göre yasama, yürütme ve yargı organlarının temel görev dağılımını kısaca açıklayınız.',
      'Kamu hizmetinde tarafsızlık, etik davranış ilkeleri ve vatandaş odaklı iletişim neden önemlidir?'
    );
  }

  // Kurumun ilana özel elle yazılmış benzersiz sorusu varsa (jenerik yer tutucu değilse!) koru
  const customFromAnn = (ann.sampleInterviewQuestions || []).filter(
    (q) => typeof q === 'string' && !isGenericPlaceholderQuestion(q)
  );

  // Önce kadro & kuruma özel soruları koy, ardından varsa benzersiz ilan sorularını ekle (tekrarsız)
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const q of [...generated, ...customFromAnn]) {
    const key = q.trim().toLocaleLowerCase('tr-TR');
    if (key.length < 10 || seen.has(key)) continue;
    seen.add(key);
    merged.push(q.trim());
  }
  return merged;
}
