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

/**
 * YALNIZCA "Toplu Sınavlar" sekmesine özel, Doğru/Yanlış ve 4 Şıklı alıştırma havuzlarından
 * tamamen bağımsız, sıfır çakışmalı 32 özgün kamu mülakat & mevzuat deneme sorusu.
 */
export const BULK_EXAM_QUESTIONS: QuizQuestion[] = [
  // --- 657 DMK & İDARE MEVZUATI (8 soru) ---
  {
    id: 'ex-1',
    category: 'dmk657',
    question: '657 sayılı DMK’ya göre çekilmek (istifa) isteyen bir memur yerine atanan kişi gelene veya isteği kabul edilene kadar kural olarak en fazla kaç ay görevine devam etmek zorundadır?',
    options: ['15 gün', '1 ay', '2 ay', '3 ay'],
    correctIndex: 1,
    explanation: '657 DMK md. 94 gereğince çekilme isteği kabul edilmeden veya yerine atanan gelmeden görevini bırakamaz; ancak yerine gelen olmazsa 1 ay bekledikten sonra üstüne haber vererek görevini bırakabilir.',
    sourceRef: '657 DMK md. 94',
  },
  {
    id: 'ex-2',
    category: 'dmk657',
    question: 'Usulüne uygun olarak görevinden çekilen (istifa eden) bir 4/A devlet memuru kural olarak ne kadar süre geçmeden tekrar memuriyete dönemez?',
    options: ['3 ay', '6 ay', '1 yıl', '3 yıl'],
    correctIndex: 1,
    explanation: 'Usulüne uygun çekilen memurlar 6 ay, usulüne uymadan çekilenler 1 yıl, devir-teslim yapmadan ayrılanlar ise 3 yıl geçmeden yeniden memuriyete alınamaz.',
    sourceRef: '657 DMK md. 97',
  },
  {
    id: 'ex-3',
    category: 'dmk657',
    question: '657 sayılı DMK’ya göre uyarma ve kınama disiplin cezaları kaç yıl sonra özlük dosyasından silinmesi için atamaya yetkili amire başvurulabilir?',
    options: ['2 yıl', '3 yıl', '5 yıl', '10 yıl'],
    correctIndex: 2,
    explanation: '657 DMK md. 133 uyarınca uyarma ve kınama cezaları 5 yıl, aylıktan kesme ve kademe ilerlemesinin durdurulması cezaları ise 10 yıl sonra silinmesi için talep edilebilir.',
    sourceRef: '657 DMK md. 133',
  },
  {
    id: 'ex-4',
    category: 'dmk657',
    question: 'Devlet memurlarına savunma hakkı tanınmadan disiplin cezası verilemez. Savunma için memura tanınacak süre en az kaç gündür?',
    options: ['3 gün', '5 gün', '7 gün', '15 gün'],
    correctIndex: 2,
    explanation: '657 DMK md. 130 gereğince memura 7 günden az olmamak üzere verilen süre içinde savunma hakkı tanınmadan disiplin cezası verilemez.',
    sourceRef: '657 DMK md. 130',
  },
  {
    id: 'ex-5',
    category: 'dmk657',
    question: '657 DMK’ya göre aynı yerdeki bir göreve atanan memur, atama emrinin kendisine tebliğ gününü izleyen ne kadar süre içinde işe başlamak zorundadır?',
    options: ['Aynı gün', 'İzleyen iş günü', '7 gün içinde', '15 gün içinde'],
    correctIndex: 1,
    explanation: '657 DMK md. 62 uyarınca aynı yerdeki görevlere atananlar tebliği izleyen iş günü, başka yerdeki görevlere atananlar ise 15 gün içinde işe başlamak zorundadır.',
    sourceRef: '657 DMK md. 62',
  },
  {
    id: 'ex-6',
    category: 'dmk657',
    question: '5393 sayılı Belediye Kanunu’na göre belediyenin en üst karar organı aşağıdakilerden hangisidir?',
    options: ['Belediye Encümeni', 'Belediye Meclisi', 'İl Genel Meclisi', 'Belediye Zabıta Kurulu'],
    correctIndex: 1,
    explanation: '5393 sayılı Kanun md. 17 uyarınca belediye meclisi, belediyenin karar organıdır ve seçmenler tarafından doğrudan seçilen üyelerden oluşur.',
    sourceRef: '5393 Sayılı Belediye Kanunu md. 17',
  },
  {
    id: 'ex-7',
    category: 'dmk657',
    question: '4982 sayılı Bilgi Edinme Hakkı Kanunu’na göre kurumlar, bilgi edinme başvurularını kural olarak kaç iş günü içinde sonuçlandırmak zorundadır?',
    options: ['7 iş günü', '10 iş günü', '15 iş günü', '30 iş günü'],
    correctIndex: 2,
    explanation: '4982 sayılı Kanun md. 11 gereğince bilgi edinme başvuruları kural olarak 15 iş günü, başka bir birim/kurum görüşü gerekiyorsa en geç 30 iş günü içinde yanıtlanır.',
    sourceRef: '4982 Sayılı Kanun md. 11',
  },
  {
    id: 'ex-8',
    category: 'dmk657',
    question: '657 DMK’ya göre memurlara eşinin doğum yapması halinde verilen mazeret (babalık) izni kaç gündür?',
    options: ['5 gün', '7 gün', '10 gün', '14 gün'],
    correctIndex: 2,
    explanation: '657 DMK md. 104 gereğince memura eşinin doğum yapması halinde isteği üzerine 10 gün babalık izni verilir.',
    sourceRef: '657 DMK md. 104',
  },

  // --- ANAYASA & İDARE HUKUKU (7 soru) ---
  {
    id: 'ex-9',
    category: 'anayasa',
    question: '1982 Anayasasına göre olağanüstü hal (OHAL) ilanı yetkisi kime aittir ve süresi en fazla ne kadardır?',
    options: [
      'TBMM — En fazla 3 ay',
      'Cumhurbaşkanı — En fazla 6 ay',
      'İçişleri Bakanı — En fazla 2 ay',
      'Anayasa Mahkemesi — En fazla 1 yıl',
    ],
    correctIndex: 1,
    explanation: 'Anayasa md. 119 uyarınca Cumhurbaşkanı yurdun tamamında veya bir bölgesinde süresi 6 ayı geçmemek üzere olağanüstü hal ilan edebilir; ilan kararı TBMM onayına sunulur.',
    sourceRef: '1982 Anayasası md. 119',
  },
  {
    id: 'ex-10',
    category: 'anayasa',
    question: '1982 Anayasasına göre milletvekili seçilebilmek için gereken en düşük yaş sınırı kaçtır?',
    options: ['18', '21', '25', '30'],
    correctIndex: 0,
    explanation: '2017 Anayasa değişikliği ile milletvekili seçilme yaşı 25’ten 18’e indirilmiştir.',
    sourceRef: '1982 Anayasası md. 76',
  },
  {
    id: 'ex-11',
    category: 'anayasa',
    question: 'Anayasa Mahkemesi’ne bireysel başvuru hakkı Türkiye’de hangi yıl yapılan anayasa değişikliği ile getirilmiştir?',
    options: ['2001', '2007', '2010', '2017'],
    correctIndex: 2,
    explanation: 'Anayasa Mahkemesine bireysel başvuru hakkı 2010 Anayasa değişikliği ile kabul edilmiş ve 23 Eylül 2012’den itibaren fiilen uygulanmaya başlanmıştır.',
    sourceRef: '1982 Anayasası md. 148',
  },
  {
    id: 'ex-12',
    category: 'anayasa',
    question: '1982 Anayasasına göre TBMM’nin toplanabilmesi için gereken toplantı yeter sayısı üye tam sayısının kaçıdır?',
    options: ['En az 1/4’ü (150)', 'En az 1/3’ü (200)', 'Salt çoğunluk (301)', 'Nitelikli çoğunluk (360)'],
    correctIndex: 1,
    explanation: 'Anayasa md. 96 gereğince TBMM, yapacağı seçimler dahil bütün işlerinde üye tamsayısının en az üçte biri (200 milletvekili) ile toplanır.',
    sourceRef: '1982 Anayasası md. 96',
  },
  {
    id: 'ex-13',
    category: 'anayasa',
    question: 'Aşağıdakilerden hangisi 1982 Anayasası’nda yer alan "Siyasi Haklar ve Ödevler" bölümünde düzenlenmiştir?',
    options: ['Konut dokunulmazlığı', 'Eğitim ve öğrenim hakkı', 'Kamu hizmetlerine girme hakkı', 'Sosyal güvenlik hakkı'],
    correctIndex: 2,
    explanation: 'Türk vatandaşlığı, seçme-seçilme, siyasi parti, kamu hizmetlerine girme (md. 70), vergi ve dilekçe hakları Anayasa’da Siyasi Haklar ve Ödevler bölümündedir.',
    sourceRef: '1982 Anayasası md. 70',
  },
  {
    id: 'ex-14',
    category: 'anayasa',
    question: 'Adli ve idari yargı mercileri arasındaki görev ve hüküm uyuşmazlıklarını kesin olarak çözümlemeye yetkili yüksek mahkeme hangisidir?',
    options: ['Yargıtay', 'Danıştay', 'Uyuşmazlık Mahkemesi', 'Anayasa Mahkemesi'],
    correctIndex: 2,
    explanation: 'Anayasa md. 158 uyarınca Uyuşmazlık Mahkemesi, adli ve idari yargı mercileri arasındaki görev ve hüküm uyuşmazlıklarını kesin olarak çözer.',
    sourceRef: '1982 Anayasası md. 158',
  },
  {
    id: 'ex-15',
    category: 'anayasa',
    question: 'İdare hukukunda merkezi idarenin, belediye ve üniversite gibi yerinden yönetim kuruluşları üzerindeki hukuka uygunluk denetimine ne ad verilir?',
    options: ['Hiyerarşi yetkisi', 'İdari vesayet', 'Yetki devri', 'İmza devri'],
    correctIndex: 1,
    explanation: 'Aynı tüzel kişilik içinde üst-ast ilişkisi hiyerarşi; devlet tüzel kişiliği ile ayrı kamu tüzel kişileri (belediye, üniversite, baro) arasındaki kanuni denetim ise idari vesayettir.',
    sourceRef: '1982 Anayasası md. 127',
  },

  // --- İNKILAP TARİHİ (6 soru) ---
  {
    id: 'ex-16',
    category: 'inkilap',
    question: 'Milli Mücadele döneminde Doğu Cephesi’ni kapatan ve TBMM’nin uluslararası alanda imzaladığı ilk siyasi antlaşma hangisidir?',
    options: ['Moskova Antlaşması', 'Gümrü Antlaşması', 'Ankara Antlaşması', 'Kars Antlaşması'],
    correctIndex: 1,
    explanation: '3 Aralık 1920’de Ermenistan ile imzalanan Gümrü Antlaşması, TBMM’nin ilk askeri ve siyasi başarısıdır.',
    sourceRef: 'Kurtuluş Savaşı Cepheleri',
  },
  {
    id: 'ex-17',
    category: 'inkilap',
    question: 'Türkiye’nin Doğu sınırına kesin şeklini veren antlaşma aşağıdakilerden hangisidir?',
    options: ['Gümrü Antlaşması', 'Batum Antlaşması', 'Kars Antlaşması', 'Mudanya Ateşkesi'],
    correctIndex: 2,
    explanation: 'Sakarya Zaferi’nin ardından 13 Ekim 1921’de Kafkas Cumhuriyetleri ile imzalanan Kars Antlaşması ile Doğu sınırımız kesinlik kazanmıştır.',
    sourceRef: 'İnkılap Tarihi',
  },
  {
    id: 'ex-18',
    category: 'inkilap',
    question: 'Mustafa Kemal’e "Gazi" unvanı ve "Mareşal" rütbesi hangi savaşın ardından TBMM tarafından verilmiştir?',
    options: ['I. İnönü Savaşı', 'Sakarya Meydan Muharebesi', 'Büyük Taarruz', 'Çanakkale Savaşı'],
    correctIndex: 1,
    explanation: 'Sakarya Meydan Muharebesi’nin kazanılması üzerine 19 Eylül 1921’de TBMM tarafından Mustafa Kemal Paşa’ya Gazi unvanı ve Mareşal rütbesi verildi.',
    sourceRef: 'TBMM Tarihçesi',
  },
  {
    id: 'ex-19',
    category: 'inkilap',
    question: 'Türk karasularında yolcu ve yük taşıma hakkının yalnızca Türk gemilerine verilmesini sağlayan kanun hangisidir?',
    options: ['Tevhid-i Tedrisat Kanunu', 'Kabotaj Kanunu', 'Takrir-i Sükûn Kanunu', 'Aşar Vergisinin Kaldırılması'],
    correctIndex: 1,
    explanation: '1 Temmuz 1926’da yürürlüğe giren Kabotaj Kanunu ile Türk limanları arasında deniz taşımacılığı millîleştirilmiş ve Milliyetçilik ilkesi güçlendirilmiştir.',
    sourceRef: 'Atatürk İnkılapları',
  },
  {
    id: 'ex-20',
    category: 'inkilap',
    question: 'Türkiye’de kadınlara milletvekili seçme ve seçilme hakkı hangi yılda tanınmıştır?',
    options: ['1926', '1930', '1933', '1934'],
    correctIndex: 3,
    explanation: 'Türk kadınına 1930’da belediye, 1933’te muhtarlık ve 5 Aralık 1934’te milletvekili seçme ve seçilme hakkı tanınmıştır.',
    sourceRef: 'Cumhuriyet Tarihi',
  },
  {
    id: 'ex-21',
    category: 'inkilap',
    question: 'Boğazlar üzerindeki Türk egemenliğini tam olarak sağlayan uluslararası sözleşme hangisidir?',
    options: ['Lozan Antlaşması', 'Montrö Boğazlar Sözleşmesi', 'Balkan Antantı', 'Sadabat Paktı'],
    correctIndex: 1,
    explanation: '20 Temmuz 1936’da imzalanan Montrö Boğazlar Sözleşmesi ile Boğazlar Komisyonu kaldırılmış ve Boğazların savunma yetkisi tamamen Türkiye’ye geçmiştir.',
    sourceRef: 'Atatürk Dönemi Dış Politika',
  },

  // --- GENEL KÜLTÜR & GÜNCEL (6 soru) ---
  {
    id: 'ex-22',
    category: 'guncel',
    question: 'Türkiye’nin en yüksek dağı ve bulunduğu il/bölge aşağıdakilerden hangisidir?',
    options: [
      'Erciyes Dağı — Kayseri',
      'Ağrı Dağı — Ağrı/Iğdır (5.137 m)',
      'Kaçkar Dağı — Rize',
      'Uludağ — Bursa',
    ],
    correctIndex: 1,
    explanation: 'Ağrı Dağı, 5.137 metre yüksekliği ile Türkiye’nin ve Avrupa kıtasının en yüksek zirvesidir.',
    sourceRef: 'Türkiye Coğrafyası',
  },
  {
    id: 'ex-23',
    category: 'guncel',
    question: '2015 yılında Nobel Kimya Ödülü’nü kazanarak Türkiye’ye büyük gurur yaşatan bilim insanımız kimdir?',
    options: ['Cahit Arf', 'Aziz Sancar', 'Oktay Sinanoğlu', 'Fuat Sezgin'],
    correctIndex: 1,
    explanation: 'Prof. Dr. Aziz Sancar, DNA onarımı mekanizması üzerine çalışmalarıyla 2015 Nobel Kimya Ödülü’nü kazanmıştır.',
    sourceRef: 'Bilim ve Kültür',
  },
  {
    id: 'ex-24',
    category: 'guncel',
    question: 'Türkiye’nin doğup tamamı kendi sınırları içinde kalarak denize dökülen en uzun akarsuyu hangisidir?',
    options: ['Fırat Nehri', 'Kızılırmak', 'Sakarya Nehri', 'Yeşilırmak'],
    correctIndex: 1,
    explanation: 'Kızılırmak (1.355 km), Sivas’tan doğup Samsun Bafra’dan Karadeniz’e dökülen ve tamamı Türkiye sınırları içindeki en uzun nehirdir.',
    sourceRef: 'Türkiye Coğrafyası',
  },
  {
    id: 'ex-25',
    category: 'guncel',
    question: 'Türk edebiyatında ilk yerli roman kabul edilen "Taaşşuk-ı Talat ve Fitnat" adlı eserin yazarı kimdir?',
    options: ['Namık Kemal', 'Şemsettin Sami', 'Recaizade Mahmut Ekrem', 'Halit Ziya Uşaklıgil'],
    correctIndex: 1,
    explanation: 'Şemsettin Sami tarafından 1872’de yazılan Taaşşuk-ı Talat ve Fitnat, Türk edebiyatının ilk yerli romanı kabul edilir.',
    sourceRef: 'Türk Edebiyatı',
  },
  {
    id: 'ex-26',
    category: 'guncel',
    question: 'Türkiye’nin ilk millî ve yerli elektrikli otomobili olan Togg’un üretim kampüsü hangi ilimizdedir?',
    options: ['Kocaeli', 'Bursa (Gemlik)', 'Sakarya', 'Eskişehir'],
    correctIndex: 1,
    explanation: 'Togg Teknoloji Kampüsü, Bursa’nın Gemlik ilçesinde bulunmaktadır.',
    sourceRef: 'Güncel Genel Kültür',
  },
  {
    id: 'ex-27',
    category: 'guncel',
    question: 'UNESCO Dünya Mirası Listesi’nde yer alan "Efes Antik Kenti" hangi ilimiz sınırlarındadır?',
    options: ['Aydın', 'Muğla', 'İzmir', 'Antalya'],
    correctIndex: 2,
    explanation: 'Efes Antik Kenti, İzmir’in Selçuk ilçesinde yer almakta olup 2015 yılında UNESCO Dünya Mirası Listesi’ne dahil edilmiştir.',
    sourceRef: 'UNESCO Türkiye Mirasları',
  },

  // --- KOMİSYON, ETİK & KAMU İŞLEYİŞİ (5 soru) ---
  {
    id: 'ex-28',
    category: 'etik',
    question: 'Bir mahkemenin başka bir yerdeki mahkemeden tanık dinleme veya keşif gibi bir işlemi kendi adına yapmasını istemesine hukukta ne ad verilir?',
    options: ['Tebligat', 'İstinabe (Talimat)', 'Temyiz', 'Feragat'],
    correctIndex: 1,
    explanation: 'İstinabe (talimat), bir mahkemenin yargı çevresi dışında yapılması gereken bir yargısal işlemi o yer mahkemesinden talep etmesidir.',
    sourceRef: 'HMK & CMK Usul Bilgisi',
  },
  {
    id: 'ex-29',
    category: 'etik',
    question: '6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri işleme faaliyetlerinin hukuka uygunluğunu denetleyen bağımsız kurum hangisidir?',
    options: ['BTK', 'KVKK (Kişisel Verileri Koruma Kurumu)', 'RTÜK', 'BDDK'],
    correctIndex: 1,
    explanation: '6698 sayılı Kanun ile kurulan Kişisel Verileri Koruma Kurumu (KVKK), kişisel verilerin korunmasını denetler ve idari yaptırımları uygular.',
    sourceRef: '6698 Sayılı KVKK',
  },
  {
    id: 'ex-30',
    category: 'etik',
    question: 'Resmî Yazışmalarda Uygulanacak Usul ve Esaslar Hakkında Yönetmelik’e göre bir resmî yazıda üst makama hitap edilirken imza bölümünden önceki arz/rica ifadesi nasıl yazılır?',
    options: [
      'Rica ederim',
      'Arz ederim',
      'Saygılarımla rica ederim',
      'Emrederim',
    ],
    correctIndex: 1,
    explanation: 'Üst makama ve aynı düzeydeki makamlara "Arz ederim", ast makamlara "Rica ederim", hem üst hem ast makamlara birlikte dağıtımlı yazılarda "Arz ve rica ederim" kullanılır.',
    sourceRef: 'Resmî Yazışma Yönetmeliği md. 18',
  },
  {
    id: 'ex-31',
    category: 'etik',
    question: '5018 sayılı Kamu Mali Yönetimi ve Kontrol Kanunu’nun temel hedeflerinden biri aşağıdakilerden hangisidir?',
    options: [
      'Kamu kaynaklarının etkili, ekonomik ve verimli kullanılması ile hesap verebilirliğin sağlanması',
      'Yalnızca özel şirketlerin vergi oranlarını belirlemek',
      'Belediye seçim takvimini düzenlemek',
      'Sadece merkez bankası faiz kararlarını açıklamak',
    ],
    correctIndex: 0,
    explanation: '5018 sayılı Kanun, kamu kaynaklarının etkili, ekonomik ve verimli kullanımını, mali saydamlığı ve hesap verme sorumluluğunu esas alır.',
    sourceRef: '5018 Sayılı Kanun md. 1',
  },
  {
    id: 'ex-32',
    category: 'etik',
    question: 'Kamu kurumlarında görev yapan bir personel, vatandaşların bilgi ve şikâyet başvurularını ilettiği Cumhurbaşkanlığı İletişim Merkezi’nin (CİMER) yasal dayanağı olan temel hak hangisidir?',
    options: [
      'Toplantı ve gösteri yürüyüşü hakkı',
      'Dilekçe ve bilgi edinme hakkı',
      'Mülkiyet hakkı',
      'Yerleşme ve seyahat hürriyeti',
    ],
    correctIndex: 1,
    explanation: 'CİMER, 1982 Anayasası md. 74’te güvence altına alınan dilekçe ve bilgi edinme hakkının dijital ortamda kullanılmasını sağlar.',
    sourceRef: '1982 Anayasası md. 74',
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
