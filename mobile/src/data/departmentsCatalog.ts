// YÖK Atlas (Lisans & Önlisans) ve MEB (Genel Liseler + Mesleki ve Teknik Anadolu Liseleri) tam bölüm kataloğu
// Resmi ÖSYM KPSS Nitelik Kodları (2xxx Ortaöğretim, 3xxx Önlisans, 4xxx Lisans) ile eşlenmiştir.
import { EducationLevel } from '../types';

export interface DepartmentOption {
  id: string;
  code: string;
  name: string;
  edu: EducationLevel;
  source: 'YÖK' | 'MEB';
  category?: string;
}

export const DEPARTMENT_CATALOG_COUNTS = {
  lisans: 375,
  onlisans: 255,
  ortaogretim: 84,
  total: 714,
} as const;

export const FULL_DEPARTMENT_OPTIONS: DepartmentOption[] = [
  {
    "id": "lisans-4001-genel",
    "code": "4001",
    "name": "Diğer / Herhangi Bir Lisans Programı (4001)",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-1",
    "code": "4001",
    "name": "Abaza Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-2",
    "code": "4573",
    "name": "Acil Yardım ve Afet Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-3",
    "code": "4001",
    "name": "Adli Bilimler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-4",
    "code": "4531",
    "name": "Adli Bilişim Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-5",
    "code": "4001",
    "name": "Ağaç İşleri Endüstri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-6",
    "code": "4001",
    "name": "Aile ve Tüketici Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-7",
    "code": "4001",
    "name": "Aktüerya Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-8",
    "code": "4001",
    "name": "Alman Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-9",
    "code": "4001",
    "name": "Almanca Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-10",
    "code": "4001",
    "name": "Almanca Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-11",
    "code": "4001",
    "name": "Amerikan Kültürü ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-12",
    "code": "4299",
    "name": "Antrenörlük Eğitimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-13",
    "code": "4001",
    "name": "Antropoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-14",
    "code": "4001",
    "name": "Arap Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-15",
    "code": "4001",
    "name": "Arapça Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-16",
    "code": "4001",
    "name": "Arapça Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-17",
    "code": "4163",
    "name": "Arkeoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-18",
    "code": "4001",
    "name": "Arkeoloji ve Sanat Tarihi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-19",
    "code": "4001",
    "name": "Arnavut Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-20",
    "code": "4001",
    "name": "Astronomi ve Uzay Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-21",
    "code": "4001",
    "name": "Ayakkabı Tasarımı ve Üretimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-22",
    "code": "4001",
    "name": "Azerbaycan Türkçesi ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-23",
    "code": "4845",
    "name": "Bahçe Bitkileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-24",
    "code": "4001",
    "name": "Balıkçılık Teknolojisi Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-25",
    "code": "4001",
    "name": "Bankacılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-26",
    "code": "4463",
    "name": "Bankacılık ve Finans",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-27",
    "code": "4463",
    "name": "Bankacılık ve Sigortacılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-28",
    "code": "4001",
    "name": "Basım Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-29",
    "code": "4001",
    "name": "Basın ve Yayın",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-30",
    "code": "4001",
    "name": "Batı Dilleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-31",
    "code": "4299",
    "name": "Beden Eğitimi ve Spor Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-32",
    "code": "4571",
    "name": "Beslenme ve Diyetetik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-33",
    "code": "4001",
    "name": "Bilgi Güvenliği Teknolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-34",
    "code": "4009",
    "name": "Bilgi ve Belge Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-35",
    "code": "4531",
    "name": "Bilgisayar Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-36",
    "code": "4001",
    "name": "Bilgisayar Bilimleri ve Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-37",
    "code": "4531",
    "name": "Bilgisayar Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-38",
    "code": "4001",
    "name": "Bilgisayar Teknolojisi ve Bilişim Sistemleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-39",
    "code": "4001",
    "name": "Bilgisayar ve Öğretim Teknolojileri Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-40",
    "code": "4001",
    "name": "Bilim Tarihi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-41",
    "code": "4531",
    "name": "Bilişim Sistemleri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-42",
    "code": "4001",
    "name": "Bilişim Sistemleri ve Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-43",
    "code": "4845",
    "name": "Bitki Koruma",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-44",
    "code": "4001",
    "name": "Bitkisel Üretim ve Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-45",
    "code": "4001",
    "name": "Biyokimya",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-46",
    "code": "4561",
    "name": "Biyoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-47",
    "code": "4001",
    "name": "Biyoloji Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-48",
    "code": "4615",
    "name": "Biyomedikal Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-49",
    "code": "4001",
    "name": "Biyomühendislik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-50",
    "code": "4001",
    "name": "Biyosistem Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-51",
    "code": "4001",
    "name": "Biyoteknoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-52",
    "code": "4001",
    "name": "Boşnak Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-53",
    "code": "4001",
    "name": "Bulgar Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-54",
    "code": "4001",
    "name": "Bulgarca Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-55",
    "code": "4001",
    "name": "Cevher Hazırlama Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-56",
    "code": "4107",
    "name": "Coğrafya",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-57",
    "code": "4001",
    "name": "Coğrafya Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-58",
    "code": "4001",
    "name": "Çağdaş Türk Lehçeleri ve Edebiyatları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-59",
    "code": "4001",
    "name": "Çağdaş Yunan Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-60",
    "code": "4425",
    "name": "Çalışma Ekonomisi ve Endüstri İlişkileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-61",
    "code": "4001",
    "name": "Çerkez Dili ve Kültürü",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-62",
    "code": "4001",
    "name": "Çeviribilimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-63",
    "code": "4677",
    "name": "Çevre Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-64",
    "code": "4001",
    "name": "Çin Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-65",
    "code": "4001",
    "name": "Çince Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-66",
    "code": "4001",
    "name": "Çizgi Film ve Animasyon",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-67",
    "code": "4148",
    "name": "Çocuk Gelişimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-68",
    "code": "4649",
    "name": "Deniz Ulaştırma İşletme Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-69",
    "code": "4001",
    "name": "Denizcilik İşletmeleri Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-70",
    "code": "4001",
    "name": "Deri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-71",
    "code": "4001",
    "name": "Dijital Oyun Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-72",
    "code": "4589",
    "name": "Dil ve Konuşma Terapisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-73",
    "code": "4001",
    "name": "Dilbilimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-74",
    "code": "4597",
    "name": "Diş Hekimliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-75",
    "code": "4001",
    "name": "Doğu Dilleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-76",
    "code": "4001",
    "name": "E-Ticaret",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-77",
    "code": "4603",
    "name": "Ebelik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-78",
    "code": "4585",
    "name": "Eczacılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-79",
    "code": "4001",
    "name": "Egzersiz ve Spor Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-80",
    "code": "4477",
    "name": "Ekonometri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-81",
    "code": "4421",
    "name": "Ekonomi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-82",
    "code": "4421",
    "name": "Ekonomi ve Finans",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-83",
    "code": "4001",
    "name": "El Sanatları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-84",
    "code": "4611",
    "name": "Elektrik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-85",
    "code": "4611",
    "name": "Elektrik-Elektronik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-86",
    "code": "4611",
    "name": "Elektronik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-87",
    "code": "4001",
    "name": "Elektronik Ticaret ve Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-88",
    "code": "4611",
    "name": "Elektronik ve Haberleşme Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-89",
    "code": "4001",
    "name": "Emlak ve Emlak Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-90",
    "code": "4703",
    "name": "Endüstri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-91",
    "code": "4001",
    "name": "Endüstri Yönetimi Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-92",
    "code": "4001",
    "name": "Endüstriyel Tasarım",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-93",
    "code": "4001",
    "name": "Endüstriyel Tasarım Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-94",
    "code": "4001",
    "name": "Enerji Bilimi ve Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-95",
    "code": "4639",
    "name": "Enerji Sistemleri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-96",
    "code": "4001",
    "name": "Enerji Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-97",
    "code": "4588",
    "name": "Ergoterapi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-98",
    "code": "4001",
    "name": "Ermeni Dili ve Kültürü",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-99",
    "code": "4001",
    "name": "Eski Yunan Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-100",
    "code": "4001",
    "name": "Fars Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-101",
    "code": "4001",
    "name": "Farsça Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-102",
    "code": "4119",
    "name": "Felsefe",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-103",
    "code": "4001",
    "name": "Felsefe Grubu Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-104",
    "code": "4511",
    "name": "Fen Bilgisi Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-105",
    "code": "4001",
    "name": "Film Tasarımı ve Yazarlığı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-106",
    "code": "4001",
    "name": "Film Tasarımı ve Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-107",
    "code": "4001",
    "name": "Film Tasarımı ve Yönetmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-108",
    "code": "4463",
    "name": "Finans ve Bankacılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-109",
    "code": "4515",
    "name": "Fizik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-110",
    "code": "4001",
    "name": "Fizik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-111",
    "code": "4001",
    "name": "Fizik Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-112",
    "code": "4587",
    "name": "Fizyoterapi ve Rehabilitasyon",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-113",
    "code": "4001",
    "name": "Fotoğraf",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-114",
    "code": "4001",
    "name": "Fotoğraf ve Video",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-115",
    "code": "4001",
    "name": "Fotonik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-116",
    "code": "4001",
    "name": "Fransız Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-117",
    "code": "4001",
    "name": "Fransızca Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-118",
    "code": "4001",
    "name": "Fransızca Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-119",
    "code": "4355",
    "name": "Gastronomi ve Mutfak Sanatları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-120",
    "code": "4001",
    "name": "Gayrimenkul Geliştirme ve Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-121",
    "code": "4211",
    "name": "Gazetecilik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-122",
    "code": "4001",
    "name": "Geleneksel Türk Sanatları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-123",
    "code": "4647",
    "name": "Gemi İnşaatı ve Gemi Makineleri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-124",
    "code": "4648",
    "name": "Gemi Makineleri İşletme Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-125",
    "code": "4001",
    "name": "Gemi ve Deniz Teknolojisi Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-126",
    "code": "4001",
    "name": "Gemi ve Yat Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-127",
    "code": "4001",
    "name": "Genetik ve Biyomühendislik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-128",
    "code": "4001",
    "name": "Gerontoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-129",
    "code": "4621",
    "name": "Gıda Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-130",
    "code": "4001",
    "name": "Gıda Teknolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-131",
    "code": "4001",
    "name": "Girişimcilik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-132",
    "code": "4001",
    "name": "Görsel İletişim Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-133",
    "code": "4001",
    "name": "Görsel Sanatlar",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-134",
    "code": "4001",
    "name": "Görsel Sanatlar ve İletişim Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-135",
    "code": "4001",
    "name": "Grafik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-136",
    "code": "4001",
    "name": "Grafik Sanatlar",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-137",
    "code": "4001",
    "name": "Grafik Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-138",
    "code": "4001",
    "name": "Gümrük İşletme",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-139",
    "code": "4001",
    "name": "Gürcü Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-140",
    "code": "4001",
    "name": "Halkbilimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-141",
    "code": "4001",
    "name": "Halkla İlişkiler ve Pazarlama İletişimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-142",
    "code": "4001",
    "name": "Halkla İlişkiler ve Reklamcılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-143",
    "code": "4211",
    "name": "Halkla İlişkiler ve Tanıtım",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-144",
    "code": "4689",
    "name": "Harita Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-145",
    "code": "4001",
    "name": "Havacılık Elektrik ve Elektroniği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-146",
    "code": "4645",
    "name": "Havacılık ve Uzay Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-147",
    "code": "4473",
    "name": "Havacılık Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-148",
    "code": "4001",
    "name": "Hayvansal Üretim ve Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-149",
    "code": "4605",
    "name": "Hemşirelik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-150",
    "code": "4001",
    "name": "Hidrojeoloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-151",
    "code": "4001",
    "name": "Hindoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-152",
    "code": "4001",
    "name": "Hititoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-153",
    "code": "4419",
    "name": "Hukuk",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-154",
    "code": "4001",
    "name": "Hungaroloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-155",
    "code": "4001",
    "name": "İbrani Dili ve Kültürü",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-156",
    "code": "4749",
    "name": "İç Mimarlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-157",
    "code": "4749",
    "name": "İç Mimarlık ve Çevre Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-158",
    "code": "4001",
    "name": "İç Mimarlık ve Mobilya Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-159",
    "code": "4001",
    "name": "İklim Bilimi ve Meteoroloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-160",
    "code": "4001",
    "name": "İktisadi ve İdari Bilimler (Diğer)",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-161",
    "code": "4001",
    "name": "İktisadi ve İdari Bilimler Programları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-162",
    "code": "4421",
    "name": "İktisat",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-163",
    "code": "4187",
    "name": "İlahiyat",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-164",
    "code": "4211",
    "name": "İletişim",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-165",
    "code": "4211",
    "name": "İletişim Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-166",
    "code": "4001",
    "name": "İletişim Sanatları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-167",
    "code": "4001",
    "name": "İletişim Tasarımı ve Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-168",
    "code": "4001",
    "name": "İletişim ve Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-169",
    "code": "4509",
    "name": "İlköğretim Matematik Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-170",
    "code": "4639",
    "name": "İmalat Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-171",
    "code": "4001",
    "name": "İngiliz Dilbilimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-172",
    "code": "4001",
    "name": "İngiliz Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-173",
    "code": "4001",
    "name": "İngilizce Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-174",
    "code": "4045",
    "name": "İngilizce Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-175",
    "code": "4001",
    "name": "İngilizce Öğretmenliği-Elt",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-176",
    "code": "4001",
    "name": "İngilizce, Fransızca Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-177",
    "code": "4001",
    "name": "İnsan Kaynakları Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-178",
    "code": "4669",
    "name": "İnşaat Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-179",
    "code": "4001",
    "name": "İslam Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-180",
    "code": "4001",
    "name": "İslam İktisadı ve Finans",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-181",
    "code": "4187",
    "name": "İslami İlimler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-182",
    "code": "4001",
    "name": "İspanyol Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-183",
    "code": "4503",
    "name": "İstatistik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-184",
    "code": "4001",
    "name": "İstatistik ve Bilgisayar Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-185",
    "code": "4001",
    "name": "İş Sağlığı ve Güvenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-186",
    "code": "4431",
    "name": "İşletme",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-187",
    "code": "4431",
    "name": "İşletme Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-188",
    "code": "4001",
    "name": "İtalyan Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-189",
    "code": "4001",
    "name": "Japon Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-190",
    "code": "4001",
    "name": "Japonca Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-191",
    "code": "4001",
    "name": "Japonca Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-192",
    "code": "4535",
    "name": "Jeofizik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-193",
    "code": "4533",
    "name": "Jeoloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-194",
    "code": "4429",
    "name": "Kamu Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-195",
    "code": "4001",
    "name": "Kanatlı Hayvan Yetiştiriciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-196",
    "code": "4001",
    "name": "Karşılaştırmalı Edebiyat",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-197",
    "code": "4001",
    "name": "Kentsel Tasarım ve Peyzaj Mimarlığı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-198",
    "code": "4525",
    "name": "Kimya",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-199",
    "code": "4651",
    "name": "Kimya Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-200",
    "code": "4001",
    "name": "Kimya Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-201",
    "code": "4001",
    "name": "Kimya-Biyoloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-202",
    "code": "4001",
    "name": "Klasik Arkeoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-203",
    "code": "4611",
    "name": "Kontrol ve Otomasyon Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-204",
    "code": "4001",
    "name": "Kore Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-205",
    "code": "4001",
    "name": "Kurgu, Ses ve Görüntü Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-206",
    "code": "4001",
    "name": "Kuyumculuk ve Mücevher Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-207",
    "code": "4001",
    "name": "Kültür Varlıklarını Koruma ve Onarım",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-208",
    "code": "4001",
    "name": "Kültür ve İletişim Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-209",
    "code": "4001",
    "name": "Küresel Siyaset ve Uluslararası İlişkiler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-210",
    "code": "4001",
    "name": "Kürt Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-211",
    "code": "4001",
    "name": "Latin Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-212",
    "code": "4001",
    "name": "Leh Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-213",
    "code": "4001",
    "name": "Lojistik Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-214",
    "code": "4715",
    "name": "Maden Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-215",
    "code": "4639",
    "name": "Makine Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-216",
    "code": "4459",
    "name": "Maliye",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-217",
    "code": "4691",
    "name": "Malzeme Bilimi ve Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-218",
    "code": "4001",
    "name": "Malzeme Bilimi ve Nanoteknoloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-219",
    "code": "4001",
    "name": "Malzeme Bilimi ve Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-220",
    "code": "4507",
    "name": "Matematik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-221",
    "code": "4001",
    "name": "Matematik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-222",
    "code": "4001",
    "name": "Matematik Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-223",
    "code": "4001",
    "name": "Matematik ve Bilgisayar Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-224",
    "code": "4001",
    "name": "Medya ve Görsel Sanatlar",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-225",
    "code": "4001",
    "name": "Medya ve İletişim",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-226",
    "code": "4639",
    "name": "Mekatronik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-227",
    "code": "4691",
    "name": "Metalurji ve Malzeme Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-228",
    "code": "4001",
    "name": "Meteoroloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-229",
    "code": "4747",
    "name": "Mimarlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-230",
    "code": "4001",
    "name": "Moda Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-231",
    "code": "4561",
    "name": "Moleküler Biyoloji ve Genetik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-232",
    "code": "4001",
    "name": "Moleküler Biyoteknoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-233",
    "code": "4001",
    "name": "Muhasebe ve Finans Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-234",
    "code": "4001",
    "name": "Mühendislik Programları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-235",
    "code": "4001",
    "name": "Mühendislik ve Doğa Bilimleri Programları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-236",
    "code": "4001",
    "name": "Mütercim-Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-237",
    "code": "4001",
    "name": "Müzecilik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-238",
    "code": "4001",
    "name": "Nanobilim ve Nanoteknoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-239",
    "code": "4001",
    "name": "Nanoteknoloji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-240",
    "code": "4001",
    "name": "Nükleer Enerji Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-241",
    "code": "4591",
    "name": "Odyoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-242",
    "code": "4149",
    "name": "Okul Öncesi Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-243",
    "code": "4001",
    "name": "Optik ve Akustik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-244",
    "code": "4001",
    "name": "Organik Tarım İşletmeciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-245",
    "code": "4827",
    "name": "Orman Endüstrisi Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-246",
    "code": "4825",
    "name": "Orman Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-247",
    "code": "4001",
    "name": "Ortez ve Protez",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-248",
    "code": "4001",
    "name": "Otel Yöneticiliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-249",
    "code": "4639",
    "name": "Otomotiv Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-250",
    "code": "4001",
    "name": "Öğretmenlik (Diğer Branşlar)",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-251",
    "code": "4151",
    "name": "Özel Eğitim Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-252",
    "code": "4001",
    "name": "Pazarlama",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-253",
    "code": "4001",
    "name": "Perfüzyon",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-254",
    "code": "4001",
    "name": "Petrol ve Doğalgaz Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-255",
    "code": "4751",
    "name": "Peyzaj Mimarlığı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-256",
    "code": "4001",
    "name": "Pilotaj",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-257",
    "code": "4001",
    "name": "Polimer Malzeme Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-258",
    "code": "4001",
    "name": "Politika ve Ekonomi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-259",
    "code": "4001",
    "name": "Protohistorya ve Ön Asya Arkeolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-260",
    "code": "4131",
    "name": "Psikoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-261",
    "code": "4001",
    "name": "Psikolojik Danışmanlık ve Rehberlik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-262",
    "code": "4001",
    "name": "Psikolojik Danışmanlık ve Rehberlik Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-263",
    "code": "4211",
    "name": "Radyo, Televizyon ve Sinema",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-264",
    "code": "4001",
    "name": "Raylı Sistemler Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-265",
    "code": "4129",
    "name": "Rehberlik ve Psikolojik Danışmanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-266",
    "code": "4001",
    "name": "Reklam Tasarımı ve İletişimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-267",
    "code": "4001",
    "name": "Reklamcılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-268",
    "code": "4001",
    "name": "Rekreasyon",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-269",
    "code": "4001",
    "name": "Rekreasyon Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-270",
    "code": "4001",
    "name": "Robotik ve Otonom Sistemler Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-271",
    "code": "4001",
    "name": "Rus Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-272",
    "code": "4001",
    "name": "Rus Dili ve Edebiyatı Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-273",
    "code": "4001",
    "name": "Rusça Mütercim ve Tercümanlık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-274",
    "code": "4469",
    "name": "Sağlık Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-275",
    "code": "4167",
    "name": "Sanat Tarihi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-276",
    "code": "4001",
    "name": "Sanat ve Kültür Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-277",
    "code": "4001",
    "name": "Sanat ve Sosyal Bilimler Programları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-278",
    "code": "4001",
    "name": "Sermaye Piyasası",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-279",
    "code": "4001",
    "name": "Seyahat İşletmeciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-280",
    "code": "4001",
    "name": "Seyahat İşletmeciliği ve Turizm Rehberliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-281",
    "code": "4005",
    "name": "Sınıf Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-282",
    "code": "4001",
    "name": "Siber Güvenlik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-283",
    "code": "4001",
    "name": "Sigortacılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-284",
    "code": "4001",
    "name": "Sigortacılık ve Aktüerya Bilimleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-285",
    "code": "4463",
    "name": "Sigortacılık ve Risk Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-286",
    "code": "4001",
    "name": "Sigortacılık ve Sosyal Güvenlik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-287",
    "code": "4001",
    "name": "Sinema ve Dijital Medya",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-288",
    "code": "4001",
    "name": "Sinema ve Televizyon",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-289",
    "code": "4001",
    "name": "Sinoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-290",
    "code": "4001",
    "name": "Siyasal Bilimler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-291",
    "code": "4429",
    "name": "Siyaset Bilimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-292",
    "code": "4429",
    "name": "Siyaset Bilimi ve Kamu Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-293",
    "code": "4426",
    "name": "Siyaset Bilimi ve Uluslararası İlişkiler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-294",
    "code": "4101",
    "name": "Sosyal Bilgiler Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-295",
    "code": "4125",
    "name": "Sosyal Hizmet",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-296",
    "code": "4177",
    "name": "Sosyoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-297",
    "code": "4299",
    "name": "Spor Yöneticiliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-298",
    "code": "4001",
    "name": "Su Bilimleri ve Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-299",
    "code": "4001",
    "name": "Su Ürünleri Endüstrisi Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-300",
    "code": "4855",
    "name": "Su Ürünleri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-301",
    "code": "4001",
    "name": "Sümeroloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-302",
    "code": "4001",
    "name": "Süryani Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-303",
    "code": "4001",
    "name": "Süt Teknolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-304",
    "code": "4729",
    "name": "Şehir ve Bölge Planlama",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-305",
    "code": "4001",
    "name": "Takı Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-306",
    "code": "4001",
    "name": "Takı Tasarımı ve İmalatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-307",
    "code": "4001",
    "name": "Tapu Kadastro",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-308",
    "code": "4845",
    "name": "Tarım Ekonomisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-309",
    "code": "4845",
    "name": "Tarım Makineleri ve Teknolojileri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-310",
    "code": "4001",
    "name": "Tarım Ticareti ve İşletmeciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-311",
    "code": "4001",
    "name": "Tarımsal Biyoteknoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-312",
    "code": "4001",
    "name": "Tarımsal Genetik Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-313",
    "code": "4845",
    "name": "Tarımsal Yapılar ve Sulama",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-314",
    "code": "4099",
    "name": "Tarih",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-315",
    "code": "4001",
    "name": "Tarih Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-316",
    "code": "4001",
    "name": "Tarih Öncesi Arkeolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-317",
    "code": "4845",
    "name": "Tarla Bitkileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-318",
    "code": "4001",
    "name": "Teknoloji ve Bilgi Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-319",
    "code": "4695",
    "name": "Tekstil Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-320",
    "code": "4001",
    "name": "Tekstil Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-321",
    "code": "4001",
    "name": "Tekstil ve Moda Tasarımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-322",
    "code": "4001",
    "name": "Televizyon Haberciliği ve Programcılığı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-323",
    "code": "4599",
    "name": "Tıp",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-324",
    "code": "4001",
    "name": "Tiyatro Eleştirmenliği ve Dramaturji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-325",
    "code": "4001",
    "name": "Tohum Bilimi ve Teknolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-326",
    "code": "4845",
    "name": "Toprak Bilimi ve Bitki Besleme",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-327",
    "code": "4355",
    "name": "Turizm İşletmeciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-328",
    "code": "4001",
    "name": "Turizm Rehberliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-329",
    "code": "4001",
    "name": "Turizm ve Otel İşletmeciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-330",
    "code": "4011",
    "name": "Türk Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-331",
    "code": "4001",
    "name": "Türk Dili ve Edebiyatı Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-332",
    "code": "4001",
    "name": "Türk Halkbilimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-333",
    "code": "4001",
    "name": "Türk İslam Arkeolojisi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-334",
    "code": "4013",
    "name": "Türkçe Öğretmenliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-335",
    "code": "4001",
    "name": "Türkoloji",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-336",
    "code": "4001",
    "name": "Tütün Eksperliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-337",
    "code": "4001",
    "name": "Uçak Bakım ve Onarım",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-338",
    "code": "4001",
    "name": "Uçak Elektrik ve Elektroniği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-339",
    "code": "4001",
    "name": "Uçak Gövde ve Motor Bakımı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-340",
    "code": "4645",
    "name": "Uçak Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-341",
    "code": "4001",
    "name": "Ukrayna Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-342",
    "code": "4001",
    "name": "Uluslararası Ekonomi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-343",
    "code": "4001",
    "name": "Uluslararası Finans",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-344",
    "code": "4001",
    "name": "Uluslararası Finans ve Bankacılık",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-345",
    "code": "4001",
    "name": "Uluslararası Girişimcilik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-346",
    "code": "4426",
    "name": "Uluslararası İlişkiler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-347",
    "code": "4001",
    "name": "Uluslararası İşletme Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-348",
    "code": "4001",
    "name": "Uluslararası Ticaret",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-349",
    "code": "4001",
    "name": "Uluslararası Ticaret ve Finans",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-350",
    "code": "4471",
    "name": "Uluslararası Ticaret ve Finansman",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-351",
    "code": "4471",
    "name": "Uluslararası Ticaret ve İşletmecilik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-352",
    "code": "4471",
    "name": "Uluslararası Ticaret ve Lojistik",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-353",
    "code": "4001",
    "name": "Urdu Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-354",
    "code": "4001",
    "name": "Uzay Bilimleri ve Teknolojileri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-355",
    "code": "4001",
    "name": "Uzay Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-356",
    "code": "4001",
    "name": "Veri Bilimi ve Analitiği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-357",
    "code": "4001",
    "name": "Veteriner",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-358",
    "code": "4001",
    "name": "Yaban Hayatı Ekolojisi ve Yönetimi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-359",
    "code": "4531",
    "name": "Yapay Zeka Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-360",
    "code": "4001",
    "name": "Yapay Zeka ve Makine Öğrenmesi",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-361",
    "code": "4531",
    "name": "Yapay Zeka ve Veri Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-362",
    "code": "4001",
    "name": "Yazılım Geliştirme",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-363",
    "code": "4531",
    "name": "Yazılım Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-364",
    "code": "4001",
    "name": "Yeni Medya",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-365",
    "code": "4001",
    "name": "Yeni Medya ve İletişim",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-366",
    "code": "4001",
    "name": "Yerel Yönetimler",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-367",
    "code": "4001",
    "name": "Yiyecek ve İçecek İşletmeciliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-368",
    "code": "4431",
    "name": "Yönetim Bilimleri Programları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-369",
    "code": "4415",
    "name": "Yönetim Bilişim Sistemleri",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-370",
    "code": "4001",
    "name": "Yunan Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-371",
    "code": "4001",
    "name": "Zaza Dili ve Edebiyatı",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-372",
    "code": "4001",
    "name": "Ziraat Mühendisliği",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-373",
    "code": "4845",
    "name": "Ziraat Mühendisliği Programları",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "lisans-374",
    "code": "4845",
    "name": "Zootekni",
    "edu": "lisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-3001-genel",
    "code": "3001",
    "name": "Diğer / Herhangi Bir Önlisans Programı (3001)",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-1",
    "code": "3006",
    "name": "Acil Durum ve Afet Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-2",
    "code": "3001",
    "name": "Açık Deniz Sondaj Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-3",
    "code": "3001",
    "name": "Açık Deniz Tabanı Uygulamaları Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-4",
    "code": "3003",
    "name": "Adalet",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-5",
    "code": "3001",
    "name": "Adalet (AÖF)",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-6",
    "code": "3011",
    "name": "Ağız ve Diş Sağlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-7",
    "code": "3001",
    "name": "Alternatif Enerji Kaynakları Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-8",
    "code": "3001",
    "name": "Ambalaj Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-9",
    "code": "3025",
    "name": "Ameliyathane Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-10",
    "code": "3007",
    "name": "Anestezi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-11",
    "code": "3001",
    "name": "Arıcılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-12",
    "code": "3249",
    "name": "Arka-Yüz Yazılım Geliştirme",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-13",
    "code": "3205",
    "name": "Aşçılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-14",
    "code": "3001",
    "name": "Atçılık ve Antrenörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-15",
    "code": "3001",
    "name": "Atık Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-16",
    "code": "3001",
    "name": "Avcılık ve Yaban Hayatı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-17",
    "code": "3001",
    "name": "Ayakkabı Tasarım ve Üretimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-18",
    "code": "3001",
    "name": "Bağcılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-19",
    "code": "3001",
    "name": "Bağcılık ve Bağ Ürünleri Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-20",
    "code": "3001",
    "name": "Bahçe Tarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-21",
    "code": "3163",
    "name": "Bankacılık ve Sigortacılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-22",
    "code": "3197",
    "name": "Basım ve Yayım Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-23",
    "code": "3001",
    "name": "Bıçakçılık ve El Aletleri Üretim Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-24",
    "code": "3001",
    "name": "Bilgi Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-25",
    "code": "3001",
    "name": "Bilgisayar Destekli Tasarım ve Animasyon",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-26",
    "code": "3249",
    "name": "Bilgisayar Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-27",
    "code": "3249",
    "name": "Bilgisayar Programcılığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-28",
    "code": "3249",
    "name": "Bilgisayar Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-29",
    "code": "3248",
    "name": "Bilişim Güvenliği Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-30",
    "code": "3001",
    "name": "Bitki Koruma",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-31",
    "code": "3001",
    "name": "Biyokimya",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-32",
    "code": "3287",
    "name": "Biyomedikal Cihaz Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-33",
    "code": "3001",
    "name": "Boya Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-34",
    "code": "3001",
    "name": "Bulut Bilişim Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-35",
    "code": "3179",
    "name": "Büro Yönetimi ve Yönetici Asistanlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-36",
    "code": "3249",
    "name": "Büyük Veri Analistliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-37",
    "code": "3004",
    "name": "Ceza İnfaz ve Güvenlik Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-38",
    "code": "3001",
    "name": "CNC Programlama ve Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-39",
    "code": "3255",
    "name": "Coğrafi Bilgi Sistemleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-40",
    "code": "3178",
    "name": "Çağrı Merkezi Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-41",
    "code": "3001",
    "name": "Çay Tarımı ve İşleme Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-42",
    "code": "3001",
    "name": "Çevre Koruma ve Kontrol",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-43",
    "code": "3049",
    "name": "Çevre Sağlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-44",
    "code": "3001",
    "name": "Çevre Temizliği ve Denetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-45",
    "code": "3001",
    "name": "Çim Alan Tesisi ve Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-46",
    "code": "3001",
    "name": "Çini Sanatı ve Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-47",
    "code": "3063",
    "name": "Çocuk Gelişimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-48",
    "code": "3065",
    "name": "Çocuk Koruma ve Bakım Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-49",
    "code": "3001",
    "name": "Çok Boyutlu Modelleme ve Animasyon",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-50",
    "code": "3001",
    "name": "Deniz Brokerliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-51",
    "code": "3001",
    "name": "Deniz Ulaştırma ve İşletme",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-52",
    "code": "3001",
    "name": "Deniz ve Liman İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-53",
    "code": "3001",
    "name": "Deri Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-54",
    "code": "3001",
    "name": "Dezenfeksiyon, Sterilizasyon ve Antisepsi Teknikerliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-55",
    "code": "3165",
    "name": "Dış Ticaret",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-56",
    "code": "3001",
    "name": "Dijital Dönüşüm Elektroniği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-57",
    "code": "3001",
    "name": "Dijital Fabrika Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-58",
    "code": "3013",
    "name": "Diş Protez Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-59",
    "code": "3015",
    "name": "Diyaliz",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-60",
    "code": "3001",
    "name": "Doğal Yapı Taşları Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-61",
    "code": "3001",
    "name": "Doğalgaz ve Tesisatı Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-62",
    "code": "3001",
    "name": "Döküm",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-63",
    "code": "3001",
    "name": "E-Ticaret ve Pazarlama",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-64",
    "code": "3019",
    "name": "Eczane Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-65",
    "code": "3293",
    "name": "Elektrik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-66",
    "code": "3295",
    "name": "Elektrik Enerjisi Üretim, İletim ve Dağıtımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-67",
    "code": "3001",
    "name": "Elektrikli Cihaz Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-68",
    "code": "3299",
    "name": "Elektronik Haberleşme Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-69",
    "code": "3297",
    "name": "Elektronik Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-70",
    "code": "3021",
    "name": "Elektronörofizyoloji",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-71",
    "code": "3167",
    "name": "Emlak Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-72",
    "code": "3001",
    "name": "Endüstri Ürünleri Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-73",
    "code": "3001",
    "name": "Endüstriyel Cam ve Seramik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-74",
    "code": "3001",
    "name": "Endüstriyel Hammaddeler İşleme Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-75",
    "code": "3001",
    "name": "Endüstriyel Kalıpçılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-76",
    "code": "3001",
    "name": "Enerji Tesisleri İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-77",
    "code": "3067",
    "name": "Engelli Bakımı ve Rehabilitasyon",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-78",
    "code": "3001",
    "name": "Engelliler İçin Gölge Öğreticilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-79",
    "code": "3001",
    "name": "Eser Koruma",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-80",
    "code": "3001",
    "name": "Et ve Ürünleri Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-81",
    "code": "3001",
    "name": "Ev İdaresi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-82",
    "code": "3051",
    "name": "Evde Hasta Bakımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-83",
    "code": "3001",
    "name": "Fındık Eksperliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-84",
    "code": "3001",
    "name": "Fidan Yetiştiriciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-85",
    "code": "3023",
    "name": "Fizyoterapi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-86",
    "code": "3193",
    "name": "Fotoğrafçılık ve Kameramanlık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-87",
    "code": "3001",
    "name": "Geleneksel El Sanatları",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-88",
    "code": "3001",
    "name": "Geleneksel Tekstillerin Korunması ve Restorasyonu",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-89",
    "code": "3001",
    "name": "Gemi İnşaatı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-90",
    "code": "3001",
    "name": "Gemi Makineleri İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-91",
    "code": "3001",
    "name": "Geoteknik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-92",
    "code": "3355",
    "name": "Gıda Kalite Kontrolü ve Analizi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-93",
    "code": "3355",
    "name": "Gıda Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-94",
    "code": "3001",
    "name": "Giyim Üretim Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-95",
    "code": "3001",
    "name": "Görsel İletişim",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-96",
    "code": "3195",
    "name": "Grafik Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-97",
    "code": "3001",
    "name": "Halıcılık ve Kilimcilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-98",
    "code": "3183",
    "name": "Halkla İlişkiler ve Tanıtım",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-99",
    "code": "3389",
    "name": "Harita ve Kadastro",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-100",
    "code": "3001",
    "name": "Hasta Bakımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-101",
    "code": "3001",
    "name": "Hava Aracı İmalat Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-102",
    "code": "3001",
    "name": "Hava Lojistiği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-103",
    "code": "3001",
    "name": "Hibrid ve Elektrikli Taşıtlar Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-104",
    "code": "3189",
    "name": "Hukuk Büro Yönetimi ve Sekreterliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-105",
    "code": "3373",
    "name": "İç Mekan Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-106",
    "code": "3323",
    "name": "İklimlendirme ve Soğutma Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-107",
    "code": "3001",
    "name": "İkram Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-108",
    "code": "3071",
    "name": "İlahiyat",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-109",
    "code": "3001",
    "name": "İlahiyat (Önlisans / AÖF)",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-110",
    "code": "3005",
    "name": "İlk ve Acil Yardım",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-111",
    "code": "3001",
    "name": "İmalat Yürütme Sistemleri Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-112",
    "code": "3181",
    "name": "İnsan Kaynakları Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-113",
    "code": "3001",
    "name": "İnsansız Araç Teknikerliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-114",
    "code": "3337",
    "name": "İnsansız Hava Aracı Teknolojisi ve Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-115",
    "code": "3366",
    "name": "İnşaat Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-116",
    "code": "3249",
    "name": "İnternet ve Ağ Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-117",
    "code": "3001",
    "name": "İslami İlimler",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-118",
    "code": "3329",
    "name": "İş Makineleri Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-119",
    "code": "3387",
    "name": "İş Sağlığı ve Güvenliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-120",
    "code": "3001",
    "name": "İş ve Uğraşı Terapisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-121",
    "code": "3175",
    "name": "İşletme Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-122",
    "code": "3001",
    "name": "Kaynak Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-123",
    "code": "3001",
    "name": "Kenevir Dokumacılığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-124",
    "code": "3349",
    "name": "Kimya Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-125",
    "code": "3301",
    "name": "Kontrol ve Otomasyon Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-126",
    "code": "3001",
    "name": "Kooperatifçilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-127",
    "code": "3001",
    "name": "Kozmetik Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-128",
    "code": "3001",
    "name": "Kurumsal Bilişim Uzmanlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-129",
    "code": "3001",
    "name": "Kuyumculuk ve Takı Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-130",
    "code": "3001",
    "name": "Kültürel Miras ve Turizm",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-131",
    "code": "3001",
    "name": "Kümes Hayvanları Yetiştiriciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-132",
    "code": "3055",
    "name": "Laborant ve Veteriner Sağlık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-133",
    "code": "3001",
    "name": "Laboratuvar Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-134",
    "code": "3185",
    "name": "Lojistik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-135",
    "code": "3001",
    "name": "Madencilik Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-136",
    "code": "3003",
    "name": "Mahkeme Büro Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-137",
    "code": "3319",
    "name": "Makine",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-138",
    "code": "3001",
    "name": "Makine Resim ve Konstrüksiyonu",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-139",
    "code": "3171",
    "name": "Maliye",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-140",
    "code": "3001",
    "name": "Mantarcılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-141",
    "code": "3001",
    "name": "Marina ve Yat İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-142",
    "code": "3001",
    "name": "Marka İletişimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-143",
    "code": "3001",
    "name": "Medya ve İletişim",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-144",
    "code": "3315",
    "name": "Mekatronik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-145",
    "code": "3001",
    "name": "Menkul Kıymetler ve Sermaye Piyasası",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-146",
    "code": "3001",
    "name": "Mermer Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-147",
    "code": "3001",
    "name": "Metalurji",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-148",
    "code": "3001",
    "name": "Meyve ve Sebze İşleme Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-149",
    "code": "3001",
    "name": "Mimari Dekoratif Sanatlar",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-150",
    "code": "3371",
    "name": "Mimari Restorasyon",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-151",
    "code": "3249",
    "name": "Mobil Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-152",
    "code": "3001",
    "name": "Mobilya ve Dekorasyon",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-153",
    "code": "3001",
    "name": "Moda Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-154",
    "code": "3001",
    "name": "Moda Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-155",
    "code": "3173",
    "name": "Muhasebe ve Vergi Uygulamaları",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-156",
    "code": "3397",
    "name": "Nüfus ve Vatandaşlık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-157",
    "code": "3001",
    "name": "Nükleer Teknoloji ve Radyasyon Güvenliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-158",
    "code": "3001",
    "name": "Nükleer Tıp Teknikleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-159",
    "code": "3029",
    "name": "Odyometri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-160",
    "code": "3031",
    "name": "Optisyenlik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-161",
    "code": "3001",
    "name": "Organik Tarım",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-162",
    "code": "3363",
    "name": "Ormancılık ve Orman Ürünleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-163",
    "code": "3033",
    "name": "Ortopedik Protez ve Ortez",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-164",
    "code": "3001",
    "name": "Otobüs Kaptanlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-165",
    "code": "3001",
    "name": "Otomotiv Gövde ve Yüzey İşlem Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-166",
    "code": "3327",
    "name": "Otomotiv Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-167",
    "code": "3001",
    "name": "Otonom Sistemler Teknikerliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-168",
    "code": "3001",
    "name": "Otopsi Yardımcılığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-169",
    "code": "3001",
    "name": "Oyun Geliştirme ve Programlama",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-170",
    "code": "3249",
    "name": "Ön-Yüz Yazılım Geliştirme",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-171",
    "code": "3392",
    "name": "Özel Güvenlik ve Koruma",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-172",
    "code": "3001",
    "name": "Pastacılık ve Ekmekçilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-173",
    "code": "3035",
    "name": "Patoloji Laboratuvar Teknikleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-174",
    "code": "3001",
    "name": "Pazarlama",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-175",
    "code": "3001",
    "name": "Perakende Satış ve Mağaza Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-176",
    "code": "3001",
    "name": "Peyzaj ve Süs Bitkileri Yetiştiriciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-177",
    "code": "3001",
    "name": "Podoloji",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-178",
    "code": "3001",
    "name": "Polimer Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-179",
    "code": "3001",
    "name": "Posta Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-180",
    "code": "3191",
    "name": "Radyo ve Televizyon Programcılığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-181",
    "code": "3001",
    "name": "Radyo ve Televizyon Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-182",
    "code": "3039",
    "name": "Radyoterapi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-183",
    "code": "3001",
    "name": "Rafineri ve Petro-Kimya Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-184",
    "code": "3339",
    "name": "Raylı Sistemler Elektrik ve Elektronik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-185",
    "code": "3339",
    "name": "Raylı Sistemler İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-186",
    "code": "3339",
    "name": "Raylı Sistemler Makine Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-187",
    "code": "3339",
    "name": "Raylı Sistemler Makinistliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-188",
    "code": "3339",
    "name": "Raylı Sistemler Yol Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-189",
    "code": "3001",
    "name": "Reklamcılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-190",
    "code": "3001",
    "name": "Robotik ve Yapay Zekâ",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-191",
    "code": "3001",
    "name": "Saç Bakımı ve Güzellik Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-192",
    "code": "3001",
    "name": "Sağlık Bilgi Sistemleri Teknikerliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-193",
    "code": "3177",
    "name": "Sağlık Kurumları İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-194",
    "code": "3001",
    "name": "Sağlık Turizmi İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-195",
    "code": "3001",
    "name": "Sahne Işık ve Ses Teknolojileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-196",
    "code": "3001",
    "name": "Sahne ve Dekor Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-197",
    "code": "3001",
    "name": "Sanal ve Artırılmış Gerçeklik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-198",
    "code": "3001",
    "name": "Seracılık",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-199",
    "code": "3001",
    "name": "Seramik ve Cam Tasarımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-200",
    "code": "3001",
    "name": "Siber Güvenlik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-201",
    "code": "3248",
    "name": "Siber Güvenlik Analistliği ve Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-202",
    "code": "3001",
    "name": "Silah Sanayi Teknikerliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-203",
    "code": "3217",
    "name": "Sivil Hava Ulaştırma İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-204",
    "code": "3215",
    "name": "Sivil Havacılık Kabin Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-205",
    "code": "3391",
    "name": "Sivil Savunma ve İtfaiyecilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-206",
    "code": "3001",
    "name": "Sondaj Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-207",
    "code": "3172",
    "name": "Sosyal Güvenlik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-208",
    "code": "3069",
    "name": "Sosyal Hizmetler",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-209",
    "code": "3001",
    "name": "Sosyal Medya Yöneticiliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-210",
    "code": "3221",
    "name": "Spor Yönetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-211",
    "code": "3001",
    "name": "Su Altı Kaynak Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-212",
    "code": "3001",
    "name": "Su Altı Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-213",
    "code": "3001",
    "name": "Su Ürünleri İşleme Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-214",
    "code": "3001",
    "name": "Sulama Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-215",
    "code": "3001",
    "name": "Süt ve Besi Hayvancılığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-216",
    "code": "3001",
    "name": "Süt ve Ürünleri Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-217",
    "code": "3001",
    "name": "Şarap Üretim Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-218",
    "code": "3001",
    "name": "Tahribatsız Muayene",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-219",
    "code": "3395",
    "name": "Tapu ve Kadastro",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-220",
    "code": "3001",
    "name": "Tarım Makineleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-221",
    "code": "3001",
    "name": "Tarım Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-222",
    "code": "3361",
    "name": "Tarımsal İşletmecilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-223",
    "code": "3001",
    "name": "Tarla Bitkileri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-224",
    "code": "3001",
    "name": "Tekstil Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-225",
    "code": "3001",
    "name": "Tekstil ve Halı Makineleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-226",
    "code": "3047",
    "name": "Tıbbi Dokümantasyon ve Sekreterlik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-227",
    "code": "3037",
    "name": "Tıbbi Görüntüleme Teknikleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-228",
    "code": "3045",
    "name": "Tıbbi Laboratuvar Teknikleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-229",
    "code": "3001",
    "name": "Tıbbi Tanıtım ve Pazarlama",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-230",
    "code": "3001",
    "name": "Tıbbi ve Aromatik Bitkiler",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-231",
    "code": "3001",
    "name": "Tohumculuk Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-232",
    "code": "3001",
    "name": "Turist Rehberliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-233",
    "code": "3001",
    "name": "Turizm Animasyonu",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-234",
    "code": "3201",
    "name": "Turizm ve Otel İşletmeciliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-235",
    "code": "3203",
    "name": "Turizm ve Seyahat Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-236",
    "code": "3335",
    "name": "Uçak Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-237",
    "code": "3001",
    "name": "Uçuş Harekat Yöneticiliği",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-238",
    "code": "3001",
    "name": "Ulaştırma ve Trafik Hizmetleri",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-239",
    "code": "3001",
    "name": "Un ve Unlu Mamuller Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-240",
    "code": "3001",
    "name": "Uygulamalı İngilizce Çevirmenlik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-241",
    "code": "3001",
    "name": "Uygulamalı İspanyolca Çevirmenlik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-242",
    "code": "3001",
    "name": "Üretimde Kalite Kontrol",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-243",
    "code": "3249",
    "name": "Web Tasarımı ve Kodlama",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-244",
    "code": "3001",
    "name": "Yağ Endüstrisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-245",
    "code": "3001",
    "name": "Yapay Zekâ Operatörlüğü",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-246",
    "code": "3368",
    "name": "Yapı Denetimi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-247",
    "code": "3001",
    "name": "Yapı Ressamlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-248",
    "code": "3001",
    "name": "Yapı Tesisat Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-249",
    "code": "3001",
    "name": "Yapı Yalıtım Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-250",
    "code": "3053",
    "name": "Yaşlı Bakımı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-251",
    "code": "3001",
    "name": "Yat Kaptanlığı",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-252",
    "code": "3001",
    "name": "Yeni Medya ve Gazetecilik",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-253",
    "code": "3187",
    "name": "Yerel Yönetimler",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "onlisans-254",
    "code": "3001",
    "name": "Zeytincilik ve Zeytin İşleme Teknolojisi",
    "edu": "onlisans",
    "source": "YÖK"
  },
  {
    "id": "lise-1",
    "code": "2001",
    "name": "Anadolu Lisesi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-2",
    "code": "2001",
    "name": "Fen Lisesi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-3",
    "code": "2001",
    "name": "Sosyal Bilimler Lisesi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-4",
    "code": "2001",
    "name": "Anadolu İmam Hatip Lisesi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "İmam Hatip"
  },
  {
    "id": "lise-5",
    "code": "2001",
    "name": "İmam Hatip Lisesi (İHL)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "İmam Hatip"
  },
  {
    "id": "lise-6",
    "code": "2001",
    "name": "Düz Lise / Genel Lise",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-7",
    "code": "2001",
    "name": "Açık Öğretim Lisesi (AÖL)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Açık Lise"
  },
  {
    "id": "lise-8",
    "code": "2001",
    "name": "Mesleki Açık Öğretim Lisesi (MAÖL)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Açık Lise"
  },
  {
    "id": "lise-9",
    "code": "2001",
    "name": "Çok Programlı Anadolu Lisesi (ÇPAL)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-10",
    "code": "2001",
    "name": "Güzel Sanatlar Lisesi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Özel Yetenek"
  },
  {
    "id": "lise-11",
    "code": "2001",
    "name": "Spor Lisesi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Özel Yetenek"
  },
  {
    "id": "lise-12",
    "code": "2001",
    "name": "Özel Lise / Kolej",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-13",
    "code": "2001",
    "name": "Askeri Lise / Polis Koleji (Mezun)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-14",
    "code": "2001",
    "name": "Anadolu Öğretmen Lisesi (Mezun)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-15",
    "code": "2001",
    "name": "Yabancı Dil Ağırlıklı Lise (Süper Lise)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel Lise"
  },
  {
    "id": "lise-16",
    "code": "2003",
    "name": "Meslek Lisesi — Adalet (Zabıt Kâtipliği / İnfaz ve Koruma)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-17",
    "code": "2023",
    "name": "Meslek Lisesi — Bilişim Teknolojileri (Yazılım Geliştirme)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-18",
    "code": "2023",
    "name": "Meslek Lisesi — Bilişim Teknolojileri (Ağ İşletmenliği ve Siber Güvenlik)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-19",
    "code": "2023",
    "name": "Meslek Lisesi — Bilişim Teknolojileri (Web Programcılığı / Veri Tabanı)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-20",
    "code": "2027",
    "name": "Meslek Lisesi — Büro Yönetimi ve Yönetici Asistanlığı",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-21",
    "code": "2029",
    "name": "Meslek Lisesi — Çocuk Gelişimi ve Eğitimi (Erken Çocukluk / Özel Eğitim)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-22",
    "code": "2033",
    "name": "Meslek Lisesi — Elektrik-Elektronik Teknolojisi (Elektrik Tesisatları ve Dağıtımı)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-23",
    "code": "2033",
    "name": "Meslek Lisesi — Elektrik-Elektronik Teknolojisi (Elektronik ve Haberleşme)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-24",
    "code": "2033",
    "name": "Meslek Lisesi — Elektrik-Elektronik Teknolojisi (Endüstriyel Bakım Onarım / Asansör)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-25",
    "code": "2033",
    "name": "Meslek Lisesi — Elektrik-Elektronik Teknolojisi (Savunma Elektronik Sistemleri)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-26",
    "code": "2037",
    "name": "Meslek Lisesi — Endüstriyel Otomasyon Teknolojileri (Mekatronik)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-27",
    "code": "2045",
    "name": "Meslek Lisesi — Gıda Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-28",
    "code": "2049",
    "name": "Meslek Lisesi — Grafik ve Fotoğraf",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-29",
    "code": "2051",
    "name": "Meslek Lisesi — Harita-Tapu-Kadastro (Harita Kadastro / Tapu)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-30",
    "code": "2053",
    "name": "Meslek Lisesi — Hasta ve Yaşlı Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-31",
    "code": "2057",
    "name": "Meslek Lisesi — Hayvan Yetiştiriciliği ve Sağlığı (Veteriner Sağlık)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-32",
    "code": "2061",
    "name": "Meslek Lisesi — İnşaat Teknolojisi (Yapı Teknolojisi / Yapı Teknik Ressamlığı)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-33",
    "code": "2063",
    "name": "Meslek Lisesi — İtfaiyecilik ve Yangın Güvenliği",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-34",
    "code": "2065",
    "name": "Meslek Lisesi — Kimya Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-35",
    "code": "2067",
    "name": "Meslek Lisesi — Konaklama ve Seyahat Hizmetleri (Turizm Lisesi)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-36",
    "code": "2071",
    "name": "Meslek Lisesi — Laboratuvar Hizmetleri (Tıbbi / Tarım / Kimya Laboratuvar)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-37",
    "code": "2073",
    "name": "Meslek Lisesi — Makine ve Tasarım Teknolojisi (CNC / Bilgisayarlı Makine İmalatı)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-38",
    "code": "2077",
    "name": "Meslek Lisesi — Metal Teknolojisi (Kaynakçılık / Çelik Konstrüksiyon)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-39",
    "code": "2079",
    "name": "Meslek Lisesi — Metalürji Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-40",
    "code": "2081",
    "name": "Meslek Lisesi — Mobilya ve İç Mekân Tasarımı",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-41",
    "code": "2083",
    "name": "Meslek Lisesi — Moda Tasarım Teknolojileri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-42",
    "code": "2085",
    "name": "Meslek Lisesi — Motorlu Araçlar Teknolojisi (Otomotiv / Motor / İş Makineleri)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-43",
    "code": "2087",
    "name": "Meslek Lisesi — Muhasebe ve Finansman (Ticaret Meslek Lisesi)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-44",
    "code": "2093",
    "name": "Meslek Lisesi — Pazarlama ve Perakende (Sigortacılık / Emlak / Satış)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-45",
    "code": "2097",
    "name": "Meslek Lisesi — Radyo-Televizyon",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-46",
    "code": "2098",
    "name": "Meslek Lisesi — Gazetecilik",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-47",
    "code": "2099",
    "name": "Meslek Lisesi — Halkla İlişkiler ve Organizasyon Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-48",
    "code": "2101",
    "name": "Meslek Lisesi — Raylı Sistemler Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-49",
    "code": "2103",
    "name": "Sağlık Meslek Lisesi — Hemşire Yardımcılığı / Hemşirelik",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-50",
    "code": "2105",
    "name": "Sağlık Meslek Lisesi — Ebe Yardımcılığı / Ebelik",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-51",
    "code": "2107",
    "name": "Sağlık Meslek Lisesi — Sağlık Bakım Teknisyenliği",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-52",
    "code": "2109",
    "name": "Sağlık Meslek Lisesi — Acil Sağlık Hizmetleri (ATT / Acil Tıp Teknisyeni)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-53",
    "code": "2111",
    "name": "Sağlık Meslek Lisesi — Anestezi ve Reanimasyon",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-54",
    "code": "2113",
    "name": "Sağlık Meslek Lisesi — Radyoloji / Tıbbi Görüntüleme",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-55",
    "code": "2114",
    "name": "Sağlık Meslek Lisesi — Tıbbi Sekreterlik / Sağlık Hizmetleri Sekreterliği",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-56",
    "code": "2115",
    "name": "Sağlık Meslek Lisesi — Çevre Sağlığı / Diş Protez / Ortopedik Protez",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Sağlık Meslek"
  },
  {
    "id": "lise-57",
    "code": "2117",
    "name": "Meslek Lisesi — Biyomedikal Cihaz Teknolojileri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-58",
    "code": "2119",
    "name": "Meslek Lisesi — Denizcilik (Güverte / Gemi Makineleri / Gemi Elektroniği)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-59",
    "code": "2121",
    "name": "Meslek Lisesi — Gemi Yapımı (Gemi İnşa / Yat İnşa)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-60",
    "code": "2123",
    "name": "Meslek Lisesi — Uçak Bakım / Havacılık ve Uzay Teknolojileri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-61",
    "code": "2125",
    "name": "Meslek Lisesi — Tarım (Tarla / Bahçe / Peyzaj / Tarım Makineleri)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-62",
    "code": "2127",
    "name": "Meslek Lisesi — Tesisat Teknolojisi ve İklimlendirme (Doğalgaz / Isıtma Soğutma)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-63",
    "code": "2129",
    "name": "Meslek Lisesi — Tekstil Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-64",
    "code": "2131",
    "name": "Meslek Lisesi — Yenilenebilir Enerji Teknolojileri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-65",
    "code": "2133",
    "name": "Meslek Lisesi — Yiyecek İçecek Hizmetleri (Mutfak / Pastacılık / Servis)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-66",
    "code": "2135",
    "name": "Meslek Lisesi — Ulaştırma Hizmetleri (Lojistik)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-67",
    "code": "2137",
    "name": "Meslek Lisesi — Aile ve Tüketici Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-68",
    "code": "2139",
    "name": "Meslek Lisesi — Ayakkabı ve Saraciye Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-69",
    "code": "2141",
    "name": "Meslek Lisesi — El Sanatları Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-70",
    "code": "2143",
    "name": "Meslek Lisesi — Güzellik ve Saç Bakım Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-71",
    "code": "2145",
    "name": "Meslek Lisesi — Kuyumculuk Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-72",
    "code": "2147",
    "name": "Meslek Lisesi — Matbaa Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-73",
    "code": "2149",
    "name": "Meslek Lisesi — Müzik Aletleri Yapımı",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-74",
    "code": "2151",
    "name": "Meslek Lisesi — Plastik Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-75",
    "code": "2153",
    "name": "Meslek Lisesi — Sanat ve Tasarım / İç Mekân Tasarımı",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-76",
    "code": "2155",
    "name": "Meslek Lisesi — Seramik ve Cam Teknolojisi",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-77",
    "code": "2157",
    "name": "Meslek Lisesi — Siber Güvenlik / Yapay Zekâ ve Veri Teknolojileri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-78",
    "code": "2159",
    "name": "Meslek Lisesi — Maden Teknolojisi / Sondaj",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-79",
    "code": "2161",
    "name": "Meslek Lisesi — Savunma Sanayii / Mikroelektronik / Nükleer Enerji",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-80",
    "code": "2163",
    "name": "Meslek Lisesi — Spor Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-81",
    "code": "2165",
    "name": "Meslek Lisesi — Sivil Havacılık Yer Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-82",
    "code": "2167",
    "name": "Meslek Lisesi — Eğlence Hizmetleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-83",
    "code": "2169",
    "name": "Meslek Lisesi — Hayvan Sağlığı / Su Ürünleri",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "MTAL / Meslek"
  },
  {
    "id": "lise-84",
    "code": "2001",
    "name": "Diğer / Herhangi Bir Lise (Ortaöğretim • 2001)",
    "edu": "ortaogretim",
    "source": "MEB",
    "category": "Genel"
  }
];

