export type InterviewCategory = 'all' | 'anayasa' | 'dmk657' | 'inkilap' | 'guncel' | 'etik';

export interface TrueFalseQuestion {
  id: string;
  category: Exclude<InterviewCategory, 'all'>;
  statement: string;
  isTrue: boolean;
  explanation: string;
  sourceRef: string;
}

export interface QuizQuestion {
  id: string;
  category: Exclude<InterviewCategory, 'all'>;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  sourceRef: string;
}

export interface InterviewFlashcard {
  id: string;
  category: Exclude<InterviewCategory, 'all'>;
  question: string;
  modelAnswer: string;
  tip: string;
}

export const INTERVIEW_CATEGORIES: Array<{ key: InterviewCategory; label: string }> = [
  { key: 'all', label: '🦉 Tümü' },
  { key: 'anayasa', label: '⚖️ Anayasa' },
  { key: 'dmk657', label: '🏛️ 657 DMK' },
  { key: 'inkilap', label: '🇹🇷 İnkılap' },
  { key: 'guncel', label: '🌍 Genel Kültür' },
  { key: 'etik', label: '🎯 Komisyon & Etik' },
];

export const TRUE_FALSE_QUESTIONS: TrueFalseQuestion[] = [
  {
    id: 'tf-1',
    category: 'dmk657',
    statement: '657 sayılı Devlet Memurları Kanununa göre aday memurluk süresi 1 yıldan az, 2 yıldan çok olamaz.',
    isTrue: true,
    explanation: 'Doğru! 657 DMK md. 54 gereğince adaylık süresi en az 1 yıl, en fazla 2 yıldır.',
    sourceRef: '657 DMK md. 54',
  },
  {
    id: 'tf-2',
    category: 'dmk657',
    statement: '1 ile 10 yıl arası hizmeti olan devlet memurlarının yıllık izin süresi 30 gündür.',
    isTrue: false,
    explanation: 'Yanlış! Hizmeti 1–10 yıl (10 yıl dahil) olan memurların yıllık izni 20 gün, 10 yıldan fazla olanların 30 gündür.',
    sourceRef: '657 DMK md. 102',
  },
  {
    id: 'tf-3',
    category: 'dmk657',
    statement: '4/B sözleşmeli personel sözleşmesini tek taraflı feshederse kural olarak 1 yıl boyunca tekrar 4/B pozisyona atanamaz.',
    isTrue: true,
    explanation: 'Doğru! Hizmet sözleşmesi esaslarına göre istisna unvanlar dışında 1 yıl bekleme cezası uygulanır.',
    sourceRef: '4/B Sözleşmeli Personel Esasları Ek md. 1',
  },
  {
    id: 'tf-4',
    category: 'dmk657',
    statement: 'Devlet memurlarına verilen en hafif disiplin cezası "Kınama" cezasıdır.',
    isTrue: false,
    explanation: 'Yanlış! En hafif disiplin cezası "Uyarma"dır. Sıralama: Uyarma → Kınama → Aylıktan Kesme → Kademe İlerlemesinin Durdurulması → Devlet Memurluğundan Çıkarma.',
    sourceRef: '657 DMK md. 125',
  },
  {
    id: 'tf-5',
    category: 'dmk657',
    statement: 'Devlet memurları sonu 0 ve 5 ile biten yıllarda mal bildirimlerini yenilemek zorundadır.',
    isTrue: true,
    explanation: 'Doğru! 3628 sayılı Kanun uyarınca genel mal bildirimi beyanı sonu 0 ve 5 ile biten yılların en geç Şubat ayı sonuna kadar yenilenir.',
    sourceRef: '3628 Sayılı Kanun md. 7',
  },
  {
    id: 'tf-6',
    category: 'anayasa',
    statement: '1982 Anayasasının ilk 3 maddesi değiştirilemez ve değiştirilmesi teklif edilemez.',
    isTrue: true,
    explanation: 'Doğru! Anayasa md. 4 hükmüne göre 1, 2 ve 3. maddeler değiştirilemez ve değiştirilmesi teklif edilemez.',
    sourceRef: '1982 Anayasası md. 4',
  },
  {
    id: 'tf-7',
    category: 'anayasa',
    statement: 'Anayasa Mahkemesi 17 üyeden oluşur ve üyeler 15 yıl süreyle seçilir.',
    isTrue: false,
    explanation: 'Yanlış! Anayasa Mahkemesi 15 üyeden oluşur (12 Cumhurbaşkanı, 3 TBMM seçer) ve üyeler 12 yıl için seçilir.',
    sourceRef: '1982 Anayasası md. 146–147',
  },
  {
    id: 'tf-8',
    category: 'anayasa',
    statement: 'TBMM seçimleri ve Cumhurbaşkanlığı seçimleri 5 yılda bir aynı gün yapılır.',
    isTrue: true,
    explanation: 'Doğru! 2017 Anayasa değişikliği ile her iki seçim 5 yılda bir aynı günde yapılır.',
    sourceRef: '1982 Anayasası md. 77',
  },
  {
    id: 'tf-9',
    category: 'anayasa',
    statement: 'Yargıtay, idari mahkemelerce verilen kararların son inceleme merciidir.',
    isTrue: false,
    explanation: 'Yanlış! İdari yargının son inceleme mercii Danıştay’dır; Yargıtay adli yargının son inceleme merciidir.',
    sourceRef: '1982 Anayasası md. 154–155',
  },
  {
    id: 'tf-10',
    category: 'anayasa',
    statement: 'Normlar hiyerarşisinde kanunlar, yönetmeliklerden üstündür.',
    isTrue: true,
    explanation: 'Doğru! Anayasa → Kanun / Cumhurbaşkanlığı Kararnamesi → Yönetmelik → Genelge/Yönerge sırası geçerlidir.',
    sourceRef: 'İdare Hukuku Temel İlke',
  },
  {
    id: 'tf-11',
    category: 'inkilap',
    statement: 'Kurtuluş Savaşının amacı, gerekçesi ve yöntemi ilk kez Amasya Genelgesinde belirtilmiştir.',
    isTrue: true,
    explanation: 'Doğru! 22 Haziran 1919 tarihli Amasya Genelgesi Milli Mücadelenin ihtilal beyannamesi niteliğindedir.',
    sourceRef: 'İnkılap Tarihi',
  },
  {
    id: 'tf-12',
    category: 'inkilap',
    statement: 'Manda ve himaye ilk kez Sivas Kongresinde reddedilmiştir.',
    isTrue: false,
    explanation: 'Yanlış! Manda ve himaye ilk kez Erzurum Kongresinde, kesin olarak ise Sivas Kongresinde reddedilmiştir.',
    sourceRef: 'Erzurum & Sivas Kongreleri',
  },
  {
    id: 'tf-13',
    category: 'inkilap',
    statement: 'Lozan Barış Antlaşması 24 Temmuz 1923 tarihinde imzalanmıştır.',
    isTrue: true,
    explanation: 'Doğru! Yeni Türk Devletinin bağımsızlığını uluslararası alanda tescil eden Lozan Antlaşması 24 Temmuz 1923’te imzalandı.',
    sourceRef: 'Türkiye Cumhuriyeti Tarihi',
  },
  {
    id: 'tf-14',
    category: 'inkilap',
    statement: 'Türk Medeni Kanunu 1926 yılında Fransa’dan örnek alınarak kabul edilmiştir.',
    isTrue: false,
    explanation: 'Yanlış! 1926 Türk Medeni Kanunu İsviçre Medeni Kanunu örnek alınarak kabul edilmiştir.',
    sourceRef: 'Atatürk İnkılapları',
  },
  {
    id: 'tf-15',
    category: 'guncel',
    statement: 'Birleşmiş Milletler Güvenlik Konseyinin 5 daimi üyesi ABD, Rusya, Çin, İngiltere ve Fransa’dır.',
    isTrue: true,
    explanation: 'Doğru! Bu 5 ülke (P5) BM Güvenlik Konseyinde veto yetkisine sahip daimi üyelerdir.',
    sourceRef: 'Uluslararası Kuruluşlar',
  },
  {
    id: 'tf-16',
    category: 'guncel',
    statement: 'Göbeklitepe arkeolojik alanı Gaziantep il sınırları içerisinde yer almaktadır.',
    isTrue: false,
    explanation: 'Yanlış! UNESCO Dünya Mirası Göbeklitepe, Şanlıurfa il sınırları içerisindedir.',
    sourceRef: 'UNESCO Türkiye Mirasları',
  },
  {
    id: 'tf-17',
    category: 'guncel',
    statement: 'İstiklal Marşımızın bestecisi Osman Zeki Üngör, şairi Mehmet Akif Ersoy’dur.',
    isTrue: true,
    explanation: 'Doğru! 12 Mart 1921’de kabul edilen İstiklal Marşının sözleri Mehmet Akif Ersoy’a, bugünkü bestesi Osman Zeki Üngör’e aittir.',
    sourceRef: 'Genel Kültür',
  },
  {
    id: 'tf-18',
    category: 'etik',
    statement: 'Kamu görevlileri görevleri sırasında edindikleri kişisel verileri kurum dışındaki yakınlarıyla paylaşabilir.',
    isTrue: false,
    explanation: 'Yanlış! 6698 sayılı KVKK ve 657 DMK sır saklama yükümlülüğü gereği gizli bilgi ve kişisel veriler asla paylaşılamaz.',
    sourceRef: 'KVKK & Kamu Etik Yönetmeliği',
  },
  {
    id: 'tf-19',
    category: 'etik',
    statement: 'Mülakat komisyonunda bilmediğiniz bir soru geldiğinde yanlış tahmin üretmek yerine dürüstçe bilmediğinizi ifade etmek daha doğrudur.',
    isTrue: true,
    explanation: 'Doğru! Komisyonlar dürüstlük ve soğukkanlılığı ölçer; "Şu an kesin hatırlamıyorum ancak araştırıp öğrenmek isterim" yanıtı puan kazandırır.',
    sourceRef: 'Komisyon Değerlendirme Kriteri',
  },
  {
    id: 'tf-20',
    category: 'etik',
    statement: 'Adliye zabıt katibi duruşma esnasında tutanağı yalnızca hakim onayladıktan sonra değiştirebilir.',
    isTrue: true,
    explanation: 'Doğru! Duruşma tutanağı yargılamanın resmi belgesidir; zabıt katibi kendi inisiyatifiyle tutanak içeriğini değiştiremez.',
    sourceRef: 'CMK / HMK Tutanak Esasları',
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'qz-1',
    category: 'dmk657',
    question: '657 sayılı DMK’ya göre bir memurun mazeretsiz ve kesintisiz kaç gün göreve gelmemesi memurluktan çekilmiş (müstafi) sayılmasına yol açar?',
    options: ['3 gün', '5 gün', '10 gün', '15 gün'],
    correctIndex: 2,
    explanation: '657 DMK md. 94 uyarınca mezuniyetsiz veya kurumunca kabul edilen mazereti olmaksızın kesintisiz 10 gün göreve gelmeyen memur çekilmiş sayılır.',
    sourceRef: '657 DMK md. 94',
  },
  {
    id: 'qz-2',
    category: 'dmk657',
    question: '657 sayılı Kanun’da yer alan "Aylıktan Kesme" disiplin cezasında memurun brüt aylığından hangi oranda kesinti yapılır?',
    options: ['1/50 – 1/20 arası', '1/30 – 1/8 arası', '1/10 – 1/4 arası', '1/2 oranında'],
    correctIndex: 1,
    explanation: 'Aylıktan kesme cezası, memurun brüt aylığından 1/30 ile 1/8 arasında kesinti yapılmasıdır.',
    sourceRef: '657 DMK md. 125/C',
  },
  {
    id: 'qz-3',
    category: 'anayasa',
    question: 'Aşağıdakilerden hangisi 1982 Anayasasında yer alan yüksek mahkemelerden biri DEĞİLDİR?',
    options: ['Anayasa Mahkemesi', 'Yargıtay', 'Sayıştay', 'Uyuşmazlık Mahkemesi'],
    correctIndex: 2,
    explanation: 'Sayıştay çok önemli bir yüksek denetim organıdır ancak Anayasa’nın "Yüksek Mahkemeler" başlığında (AYM, Yargıtay, Danıştay, Uyuşmazlık Mahkemesi) yer almaz.',
    sourceRef: '1982 Anayasası md. 146–160',
  },
  {
    id: 'qz-4',
    category: 'anayasa',
    question: 'İdare mahkemelerinde özel kanunlarında ayrı bir süre belirtilmedikçe genel dava açma süresi kaç gündür?',
    options: ['15 gün', '30 gün', '45 gün', '60 gün'],
    correctIndex: 3,
    explanation: '2577 sayılı İYUK md. 7 uyarınca genel dava açma süresi Danıştay ve İdare Mahkemelerinde 60, Vergi Mahkemelerinde 30 gündür.',
    sourceRef: '2577 İYUK md. 7',
  },
  {
    id: 'qz-5',
    category: 'anayasa',
    question: 'Türkiye Büyük Millet Meclisi (TBMM) toplam kaç milletvekilinden oluşur?',
    options: ['450', '550', '600', '650'],
    correctIndex: 2,
    explanation: '2017 Anayasa değişikliği ile TBMM üye tam sayısı 550’den 600’e çıkarılmıştır.',
    sourceRef: '1982 Anayasası md. 75',
  },
  {
    id: 'qz-6',
    category: 'inkilap',
    question: 'Cumhuriyetin ilanı hangi tarihte gerçekleşmiştir?',
    options: ['23 Nisan 1920', '30 Ağustos 1922', '29 Ekim 1923', '3 Mart 1924'],
    correctIndex: 2,
    explanation: '29 Ekim 1923 tarihinde Türkiye Büyük Millet Meclisinde yapılan anayasa değişikliğiyle Cumhuriyet ilan edildi.',
    sourceRef: 'İnkılap Tarihi',
  },
  {
    id: 'qz-7',
    category: 'inkilap',
    question: 'Tüm cemiyetlerin "Anadolu ve Rumeli Müdafaa-i Hukuk Cemiyeti" adı altında birleştirildiği kongre hangisidir?',
    options: ['Erzurum Kongresi', 'Sivas Kongresi', 'Balıkesir Kongresi', 'Alaşehir Kongresi'],
    correctIndex: 1,
    explanation: '4–11 Eylül 1919 tarihli Sivas Kongresi ulusal nitelikte olup tüm yararlı cemiyetleri tek çatı altında birleştirmiştir.',
    sourceRef: 'Sivas Kongresi',
  },
  {
    id: 'qz-8',
    category: 'inkilap',
    question: 'Aşağıdakilerden hangisi Atatürk’ün "Halkçılık" ilkesiyle doğrudan ilişkilidir?',
    options: ['Soyadı Kanunu’nun kabulü', 'Kabotaj Kanunu’nun kabulü', 'Teşvik-i Sanayi Kanunu', 'Halifeliğin kaldırılması'],
    correctIndex: 0,
    explanation: 'Soyadı Kanunu, toplumdaki unvan ve ayrıcalıkları kaldırarak kanun önünde eşitliği sağladığı için doğrudan Halkçılık ilkesiyle ilgilidir.',
    sourceRef: 'Atatürk İlkeleri',
  },
  {
    id: 'qz-9',
    category: 'guncel',
    question: 'Türkiye’nin uzaya giden ilk astronotu kimdir?',
    options: ['Tuva Cihangir Atasever', 'Alper Gezeravcı', 'Aziz Sancar', 'Cahit Arf'],
    correctIndex: 1,
    explanation: 'Alper Gezeravcı, Ocak 2024’te Uluslararası Uzay İstasyonuna giderek Türkiye’nin ilk astronotu olmuştur.',
    sourceRef: 'Güncel Genel Kültür',
  },
  {
    id: 'qz-10',
    category: 'guncel',
    question: 'Aşağıdaki UNESCO Dünya Mirası alanlarından hangisi Çorum ilimizde yer almaktadır?',
    options: ['Hattuşa (Hitit Başkenti)', 'Efes Antik Kenti', 'Nemrut Dağı', 'Ani Arkeolojik Alanı'],
    correctIndex: 0,
    explanation: 'Hitit İmparatorluğunun başkenti Hattuşa, Çorum’un Boğazkale ilçesinde yer alır.',
    sourceRef: 'UNESCO Türkiye',
  },
  {
    id: 'qz-11',
    category: 'etik',
    question: 'Kamu Görevlileri Etik Davranış İlkelerine göre aşağıdakilerden hangisi hediye alma yasağı kapsamındadır?',
    options: [
      'Kurum kütüphanesine bağışlanan kitap',
      'İş takibi yapan vatandaşın verdiği nakit/hediye çeki',
      'Halka açık konferansta dağıtılan broşür',
      'Resmi heyet değişiminde kuruma verilen plaket',
    ],
    correctIndex: 1,
    explanation: 'Göreviyle bağlantılı kişi veya kuruluşlardan çıkar, hediye çeki veya nakit kabul etmek kesinlikle yasaktır.',
    sourceRef: 'Kamu Etik Yönetmeliği md. 15',
  },
  {
    id: 'qz-12',
    category: 'etik',
    question: 'Adliye sözlü mülakatında "UYAP nedir ve zabıt katibi için önemi nedir?" sorusuna en güçlü yanıt hangisidir?',
    options: [
      'Sadece maaş hesaplama programıdır.',
      'Ulusal Yargı Ağı Bilişim Sistemidir; duruşma, tebligat ve dosya işlemlerinin hızlı, güvenli ve şeffaf yürütülmesini sağlar.',
      'Yalnızca avukatların kullandığı bir sohbet uygulamasıdır.',
      'Sadece vergi ödemeleri için kullanılır.',
    ],
    correctIndex: 1,
    explanation: 'UYAP (Ulusal Yargı Ağı Bilişim Sistemi), Adalet Bakanlığının tüm adli ve idari yargı süreçlerini dijitalleştiren temel bilişim altyapısıdır.',
    sourceRef: 'Adalet Bakanlığı Kurum Bilgisi',
  },
  {
    id: 'qz-13',
    category: 'dmk657',
    question: '657 DMK’ya göre aday memurluk süresi içinde aylıktan kesme veya kademe ilerlemesinin durdurulması cezası alan bir aday hakkında hangi işlem uygulanır?',
    options: [
      'Yalnızca uyarılır',
      'Disiplin amirinin teklifi ve atamaya yetkili amirin onayı ile ilişiği kesilir',
      'Başka bir ile sürgün edilir',
      'Maaşından %10 kesilerek devam eder',
    ],
    correctIndex: 1,
    explanation: '657 DMK md. 57 uyarınca adaylık süresi içinde aylıktan kesme veya kademe ilerlemesinin durdurulması cezası almış olanların ilişikleri kesilir.',
    sourceRef: '657 DMK md. 57',
  },
  {
    id: 'qz-14',
    category: 'anayasa',
    question: '1982 Anayasasına göre Cumhurbaşkanlığı görev süresi kaç yıldır ve bir kimse en fazla kaç defa seçilebilir?',
    options: ['4 yıl — En fazla 2 defa', '5 yıl — En fazla 2 defa', '5 yıl — Sınırsız', '7 yıl — En fazla 1 defa'],
    correctIndex: 1,
    explanation: 'Anayasa md. 101 uyarınca Cumhurbaşkanının görev süresi 5 yıldır ve bir kimse en fazla iki defa Cumhurbaşkanı seçilebilir.',
    sourceRef: '1982 Anayasası md. 101',
  },
  {
    id: 'qz-15',
    category: 'anayasa',
    question: 'TBMM’de kanun teklif etmeye kimler yetkilidir?',
    options: ['Yalnızca Cumhurbaşkanı', 'Bakanlar ve Valiler', 'Milletvekilleri', 'Anayasa Mahkemesi üyeleri'],
    correctIndex: 2,
    explanation: '2017 Anayasa değişikliği ile kanun teklif etme yetkisi yalnızca milletvekillerine aittir (bütçe kanunu hariç).',
    sourceRef: '1982 Anayasası md. 88',
  },
  {
    id: 'qz-16',
    category: 'inkilap',
    question: 'TBMM’nin açılış tarihi ve ilk meclis başkanı aşağıdakilerden hangisidir?',
    options: [
      '19 Mayıs 1919 — İsmet İnönü',
      '23 Nisan 1920 — Mustafa Kemal Atatürk',
      '29 Ekim 1923 — Fevzi Çakmak',
      '24 Temmuz 1923 — Kazım Karabekir',
    ],
    correctIndex: 1,
    explanation: 'Türkiye Büyük Millet Meclisi 23 Nisan 1920’de Ankara’da açılmış ve ilk başkanı Mustafa Kemal Atatürk seçilmiştir.',
    sourceRef: 'TBMM Tarihi',
  },
  {
    id: 'qz-17',
    category: 'guncel',
    question: 'Türk Devletleri Teşkilatı’nın (TDT) kurucu üyelerinden biri OLMAYAN ülke hangisidir?',
    options: ['Türkiye', 'Azerbaycan', 'Kazakistan', 'Yunanistan'],
    correctIndex: 3,
    explanation: '2009 Nahçıvan Anlaşması ile kurulan Türk Devletleri Teşkilatı’nın kurucu üyeleri Türkiye, Azerbaycan, Kazakistan ve Kırgızistan’dır.',
    sourceRef: 'Uluslararası Örgütler',
  },
  {
    id: 'qz-18',
    category: 'etik',
    question: 'Adalet Bakanlığı yazı işleri hizmetlerinde mahkeme kararlarının taraflara resmi olarak bildirilmesi işlemine ne ad verilir?',
    options: ['Müzekkere', 'Tebligat', 'İstinabe', 'Keşif'],
    correctIndex: 1,
    explanation: '7201 sayılı Tebligat Kanunu çerçevesinde yargısal işlemlerin ilgili kişilere usulüne uygun bildirilmesi tebligat (e-Tebligat/PTT) yoluyla yapılır.',
    sourceRef: '7201 Sayılı Tebligat Kanunu',
  },
];

