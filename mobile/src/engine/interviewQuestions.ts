import { Announcement } from '../types';

/**
 * Her kamu ilanı için kurum türüne, unvana ve mevzuata özel gerçek komisyon mülakat soruları üretir.
 * Resmî Gazete veya SBB'den soru dizisi boş gelse dahi asla boş/NaN dönmez.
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
  const low = `${ann.institution} ${ann.title} ${ann.statusType}`.toLocaleLowerCase('tr-TR');
  const cat = ann.institutionCategory;

  const baseFromAnn = (ann.sampleInterviewQuestions || []).filter(
    (q) => typeof q === 'string' && q.trim().length >= 12
  );

  const generated: string[] = [];

  if (cat === 'belediye' || /belediye|zabıta|itfaiye/.test(low)) {
    generated.push(
      `5393 sayılı Belediye Kanunu’na göre belediye meclisi ile belediye encümeni arasındaki temel görev farkları nelerdir?`,
      `${inst} bünyesinde görev yaptığınızda vatandaş şikâyeti veya kriz anında nasıl bir iletişim ve çözüm süreci izlersiniz?`,
      /itfaiye/.test(low)
        ? 'Yangın ve afet müdahalesinde ekip içi koordinasyon, iş sağlığı güvenliği ve ilk 5 dakikanın önemi nedir?'
        : /zabıta/.test(low)
          ? 'Belediye Zabıtası Yönetmeliği’ne göre zabıtanın denetim yetkileri ve vatandaşla iletişimde dikkat etmesi gereken etik kurallar nelerdir?'
          : 'Yerel yönetimlerde şeffaflık, bütçe disiplini ve dijital belediyecilik hizmetleri kamu memnuniyetini nasıl artırır?',
      '657 sayılı Devlet Memurları Kanunu’nda yer alan disiplin cezaları nelerdir ve hangi durumlarda uygulanır?',
      'T.C. Anayasası’na göre yerel yönetimlerin idari ve mali özerkliği ne anlama gelir; merkezi idarenin idari vesayet yetkisi nedir?',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu ve CİMER başvurularında kamu personelinin uyması gereken süre ve gizlilik esasları nelerdir?'
    );
  } else if (cat === 'adliye' || /adalet|zabıt|mübaşir|infaz|ceza/.test(low)) {
    generated.push(
      '657 sayılı Devlet Memurları Kanunu’nun temel ilkeleri (sınıflandırma, kariyer, liyakat) ve tarafsızlık yükümlülüğü nedir?',
      'Adalet teşkilatında UYAP veri güvenliği, kişisel verilerin korunması (KVKK) ve yargısal evrak gizliliği neden kritik önem taşır?',
      'Resmî Yazışmalarda Uygulanacak Usul ve Esaslar Hakkında Yönetmelik’e göre bir resmî yazıda bulunması gereken zorunlu bölümler nelerdir?',
      'Yoğun duruşma veya evrak trafiği altında hatasız ve zamanında iş teslimi için nasıl bir çalışma disiplini kurarsınız?',
      '5275 sayılı Ceza ve Güvenlik Tedbirlerinin İnfazı Hakkında Kanun’un temel amacı ve insan haklarına saygı ilkesi nedir?',
      'Kamu görevlileri etik davranış ilkeleri nelerdir; çıkar çatışması durumunda nasıl hareket edilmelidir?'
    );
  } else if (cat === 'universite' || /üniversite|rektörlü/.test(low)) {
    generated.push(
      `2547 sayılı Yükseköğretim Kanunu’na göre üniversitelerin yönetim organları (Rektör, Senato, Yönetim Kurulu) ve görevleri nelerdir?`,
      `${inst} bünyesinde 4/B sözleşmeli personel olarak çalışmanın hak, sorumluluk ve disiplin esasları nelerdir?`,
      'Elektronik Belge Yönetim Sistemi (EBYS) ve resmî yazışma kurallarında dikkat edilmesi gereken temel unsurlar nelerdir?',
      'Öğrenci, akademisyen ve idari personel arasındaki yoğun iş akışında önceliklendirme ve zaman yönetimini nasıl yaparsınız?',
      '657 sayılı Devlet Memurları Kanunu’na göre kamu görevlilerinin uyması gereken yasaklar (ticaret, gizli bilgi açıklama vb.) nelerdir?',
      '6698 sayılı KVKK kapsamında öğrenci ve personel verilerinin korunması konusunda nelere dikkat edilmelidir?'
    );
  } else if (cat === 'valilik' || /valilik|sydv|kaymakam/.test(low)) {
    generated.push(
      '5442 sayılı İl İdaresi Kanunu’na göre Vali’nin ildeki yetki ve sorumlulukları nelerdir?',
      '3294 sayılı Sosyal Yardımlaşma ve Dayanışmayı Teşvik Kanunu’nun amacı ve SYDV’lerin çalışma esasları nelerdir?',
      'Sosyal inceleme ve hane ziyaretlerinde objektiflik, insan onuruna saygı ve mahremiyet nasıl korunur?',
      'Kamu kaynaklarının ihtiyaç sahiplerine adil ve etkin ulaştırılmasında veri doğrulamanın rolü nedir?',
      'T.C. Anayasası’nda yer alan sosyal devlet ilkesini kamu hizmetleri açısından örneklendiriniz.',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu’na göre bilgi edinme başvurusunun reddedilebileceği istisnai haller nelerdir?'
    );
  } else if (/bilişim|mühendis|yazılım|sistem|ağ/.test(low)) {
    generated.push(
      `${inst} bünyesindeki kamu bilişim/teknik projelerinde bilgi güvenliği, KVKK ve ISO 27001 standartları neden önceliklidir?`,
      'Kamu kurumlarında yüksek erişilebilirlik (high availability), yedekleme ve felaket kurtarma (disaster recovery) planı nasıl kurgulanır?',
      'Büyük ölçekli bir kamu dijital dönüşüm projesinde teknik borç ile hızlı teslimat dengesini nasıl yönetirsiniz?',
      '657 sayılı DMK ve 375 sayılı KHK Ek 6. madde kapsamında sözleşmeli bilişim personelinin sorumlulukları nelerdir?',
      'Siber güvenlik olaylarına müdahalede (USOM/SOME koordinasyonu) izlenmesi gereken temel adımlar nelerdir?',
      'Farklı teknik seviyelerdeki yöneticilere ve vatandaşlara karmaşık bir teknik sorunu nasıl sade şekilde aktarırsınız?'
    );
  } else if (ann.scoreType === 'P48' || /müfettiş|uzman yardımc|denetçi|kontrolör/.test(low)) {
    generated.push(
      `${inst} bünyesinde kariyer meslek (Uzman/Müfettiş Yardımcılığı) görevinde analitik raporlama ve mevzuat yorumlama sürecini nasıl yürütürsünüz?`,
      '5018 sayılı Kamu Mali Yönetimi ve Kontrol Kanunu’na göre mali saydamlık, hesap verme sorumluluğu ve iç kontrol kavramlarını açıklayınız.',
      'T.C. Anayasası’na göre idarenin bütünlüğü (hiyerarşi ve idari vesayet) ile kanuni idare ilkesi ne anlama gelir?',
      'İdari yargıda iptal davası ile tam yargı davası arasındaki temel farklar nelerdir?',
      '657 sayılı Devlet Memurları Kanunu’nda kariyer ve liyakat ilkeleri kamu yönetiminin etkinliğini nasıl etkiler?',
      'Güncel ekonomik ve kamusal gelişmeleri takip ettiğinizde kurumumuzun önümüzdeki 5 yıldaki en önemli önceliği sizce ne olmalıdır?'
    );
  } else {
    generated.push(
      `Neden ${inst} bünyesinde görev almak istiyorsunuz ve bu kadroya hangi yetkinliklerinizle katkı sağlarsınız?`,
      '657 sayılı Devlet Memurları Kanunu’na göre kamu görevlisinin temel ödev, sorumluluk ve yasakları nelerdir?',
      '4982 sayılı Bilgi Edinme Hakkı Kanunu ve CİMER süreçlerinde kamu personelinin uyması gereken temel kurallar nelerdir?',
      'T.C. Anayasası’na göre yasama, yürütme ve yargı organlarının temel görev dağılımını kısaca açıklayınız.',
      'Kamu hizmetinde tarafsızlık, etik davranış ilkeleri ve vatandaş odaklı iletişim neden önemlidir?',
      'Aynı anda birden fazla acil evrak/görev geldiğinde iş önceliklendirmesini ve stres yönetimini nasıl yaparsınız?'
    );
  }

  // Tekrarları önleyerek kurumun varsa kendi sorularını en başa koy, ardından üretilenleri ekle
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const q of [...baseFromAnn, ...generated]) {
    const key = q.trim().toLocaleLowerCase('tr-TR');
    if (key.length < 10 || seen.has(key)) continue;
    seen.add(key);
    merged.push(q.trim());
  }
  return merged;
}