/**
 * Türkçe harf duyarsız normalizasyon (İ/I/ı/i, Ş/s, Ğ/g, Ç/c, Ö/o, Ü/u)
 * Kullanıcı "isletme", "İŞLETME", "bilisim" veya "4431" yazdığında anında eşleşir.
 */
export function normalizeTrSearch(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function searchDepartments(
  edu: EducationLevel,
  query: string,
  limit = 80
): DepartmentOption[] {
  const pool = FULL_DEPARTMENT_OPTIONS.filter((d) => d.edu === edu);
  const q = normalizeTrSearch(query);
  if (!q) {
    return pool.slice(0, limit);
  }
  const tokens = q.split(' ').filter(Boolean);
  const scored: Array<{ item: DepartmentOption; rank: number }> = [];
  for (const item of pool) {
    const hayName = normalizeTrSearch(item.name);
    const hayFull = `${item.code} ${hayName} ${normalizeTrSearch(item.category || '')}`;
    if (!tokens.every((t) => hayFull.includes(t))) continue;
    let rank = 3;
    if (item.code === q || hayName === q) rank = 0;
    else if (hayName.startsWith(q)) rank = 1;
    else if (hayName.includes(q)) rank = 2;
    scored.push({ item, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name, 'tr'));
  return scored.slice(0, limit).map((s) => s.item);
}