export interface BulkExamDefinition {
  id: string;
  title: string;
  subtitle: string;
  questionCount: number;
  durationMinutes: number;
  isPro: boolean;
  categories: Array<Exclude<InterviewCategory, 'all'>>;
  mode: 'standard' | 'mistakes_only';
  badge: string;
}

export const BULK_EXAMS: BulkExamDefinition[] = [
  {
    id: 'free-mini-10',
    title: 'Kamu Mülakatı Karma Mini Deneme',
    subtitle: '5 kategoriden her açılışta karışık 10 soru • Açıklamalı karne',
    questionCount: 10,
    durationMinutes: 8,
    isPro: false,
    categories: ['anayasa', 'dmk657', 'inkilap', 'guncel', 'etik'],
    mode: 'standard',
    badge: '🆓 Ücretsiz',
  },
  {
    id: 'free-dmk-anayasa',
    title: '657 DMK & Anayasa Hızlı Sınavı',
    subtitle: 'Memuriyet mevzuatı ve anayasa temelleri • Karışık 12 soru',
    questionCount: 12,
    durationMinutes: 10,
    isPro: false,
    categories: ['anayasa', 'dmk657'],
    mode: 'standard',
    badge: '🆓 Ücretsiz',
  },
  {
    id: 'pro-adalet-full',
    title: 'Adalet Bakanlığı & Zabıt Katibi Tam Deneme',
    subtitle: 'Anayasa, 657 DMK, UYAP/Etik ve İnkılap • 18 soruluk gerçek simülasyon',
    questionCount: 18,
    durationMinutes: 15,
    isPro: true,
    categories: ['anayasa', 'dmk657', 'etik', 'inkilap'],
    mode: 'standard',
    badge: '👑 Baykuş Pro',
  },
  {
    id: 'pro-genel-maraton',
    title: 'Genel Kamu Komisyon Büyük Maratonu',
    subtitle: 'Tüm 5 kategoriden D/Y + 4 şıklı karma 24 soruluk kapsamlı sınav',
    questionCount: 24,
    durationMinutes: 20,
    isPro: true,
    categories: ['anayasa', 'dmk657', 'inkilap', 'guncel', 'etik'],
    mode: 'standard',
    badge: '👑 Baykuş Pro',
  },
  {
    id: 'pro-mistakes-exam',
    title: 'Hata Defterimden Özel Toplu Sınav',
    subtitle: 'Daha önce yanlış yaptığın sorulardan otomatik sınav kurar + tam çözüm verir',
    questionCount: 15,
    durationMinutes: 12,
    isPro: true,
    categories: ['anayasa', 'dmk657', 'inkilap', 'guncel', 'etik'],
    mode: 'mistakes_only',
    badge: '👑 Baykuş Pro',
  },
];

export function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const INTERVIEW_FLASHCARDS: InterviewFlashcard[] = [
  {
    id: 'fc-1',
    category: 'dmk657',
    question: '657 sayılı Kanun’da yer alan 5 disiplin cezasını hafiften ağıra doğru sayınız.',
    modelAnswer:
      '1) Uyarma\n2) Kınama\n3) Aylıktan Kesme (1/30 – 1/8)\n4) Kademe İlerlemesinin Durdurulması (1–3 yıl)\n5) Devlet Memurluğundan Çıkarma.',
    tip: 'Sıralamayı karıştırmadan sakin ve maddeli söylemek komisyonda doğrudan yüksek puan getirir.',
  },
  {
    id: 'fc-2',
    category: 'anayasa',
    question: 'Normlar Hiyerarşisi nedir? En üstten en alta sıralayınız.',
    modelAnswer:
      'Hukuk kurallarının altlık-üstlük ilişkisi içinde sıralanmasıdır; alt norm üst norma aykırı olamaz:\n1) Anayasa\n2) Kanun / Usulüne göre yürürlüğe konmuş Milletlerarası Antlaşmalar / Olağanüstü Hal CBK\n3) Cumhurbaşkanlığı Kararnamesi\n4) Yönetmelik\n5) Genelge, Yönerge ve Tebliğler.',
    tip: 'Örnek verirseniz (örn. "Bir yönetmelik kanuna aykırı olamaz") komisyon hakimiyetinizi fark eder.',
  },
  {
    id: 'fc-3',
    category: 'dmk657',
    question: '4/A kadrolu memur ile 4/B sözleşmeli personel arasındaki temel farklar nelerdir?',
    modelAnswer:
      '4/A kadrolu memurlar asli ve sürekli kamu hizmetlerinde kadro güvencesiyle çalışır. 4/B sözleşmeli personel ise yıllık yenilenen hizmet sözleşmesiyle çalışır; istifa halinde kural olarak 1 yıl yeniden 4/B alımlara başvuru kısıtı vardır ve 3 yıllık hizmet sonrası kadroya geçiş hakkı mevcuttur.',
    tip: 'Güncel 3+1 kadroya geçiş düzenlemesine kısaca değinmeniz artı puan sağlar.',
  },
  {
    id: 'fc-4',
    category: 'anayasa',
    question: 'İdari işlemin 5 unsuru nelerdir?',
    modelAnswer:
      '1) Yetki (Kimin yaptığı)\n2) Şekil (Usul ve yazılılık)\n3) Sebep (İşlemi doğuran hukuki/fiili olay)\n4) Konu (İşlemin doğurduğu hukuki sonuç)\n5) Maksat (Daima kamu yararı olmalıdır).',
    tip: 'Adliye, Valilik ve Bakanlık mülakatlarının en sık sorulan klasik idare hukuku sorusudur!',
  },
  {
    id: 'fc-5',
    category: 'inkilap',
    question: 'Atatürk’ün 6 temel ilkesini sayınız ve birini kısaca açıklayınız.',
    modelAnswer:
      'Cumhuriyetçilik, Milliyetçilik, Halkçılık, Devletçilik, Laiklik ve İnkılapçılık.\nÖrnek — Halkçılık: Hiçbir kişi, aile veya zümreye ayrıcalık tanınmaması, herkesin kanun önünde eşit kabul edilmesidir.',
    tip: 'Altı ilkeyi tek nefeste eksiksiz sayıp en hakim olduğunuz birini 1 cümleyle açın.',
  },
  {
    id: 'fc-6',
    category: 'etik',
    question: 'Komisyon: "Kendinizi kısaca tanıtır mısınız? Neden kamu görevlisi olmak istiyorsunuz?"',
    modelAnswer:
      '1) Eğitim ve temel yetkinliklerinizi 2 cümlede özetleyin (bölüm, klavye/bilgisayar/mevzuat becerileri).\n2) Kamu hizmeti motivasyonunu somutlaştırın: "Düzenli, mevzuata dayalı, vatandaşa doğrudan değer üreten ve kamu yararını merkeze alan bir kurumda uzun soluklu hizmet etmek istiyorum."',
    tip: '60 saniyeyi geçmeyin, göz teması kurun ve "iş garantisi/maaş için" gibi ifadelerden kesinlikle kaçının.',
  },
  {
    id: 'fc-7',
    category: 'etik',
    question: 'Komisyon: "Amiriniz kanuna aykırı bir emir verirse ne yaparsınız?" (Konusu Suç Olan / Olmayan Emir)',
    modelAnswer:
      '1982 Anayasası md. 137 gereği: Emir yönetmelik veya kanuna aykırıysa yerine getirmem ve aykırılığı amire bildiririm; amir emrinde ısrar eder ve yazılı olarak yenilerse emir yerine getirilir, sorumluluk amire aittir. Ancak emrin konusu SUÇ teşkil ediyorsa yazılı dahi olsa HİÇBİR SURETLE yerine getirilmez!',
    tip: 'Anayasa md. 137 "Kanunsuz Emir" cevabı komisyonların en sevdiği altın standart yanıttır!',
  },
  {
    id: 'fc-8',
    category: 'guncel',
    question: 'Türkiye’nin sınır komşuları hangileridir? En uzun ve en kısa kara sınırımız hangisidir?',
    modelAnswer:
      '8 kara komşumuz: Yunanistan, Bulgaristan, Gürcistan, Ermenistan, Nahçıvan (Azerbaycan), İran, Irak ve Suriye.\nEn uzun kara sınırımız Suriye (911 km), en kısa kara sınırımız ise Nahçıvan/Azerbaycan’dır (yaklaşık 18 km).',
    tip: 'Genel kültür ısınma turunda sıkça sorulur; Nahçıvan detayını unutmayın.',
  },
  {
    id: 'fc-9',
    category: 'dmk657',
    question: '657 DMK’ya göre memurlara tanınan mazeret izinleri nelerdir?',
    modelAnswer:
      '• Babalık izni: 10 gün\n• Evlilik izni (kendisi veya çocuğu): 7 gün\n• Ölüm izni (eş, çocuk, anne, baba, kardeş): 7 gün\n• Analık izni: Doğum öncesi 8 + doğum sonrası 8 = 16 hafta\n• Amir takdirine bağlı mazeret izni: Yılda 10 gün.',
    tip: 'Gün sayılarını net bilmek (7 gün evlilik/ölüm, 10 gün babalık) profesyonellik gösterir.',
  },
  {
    id: 'fc-10',
    category: 'anayasa',
    question: 'Kuvvetler Ayrılığı ilkesi nedir? Türkiye’de hangi organlar hangi yetkiyi kullanır?',
    modelAnswer:
      'Devlet iktidarının tek elde toplanmasını önlemek için yetkilerin üç bağımsız organa bölünmesidir:\n• Yasama: TBMM\n• Yürütme: Cumhurbaşkanı\n• Yargı: Bağımsız ve tarafsız mahkemeler.',
    tip: 'Anayasa md. 7, 8 ve 9’a atıf yapmanız cevabınızı güçlendirir.',
  },
];
