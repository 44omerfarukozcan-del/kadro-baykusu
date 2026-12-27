import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthSession, EducationLevel, UserProfile } from '../types';
import { ThemePalette } from '../theme';
import { TURKISH_CITIES } from '../data/announcements';
import { isProfileBlank } from '../engine/matchingEngine';
import { FULL_DEPARTMENT_OPTIONS } from '../data/departmentsCatalog';
import {
  CERTIFICATE_CATEGORIES,
  CERTIFICATES_CATALOG,
  CertificateCategory,
  DRIVER_LICENSE_OPTIONS,
  getEffectiveCertificateIds,
} from '../data/certificatesCatalog';
import { DepartmentPickerField } from '../components/DepartmentPickerField';
import { PRIVACY_POLICY_URL } from '../config';
import { SUBSCRIPTION_PLANS, SubscriptionState } from '../components/PaywallModal';

type EditableSection =
  | null
  | 'personal'
  | 'education'
  | 'scores'
  | 'licenses'
  | 'certs'
  | 'language'
  | 'cities'
  | 'special'
  | 'ekpss';

interface ProfileScreenProps {
  profile: UserProfile;
  authSession: AuthSession | null;
  subscription: SubscriptionState;
  theme: ThemePalette;
  onUpdateProfile: (next: UserProfile) => void;
  onToggleTheme: () => void;
  onOpenOnboarding: () => void;
  onOpenAuth: () => void;
  onOpenPaywall: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
  onOpenNotifications?: () => void;
  onStartFeatureTour?: () => void;
}

function calcAgeFromBirthDate(birthDate: string): number | null {
  const m = birthDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const birthYear = Number(m[1]);
  const birthMonth = Number(m[2]);
  const birthDay = Number(m[3]);
  const now = new Date();
  let age = now.getFullYear() - birthYear;
  if (now.getMonth() + 1 < birthMonth || (now.getMonth() + 1 === birthMonth && now.getDate() < birthDay)) {
    age -= 1;
  }
  return age >= 14 && age <= 85 ? age : null;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  authSession,
  subscription,
  theme,
  onUpdateProfile,
  onToggleTheme,
  onOpenOnboarding,
  onOpenAuth,
  onOpenPaywall,
  onSignOut,
  onDeleteAccount,
  onOpenNotifications,
  onStartFeatureTour,
}) => {
  const [openSection, setOpenSection] = useState<EditableSection>(null);
  const [cityQuery, setCityQuery] = useState('');
  const [certQuery, setCertQuery] = useState('');
  const [certCategory, setCertCategory] = useState<CertificateCategory>('all');
  const [customCertInput, setCustomCertInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [scoreInputs, setScoreInputs] = useState({
    primary: '',
    P48: '',
    EKPSS: '',
  });
  const [ydsInput, setYdsInput] = useState(profile.ydsScore > 0 ? String(profile.ydsScore) : '');
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && windowWidth >= 960;

  const toggleSection = (key: EditableSection) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const age = calcAgeFromBirthDate(profile.birthDate);

  const primaryScoreInfo = useMemo(() => {
    if (profile.educationLevel === 'lisans') {
      return { key: 'P3' as const, value: profile.scores.P3, label: 'Lisans' };
    }
    if (profile.educationLevel === 'onlisans') {
      return { key: 'P93' as const, value: profile.scores.P93, label: 'Önlisans' };
    }
    return { key: 'P94' as const, value: profile.scores.P94, label: 'Lise' };
  }, [profile.educationLevel, profile.scores]);

  useEffect(() => {
    setScoreInputs({
      primary: primaryScoreInfo.value > 0 ? String(primaryScoreInfo.value) : '',
      P48: profile.scores.P48 > 0 ? String(profile.scores.P48) : '',
      EKPSS: profile.scores.EKPSS > 0 ? String(profile.scores.EKPSS) : '',
    });
    setYdsInput(profile.ydsScore > 0 ? String(profile.ydsScore) : '');
  }, [profile.educationLevel, openSection]);

  const blankProfile = isProfileBlank(profile);

  const completionPct = useMemo(() => {
    let score = 0;
    if (profile.departmentCode.trim().length > 0) score += 25;
    if (primaryScoreInfo.value > 0) score += 25;
    if (profile.birthDate && age !== null) score += 20;
    if (profile.residenceCity.trim().length > 0) score += 20;
    if (profile.fullName.trim().length > 0 || authSession) score += 10;
    return Math.min(100, score);
  }, [profile, primaryScoreInfo, age, authSession]);

  const updateScore = (key: keyof UserProfile['scores'], val: string) => {
    const num = parseFloat(val.replace(',', '.'));
    onUpdateProfile({
      ...profile,
      scores: {
        ...profile.scores,
        [key]: Number.isNaN(num) ? 0 : Math.min(100, Math.max(0, num)),
      },
    });
  };

  const toggleDriverLicense = (lic: string) => {
    const exists = profile.driverLicenses.includes(lic);
    onUpdateProfile({
      ...profile,
      driverLicenses: exists
        ? profile.driverLicenses.filter((l) => l !== lic)
        : [...profile.driverLicenses, lic],
    });
  };

  const filtered81Cities = TURKISH_CITIES.filter((c) => {
    if (c === 'Tüm Türkiye') return false;
    const q = cityQuery.trim().toLocaleLowerCase('tr-TR');
    return !q || c.toLocaleLowerCase('tr-TR').includes(q);
  });

  const togglePreferredCity = (city: string) => {
    if (city === 'Tüm Türkiye') {
      onUpdateProfile({ ...profile, preferredCities: ['Tüm Türkiye'] });
      return;
    }
    const base = profile.preferredCities.filter((c) => c !== 'Tüm Türkiye');
    const exists = base.includes(city);
    const next = exists ? base.filter((c) => c !== city) : [...base, city];
    onUpdateProfile({
      ...profile,
      preferredCities: next.length > 0 ? next : ['Tüm Türkiye'],
    });
  };

  const confirmDeleteAccount = () => {
    if (Platform.OS === 'web') {
      const ok =
        typeof window !== 'undefined' &&
        window.confirm(
          'Hesabın, kayıtlı profilin ve oturum bilgilerin kalıcı olarak silinecek. Emin misin?'
        );
      if (ok) {
        setDeleting(true);
        onDeleteAccount().finally(() => setDeleting(false));
      }
      return;
    }
    Alert.alert(
      'Hesabı Kalıcı Olarak Sil',
      'Hesabın, kayıtlı bilgilerin ve oturumun kalıcı olarak silinecek. Bu işlem geri alınamaz.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Evet, Hesabımı Sil',
          style: 'destructive',
          onPress: () => {
            setDeleting(true);
            onDeleteAccount().finally(() => setDeleting(false));
          },
        },
      ]
    );
  };

  const genderLabel =
    profile.gender === 'kadin'
      ? 'Kadın'
      : profile.gender === 'erkek'
        ? 'Erkek'
        : null;
  const personalSummary =
    [
      profile.fullName.trim() || null,
      genderLabel,
      age ? `${age} yaş` : null,
      profile.residenceCity.trim() || null,
    ]
      .filter(Boolean)
      .join(' · ') || 'Henüz girilmedi · Dokunup ekle';

  const effectiveCertIds = useMemo(() => getEffectiveCertificateIds(profile), [profile]);
  const customCerts = profile.customCertificates || [];

  const toggleCertificate = (certId: string) => {
    const exists = effectiveCertIds.includes(certId);
    const nextIds = exists
      ? effectiveCertIds.filter((id) => id !== certId)
      : [...effectiveCertIds, certId];
    onUpdateProfile({
      ...profile,
      certificates: nextIds,
      hasCert6225: nextIds.includes('cert_6225'),
      hasTranscriptComputerCourse: nextIds.includes('cert_6225_transkript'),
    });
  };

  const handleAddCustomCert = () => {
    const clean = customCertInput.trim();
    if (clean.length < 2) return;
    if (customCerts.some((c) => c.toLocaleLowerCase('tr-TR') === clean.toLocaleLowerCase('tr-TR'))) {
      setCustomCertInput('');
      return;
    }
    onUpdateProfile({
      ...profile,
      customCertificates: [...customCerts, clean],
    });
    setCustomCertInput('');
  };

  const handleRemoveCustomCert = (label: string) => {
    onUpdateProfile({
      ...profile,
      customCertificates: customCerts.filter((c) => c !== label),
    });
  };

  const filteredCertCatalog = useMemo(() => {
    const q = certQuery.trim().toLocaleLowerCase('tr-TR');
    return CERTIFICATES_CATALOG.filter((item) => {
      if (certCategory !== 'all' && item.category !== certCategory) return false;
      if (!q) return true;
      return `${item.title} ${item.shortTitle} ${item.codeHint} ${item.description}`
        .toLocaleLowerCase('tr-TR')
        .includes(q);
    });
  }, [certQuery, certCategory]);

  const certSummary = useMemo(() => {
    const labels: string[] = [];
    for (const id of effectiveCertIds) {
      const found = CERTIFICATES_CATALOG.find((c) => c.id === id);
      if (found) labels.push(found.shortTitle);
    }
    for (const c of customCerts) labels.push(c);
    if (labels.length === 0) return '28+ kamu belgesi içinden seç veya özel belge ekle';
    if (labels.length <= 2) return labels.join(' · ');
    return `${labels.slice(0, 2).join(' · ')} (+${labels.length - 2} belge daha)`;
  }, [effectiveCertIds, customCerts]);

  const specialSummary = [
    profile.currentlyWorking4B ? '4/B çalışan' : '4/B değil',
    profile.placedViaCentralAtama ? 'Merkezi atamalı' : 'Atama hakkı açık',
    ...(profile.gender === 'kadin' || profile.militaryStatus === 'ilgisiz'
      ? []
      : [
          profile.militaryStatus === 'yapildi'
            ? 'Askerlik yapıldı'
            : profile.militaryStatus === 'muaf'
              ? 'Askerlik muaf'
              : 'Askerlik tecilli',
        ]),
  ].join(' · ');

  const providerLabel =
    authSession?.user.provider === 'apple'
      ? 'Apple hesabınla yedekli'
      : authSession?.user.provider === 'google'
        ? 'Google hesabınla yedekli'
        : 'E-posta hesabınla yedekli';

  const activePlanTitle = SUBSCRIPTION_PLANS.find((p) => p.id === subscription.planId)?.title;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      showsVerticalScrollIndicator={false}
    >
      {/* Özgün Kadro Baykuşu Profil Başlığı */}
      <View style={styles.headerWrap}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 5, height: 28, borderRadius: 3, backgroundColor: theme.gold }} />
            <Text style={[styles.bigTitle, { color: theme.text }]}>Aday Profilim</Text>
          </View>
          <Pressable
            onPress={onOpenOnboarding}
            style={[styles.quickWizardPill, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="sparkles-outline" size={14} color={theme.gold} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>Hızlı Kurulum</Text>
          </Pressable>
        </View>
        <Text style={[styles.subCaption, { color: theme.textMuted }]}>
          İlan eşleştirmeleri ve puan hesapların bu bilgilere göre anlık güncellenir.
        </Text>
      </View>

      {/* Kadro Baykuşu Gece Laciverti & Altın Aday Kartı */}
      <View
        style={[
          styles.careerHero,
          { backgroundColor: theme.navy, borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.32)' },
        ]}
      >
        <View style={styles.careerHeroTop}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={[styles.careerEyebrow, { color: '#FFD966' }]}>
              {blankProfile ? 'PROFİLİN HENÜZ BOŞ' : 'ADAY KARTIN'}
            </Text>
            <Text style={styles.careerTitle}>
              {blankProfile
                ? 'Bilgilerini girerek başla'
                : completionPct >= 90
                  ? 'Profilin hazır'
                  : 'Profilini tamamla'}
            </Text>
            <View style={[styles.pctPill, { backgroundColor: 'rgba(245, 183, 0, 0.18)', borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.45)' }]}>
              <Ionicons
                name={blankProfile ? 'person-add-outline' : 'checkmark-circle'}
                size={16}
                color="#FFD966"
              />
              <Text style={[styles.pctPillText, { color: '#FFD966' }]}>
                %{completionPct} Tamamlandı
              </Text>
            </View>
            <Text style={styles.careerDesc}>
              {blankProfile
                ? 'Eğitim, bölüm, KPSS puanı ve doğum tarihini eklediğinde sana uyan tüm kamu ilanları anında hesaplanır.'
                : 'Puanın veya bölümün değiştiğinde güncelle, eşleşen kadrolar anında yenilensin.'}
            </Text>
            {blankProfile && (
              <Pressable
                onPress={onOpenOnboarding}
                style={{
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: '#FFD966',
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 999,
                  marginTop: 2,
                }}
              >
                <Text style={{ color: '#0B2545', fontSize: 12.5, fontWeight: '900' }}>
                  30 Saniyede Hızlı Doldur
                </Text>
                <Ionicons name="arrow-forward" size={14} color="#0B2545" />
              </Pressable>
            )}
          </View>
          <View style={[styles.careerAvatarBadge, { borderWidth: 1.5, borderColor: 'rgba(245, 183, 0, 0.5)' }]}>
            <Image
              source={require('../../assets/owl-mascot.png')}
              style={styles.careerOwlImg}
            />
            <View style={[styles.careerCheckDot, { backgroundColor: theme.success }]}>
              <Ionicons name="checkmark" size={13} color="#FFFFFF" />
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => toggleSection('personal')}
          style={[styles.careerInnerRow, { backgroundColor: 'rgba(255, 255, 255, 0.08)' }]}
        >
          <View style={[styles.careerInnerIcon, { backgroundColor: 'rgba(245, 183, 0, 0.18)' }]}>
            <Ionicons name="person-outline" size={17} color="#FFD966" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.careerInnerTitle}>Kişisel bilgiler & İkamet</Text>
            <Text style={styles.careerInnerSub} numberOfLines={1}>
              {personalSummary}
            </Text>
          </View>
          <Ionicons
            name={openSection === 'personal' ? 'chevron-up' : 'chevron-forward'}
            size={18}
            color="#FFD966"
          />
        </Pressable>
      </View>

      {/* Açılır Editör: Kişisel Bilgiler (Ad Soyad, Doğum Tarihi, Cinsiyet, 81 İl İkamet) */}
      {openSection === 'personal' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <Text style={[styles.editorTitle, { color: theme.text }]}>Kişisel Bilgiler & İkamet (81 İl)</Text>
          <Text style={[styles.label, { color: theme.textMuted }]}>Ad Soyad</Text>
          <TextInput
            value={profile.fullName}
            onChangeText={(v) => onUpdateProfile({ ...profile, fullName: v })}
            placeholder="Adın ve soyadın"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
          <View style={styles.grid2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textMuted }]}>Doğum Tarihi (YYYY-AA-GG)</Text>
              <TextInput
                value={profile.birthDate}
                onChangeText={(v) => onUpdateProfile({ ...profile, birthDate: v })}
                placeholder="1999-05-14"
                placeholderTextColor={theme.textMuted}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textMuted }]}>Cinsiyet</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    ['erkek', 'Erkek'],
                    ['kadin', 'Kadın'],
                  ] as const
                ).map(([g, lbl]) => {
                  const active = profile.gender === g;
                  return (
                    <Pressable
                      key={g}
                      onPress={() => onUpdateProfile({ ...profile, gender: g })}
                      style={[
                        styles.togglePill,
                        {
                          flex: 1,
                          backgroundColor: active ? theme.primary : theme.surfaceAlt,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: active ? '#FFFFFF' : theme.textMuted }}>
                        {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <Text style={[styles.label, { color: theme.textMuted }]}>
            MERNİS İkamet İlin (81 İl — {profile.residenceCity ? `Seçili: ${profile.residenceCity}` : 'Henüz seçilmedi'})
          </Text>
          <TextInput
            value={cityQuery}
            onChangeText={setCityQuery}
            placeholder="81 il içinde ara (örn: Samsun, İzmir, Ankara, Tekirdağ)..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {(cityQuery.trim()
              ? filtered81Cities
              : profile.residenceCity.trim()
                ? [profile.residenceCity, ...filtered81Cities.filter((c) => c !== profile.residenceCity)]
                : filtered81Cities
            )
              .slice(0, 20)
              .map((c) => {
                const active = profile.residenceCity === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => onUpdateProfile({ ...profile, residenceCity: c })}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.success : theme.surfaceAlt,
                        borderColor: active ? theme.success : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : theme.textMuted }}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
          </ScrollView>
        </View>
      )}

      {/* TEMEL BİLGİLER — 2'li Ferah Kart Gridi */}
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>TEMEL BİLGİLER</Text>

      <View style={styles.grid2}>
        {/* Sol Kart: Eğitim */}
        <Pressable
          onPress={() => toggleSection('education')}
          style={[
            styles.squareTile,
            {
              backgroundColor: theme.surface,
              borderColor: openSection === 'education' ? theme.heroBlue : theme.border,
            },
          ]}
        >
          <View style={styles.squareTileTop}>
            <View style={[styles.tileIconBox, { backgroundColor: theme.primarySoft }]}>
              <Ionicons name="school-outline" size={22} color={theme.primary} />
            </View>
            <Ionicons
              name={openSection === 'education' ? 'chevron-up' : 'chevron-forward'}
              size={16}
              color={theme.textMuted}
            />
          </View>
          <Text style={[styles.tileEyebrow, { color: theme.textMuted }]}>Eğitim</Text>
          <Text style={[styles.tileBigValue, { color: profile.departmentCode ? theme.text : theme.textMuted }]}>
            {profile.departmentCode ? primaryScoreInfo.label : 'Seçilmedi'}
          </Text>
          <Text style={[styles.tileFoot, { color: theme.textMuted }]} numberOfLines={2}>
            {profile.departmentName || 'Eğitim düzeyi ve bölümünü seç'}
          </Text>
        </Pressable>

        {/* Sağ Kart: KPSS Sonuçları (Yumuşak Mint Zemin!) */}
        <Pressable
          onPress={() => toggleSection('scores')}
          style={[
            styles.squareTile,
            {
              backgroundColor: theme.mintCard,
              borderColor: openSection === 'scores' ? theme.success : theme.mintBorder,
            },
          ]}
        >
          <View style={styles.squareTileTop}>
            <View style={[styles.tileIconBox, { backgroundColor: theme.successSoft }]}>
              <Ionicons name="calculator-outline" size={22} color={theme.success} />
            </View>
            <Ionicons
              name={openSection === 'scores' ? 'chevron-up' : 'chevron-forward'}
              size={16}
              color={theme.success}
            />
          </View>
          <Text style={[styles.tileEyebrow, { color: theme.textMuted }]}>KPSS sonuçları</Text>
          <Text style={[styles.tileBigValue, { color: primaryScoreInfo.value > 0 ? theme.text : theme.textMuted }]}>
            {primaryScoreInfo.value > 0
              ? primaryScoreInfo.value.toFixed(1).replace('.', ',')
              : '—'}
          </Text>
          <Text style={[styles.tileFoot, { color: theme.textMuted }]}>
            {primaryScoreInfo.value <= 0
              ? 'KPSS puanını gir'
              : profile.educationLevel === 'lisans' && profile.isAGroupCandidate && profile.scores.P48 > 0
                ? `${profile.examYear} · P3 · P48: ${profile.scores.P48.toFixed(1).replace('.', ',')}`
                : `${profile.examYear} · ${primaryScoreInfo.key}`}
          </Text>
        </Pressable>
      </View>

      {/* Açılır Editör: Eğitim & 714 YÖK/MEB Bölüm Seçici */}
      {openSection === 'education' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <Text style={[styles.editorTitle, { color: theme.text }]}>Mezuniyet Düzeyi & Bölüm (YÖK / MEB)</Text>
          <View style={styles.eduRow}>
            {(
              [
                ['lisans', 'Lisans (P3)'],
                ['onlisans', 'Önlisans (P93)'],
                ['ortaogretim', 'Lise (P94)'],
              ] as Array<[EducationLevel, string]>
            ).map(([lvl, lbl]) => {
              const active = profile.educationLevel === lvl;
              return (
                <Pressable
                  key={lvl}
                  onPress={() => {
                    const defaultByLevel: Record<EducationLevel, { code: string; name: string }> = {
                      lisans: { code: '4431', name: 'İşletme' },
                      onlisans: { code: '3179', name: 'Büro Yönetimi ve Yönetici Asistanlığı' },
                      ortaogretim: { code: '2001', name: 'Anadolu Lisesi' },
                    };
                    const first =
                      defaultByLevel[lvl] ||
                      FULL_DEPARTMENT_OPTIONS.find((d) => d.edu === lvl)!;
                    const isLisans = lvl === 'lisans';
                    onUpdateProfile({
                      ...profile,
                      educationLevel: lvl,
                      departmentCode: first.code,
                      departmentName: first.name,
                      isAGroupCandidate: isLisans ? profile.isAGroupCandidate : false,
                      scores: isLisans
                        ? profile.scores
                        : { ...profile.scores, P48: 0 },
                    });
                  }}
                  style={[
                    styles.togglePill,
                    { flex: 1, backgroundColor: active ? theme.primary : theme.surfaceAlt },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : theme.textMuted }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <DepartmentPickerField
            educationLevel={profile.educationLevel}
            selectedCode={profile.departmentCode}
            selectedName={profile.departmentName}
            theme={theme}
            onSelect={(dept) =>
              onUpdateProfile({
                ...profile,
                departmentCode: dept.code,
                departmentName: dept.name,
              })
            }
          />
        </View>
      )}

      {/* Açılır Editör: Sadece Seçili Eğitim Düzeyinin KPSS Puanı */}
      {openSection === 'scores' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.success }]}>
          <Text style={[styles.editorTitle, { color: theme.text }]}>
            KPSS {primaryScoreInfo.label} Puanın ({primaryScoreInfo.key})
          </Text>

          <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              {profile.educationLevel === 'lisans'
                ? 'KPSS Lisans B Grubu Puanın (P3)'
                : profile.educationLevel === 'onlisans'
                  ? 'KPSS Önlisans Puanın (P93)'
                  : 'KPSS Ortaöğretim / Lise Puanın (P94)'}
            </Text>
            <TextInput
              keyboardType="decimal-pad"
              value={scoreInputs.primary}
              placeholder="Örn: 76,5"
              placeholderTextColor={theme.textMuted}
              onChangeText={(v) => {
                const cleaned = v.replace(/[^0-9.,]/g, '');
                setScoreInputs((prev) => ({ ...prev, primary: cleaned }));
                updateScore(primaryScoreInfo.key, cleaned);
              }}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>

          {profile.educationLevel === 'lisans' ? (
            <>
              <View style={[styles.switchRow, { marginTop: 4 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.switchTitle, { color: theme.text }]}>
                    KPSS A Grubu (P48) puanım da var
                  </Text>
                  <Text style={[styles.switchSub, { color: theme.textMuted }]}>
                    Uzman Yardımcılığı ve Müfettişlik gibi kariyer kadroları için (sadece Lisans).
                  </Text>
                </View>
                <Switch
                  value={profile.isAGroupCandidate}
                  onValueChange={(v) => {
                    if (!v) {
                      setScoreInputs((prev) => ({ ...prev, P48: '' }));
                    }
                    onUpdateProfile({
                      ...profile,
                      isAGroupCandidate: v,
                      scores: v ? profile.scores : { ...profile.scores, P48: 0 },
                    });
                  }}
                  trackColor={{ true: theme.primary }}
                />
              </View>

              {profile.isAGroupCandidate && (
                <View style={{ gap: 6 }}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>KPSS A Grubu (P48)</Text>
                  <TextInput
                    keyboardType="decimal-pad"
                    value={scoreInputs.P48}
                    placeholder="Örn: 81,4"
                    placeholderTextColor={theme.textMuted}
                    onChangeText={(v) => {
                      const cleaned = v.replace(/[^0-9.,]/g, '');
                      setScoreInputs((prev) => ({ ...prev, P48: cleaned }));
                      updateScore('P48', cleaned);
                    }}
                    style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
                  />
                </View>
              )}
            </>
          ) : (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 8,
                padding: 10,
                borderRadius: 12,
                backgroundColor: theme.surfaceAlt,
              }}
            >
              <Ionicons name="information-circle-outline" size={16} color={theme.textMuted} style={{ marginTop: 1 }} />
              <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: theme.textMuted }}>
                {profile.educationLevel === 'ortaogretim'
                  ? 'Lise (Ortaöğretim) mezunları yalnızca KPSS P94 puanıyla başvurur. KPSS A Grubu (P48) sadece Lisans mezunları içindir.'
                  : 'Önlisans mezunları yalnızca KPSS P93 puanıyla başvurur. KPSS A Grubu (P48) sadece Lisans mezunları içindir.'}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* BELGELER VE DENEYİM */}
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>BELGELER VE DENEYİM</Text>

      <Pressable
        onPress={() => toggleSection('licenses')}
        style={[
          styles.rowCard,
          { backgroundColor: theme.surface, borderColor: openSection === 'licenses' ? theme.heroBlue : theme.border },
        ]}
      >
        <View style={[styles.rowIconBox, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name="car-outline" size={20} color={theme.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Ehliyet</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            {profile.driverLicenses.length > 0
              ? `${profile.driverLicenses.join(', ')} sınıfı`
              : 'Ehliyet bilgisi ekle'}
          </Text>
        </View>
        <Ionicons
          name={openSection === 'licenses' ? 'chevron-up' : 'chevron-forward'}
          size={17}
          color={theme.textMuted}
        />
      </Pressable>

      {openSection === 'licenses' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <Text style={[styles.label, { color: theme.textMuted }]}>
            Sahip Olduğun Sürücü Belgeleri (Tüm Resmî Sınıflar)
          </Text>
          <View style={styles.chipsWrap}>
            {DRIVER_LICENSE_OPTIONS.map((opt) => {
              const active = profile.driverLicenses.includes(opt.code);
              return (
                <Pressable
                  key={opt.code}
                  onPress={() => toggleDriverLicense(opt.code)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primary : theme.surfaceAlt,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#FFFFFF' : theme.textMuted }}>
                    {opt.label} {opt.hint ? `(${opt.hint})` : 'Sınıfı'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Pressable
        onPress={() => toggleSection('certs')}
        style={[
          styles.rowCard,
          { backgroundColor: theme.surface, borderColor: openSection === 'certs' ? theme.heroBlue : theme.border },
        ]}
      >
        <View style={[styles.rowIconBox, { backgroundColor: theme.goldSoft }]}>
          <Ionicons name="document-attach-outline" size={20} color={theme.goldText} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Belgeler ve sertifikalar</Text>
            {effectiveCertIds.length + customCerts.length > 0 && (
              <View
                style={{
                  backgroundColor: theme.successSoft,
                  paddingHorizontal: 7,
                  paddingVertical: 1.5,
                  borderRadius: 999,
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.success }}>
                  {effectiveCertIds.length + customCerts.length} Seçili
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={2}>
            {certSummary}
          </Text>
        </View>
        <Ionicons
          name={openSection === 'certs' ? 'chevron-up' : 'chevron-forward'}
          size={17}
          color={theme.textMuted}
        />
      </Pressable>

      {openSection === 'certs' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <Text style={[styles.editorTitle, { color: theme.text }]}>
            Kamu Sertifikaları & Özel Belgeler ({effectiveCertIds.length + customCerts.length} Seçili)
          </Text>
          <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 17 }}>
            Sahip olduğun tüm belgeleri işaretle; Özel Güvenlik (5188), SRC, Psikoteknik, Hijyen, Kalorifer,
            Gemi Adamı, 6225 veya özel sertifika isteyen ilanlar profilinle birebir eşleşsin.
          </Text>

          {/* Canlı Sertifika Arama */}
          <TextInput
            value={certQuery}
            onChangeText={setCertQuery}
            placeholder="Belge veya sertifika ara (örn. SRC, 5188, Hijyen, 6225, Kalorifer, MYK)..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />

          {/* 7 Kategori Sekmesi */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {CERTIFICATE_CATEGORIES.map((cat) => {
              const active = certCategory === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  onPress={() => setCertCategory(cat.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primary : theme.surfaceAlt,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: active ? '800' : '600',
                      color: active ? '#FFFFFF' : theme.textMuted,
                    }}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Seçilebilir Belge Listesi */}
          <View style={{ gap: 7, maxHeight: 340 }}>
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator contentContainerStyle={{ gap: 7 }}>
              {filteredCertCatalog.map((item) => {
                const selected = effectiveCertIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleCertificate(item.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 10,
                      borderRadius: 12,
                      borderWidth: 1.2,
                      borderColor: selected ? theme.success : theme.border,
                      backgroundColor: selected ? theme.successSoft : theme.bg,
                    }}
                  >
                    <Ionicons
                      name={selected ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={selected ? theme.success : theme.textMuted}
                      style={{ marginTop: 1 }}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                          {item.title}
                        </Text>
                        <View
                          style={{
                            backgroundColor: selected ? theme.surface : theme.goldSoft,
                            paddingHorizontal: 6,
                            paddingVertical: 1.5,
                            borderRadius: 6,
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: '800', color: theme.goldText }}>
                            {item.codeHint}
                          </Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2, lineHeight: 16 }}>
                        {item.description}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
              {filteredCertCatalog.length === 0 && (
                <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 10 }}>
                  Aramana uyan katalog belgesi yok — hemen aşağıdan kendi özel sertifikanı ekleyebilirsin.
                </Text>
              )}
            </ScrollView>
          </View>

          {/* Listede Olmayan Özel Sertifika / Belge Ekleme */}
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: theme.border,
              paddingTop: 10,
              gap: 8,
            }}
          >
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Listede Olmayan Farklı Bir Sertifikan mı Var? Ekle:
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={customCertInput}
                onChangeText={setCustomCertInput}
                onSubmitEditing={handleAddCustomCert}
                placeholder="Örn: Osmanlıca Arşiv, İHA-1 Drone, Yangın Eğitici, Dalgıç..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  { flex: 1, backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
                ]}
              />
              <Pressable
                onPress={handleAddCustomCert}
                style={{
                  backgroundColor: theme.navy,
                  borderRadius: 11,
                  paddingHorizontal: 14,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#FFD966', fontSize: 12.5, fontWeight: '900' }}>+ Ekle</Text>
              </Pressable>
            </View>

            {customCerts.length > 0 && (
              <View style={styles.chipsWrap}>
                {customCerts.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => handleRemoveCustomCert(c)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: theme.goldSoft,
                        borderColor: theme.gold,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: theme.goldText }}>{c}</Text>
                    <Ionicons name="close-circle" size={15} color={theme.goldText} />
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
      )}

      {/* 2'li Kompakt Kartlar: Yabancı Dil & Hedef Şehirler */}
      <View style={styles.grid2}>
        <Pressable
          onPress={() => toggleSection('language')}
          style={[
            styles.compactCard,
            { backgroundColor: theme.surface, borderColor: openSection === 'language' ? theme.heroBlue : theme.border },
          ]}
        >
          <View style={[styles.rowIconBox, { backgroundColor: theme.successSoft }]}>
            <Ionicons name="globe-outline" size={20} color={theme.success} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Yabancı dil</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={1}>
              {profile.ydsScore > 0 ? `YDS / YÖKDİL: ${profile.ydsScore}` : 'Dil sonucum yok'}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => toggleSection('cities')}
          style={[
            styles.compactCard,
            { backgroundColor: theme.surface, borderColor: openSection === 'cities' ? theme.heroBlue : theme.border },
          ]}
        >
          <View style={[styles.rowIconBox, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="location-outline" size={20} color={theme.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Hedef şehirler</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={1}>
              {profile.preferredCities.length > 0
                ? profile.preferredCities.join(', ')
                : 'Henüz seçilmedi'}
            </Text>
          </View>
        </Pressable>
      </View>

      {openSection === 'language' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              YDS / YÖKDİL Puanın (Varsayılan: 0)
            </Text>
            {profile.ydsScore > 0 && (
              <Pressable
                onPress={() => {
                  setYdsInput('');
                  onUpdateProfile({ ...profile, ydsScore: 0 });
                }}
                style={[styles.chip, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, paddingVertical: 4, paddingHorizontal: 10 }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
                  Sıfırla (0)
                </Text>
              </Pressable>
            )}
          </View>
          <TextInput
            keyboardType="decimal-pad"
            value={ydsInput}
            placeholder="0 (Dil puanın yoksa boş bırak)"
            placeholderTextColor={theme.textMuted}
            onChangeText={(v) => {
              const cleaned = v.replace(/[^0-9.,]/g, '');
              setYdsInput(cleaned);
              const num = parseFloat(cleaned.replace(',', '.'));
              onUpdateProfile({
                ...profile,
                ydsScore: Number.isNaN(num) ? 0 : Math.min(100, Math.max(0, num)),
              });
            }}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
          <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
            YDS / YÖKDİL sonucun varsa buraya yazabilirsin; yoksa 0 olarak kalır ve dil şartı isteyen ilanlar otomatik filtrelenir.
          </Text>
        </View>
      )}

      {openSection === 'cities' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <Text style={[styles.label, { color: theme.textMuted }]}>
            Bildirim & Eşleşme İçin Hedef Şehirler (81 İl)
          </Text>
          <TextInput
            value={cityQuery}
            onChangeText={setCityQuery}
            placeholder="Şehir ara (örn: Ankara, İstanbul, İzmir, Samsun)..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
          <View style={styles.chipsWrap}>
            {['Tüm Türkiye', ...filtered81Cities.slice(0, cityQuery.trim() ? 18 : 14)].map((c) => {
              const active = profile.preferredCities.includes(c);
              return (
                <Pressable
                  key={c}
                  onPress={() => togglePreferredCity(c)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surfaceAlt,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? theme.primary : theme.textMuted }}>
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* DURUMUN */}
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>DURUMUN</Text>

      <Pressable
        onPress={() => toggleSection('special')}
        style={[
          styles.rowCard,
          { backgroundColor: theme.surface, borderColor: openSection === 'special' ? theme.heroBlue : theme.border },
        ]}
      >
        <View style={[styles.rowIconBox, { backgroundColor: theme.surfaceAlt }]}>
          <Ionicons name="clipboard-outline" size={20} color={theme.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Özel durumlar & Atama kısıtları</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={1}>
            {specialSummary}
          </Text>
        </View>
        <Ionicons
          name={openSection === 'special' ? 'chevron-up' : 'chevron-forward'}
          size={17}
          color={theme.textMuted}
        />
      </Pressable>

      {openSection === 'special' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>
                Şu An 4/B Sözleşmeli Çalışıyorum
              </Text>
              <Text style={[styles.switchSub, { color: theme.textMuted }]}>
                Yeni 4/B ilanlarda 1 yıl bekleme cezası uyarısını aktif eder.
              </Text>
            </View>
            <Switch
              value={profile.currentlyWorking4B}
              onValueChange={(v) => onUpdateProfile({ ...profile, currentlyWorking4B: v })}
              trackColor={{ true: theme.danger }}
            />
          </View>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>
                Bu Puanla Merkezi Atamaya Yerleştim
              </Text>
              <Text style={[styles.switchSub, { color: theme.textMuted }]}>
                Aynı puanla tekrar ÖSYM merkezi atama uyarısı verir.
              </Text>
            </View>
            <Switch
              value={profile.placedViaCentralAtama}
              onValueChange={(v) => onUpdateProfile({ ...profile, placedViaCentralAtama: v })}
              trackColor={{ true: theme.danger }}
            />
          </View>
          <Text style={[styles.label, { color: theme.textMuted }]}>Askerlik Durumu</Text>
          <View style={styles.eduRow}>
            {(
              [
                ['yapildi', 'Yapıldı'],
                ['tecilli', 'Tecilli'],
                ['muaf', 'Muaf'],
              ] as const
            ).map(([m, lbl]) => {
              const active = profile.militaryStatus === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => onUpdateProfile({ ...profile, militaryStatus: m })}
                  style={[
                    styles.togglePill,
                    { flex: 1, backgroundColor: active ? theme.primary : theme.surfaceAlt },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : theme.textMuted }}>
                    {lbl}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Pressable
        onPress={() => toggleSection('ekpss')}
        style={[
          styles.rowCard,
          { backgroundColor: theme.surface, borderColor: openSection === 'ekpss' ? theme.heroBlue : theme.border },
        ]}
      >
        <View style={[styles.rowIconBox, { backgroundColor: theme.surfaceAlt }]}>
          <Ionicons name="medkit-outline" size={20} color={theme.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Engelli raporu (EKPSS)</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            {profile.isEkpssCandidate
              ? `EKPSS adayı · Puan: ${profile.scores.EKPSS}`
              : 'Raporun varsa buradan ekle'}
          </Text>
        </View>
        <Ionicons
          name={openSection === 'ekpss' ? 'chevron-up' : 'chevron-forward'}
          size={17}
          color={theme.textMuted}
        />
      </Pressable>

      {openSection === 'ekpss' && (
        <View style={[styles.editorCard, { backgroundColor: theme.surface, borderColor: theme.heroBlue }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.text }]}>EKPSS Adayıyım</Text>
              <Text style={[styles.switchSub, { color: theme.textMuted }]}>
                Normal KPSS puanlarından ayrı EKPSS kadrolarını açar.
              </Text>
            </View>
            <Switch
              value={profile.isEkpssCandidate}
              onValueChange={(v) => onUpdateProfile({ ...profile, isEkpssCandidate: v })}
              trackColor={{ true: theme.primary }}
            />
          </View>
          {profile.isEkpssCandidate && (
            <View>
              <Text style={[styles.label, { color: theme.textMuted }]}>EKPSS Puanın</Text>
              <TextInput
                keyboardType="decimal-pad"
                value={scoreInputs.EKPSS}
                placeholder="Örn: 79,5"
                placeholderTextColor={theme.textMuted}
                onChangeText={(v) => {
                  const cleaned = v.replace(/[^0-9.,]/g, '');
                  setScoreInputs((prev) => ({ ...prev, EKPSS: cleaned }));
                  updateScore('EKPSS', cleaned);
                }}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
          )}
        </View>
      )}

      {/* HESAP */}
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>HESAP</Text>

      {authSession ? (
        <View style={[styles.accountCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.rowIconBox, { backgroundColor: theme.successSoft }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={theme.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>{providerLabel}</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={1}>
                {authSession.user.email}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Pressable
              onPress={onSignOut}
              style={[
                styles.accountBtn,
                { flex: 1, backgroundColor: theme.surfaceAlt, borderColor: theme.border },
              ]}
            >
              <Ionicons name="log-out-outline" size={15} color={theme.text} />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text }}>Çıkış Yap</Text>
            </Pressable>
            <Pressable
              onPress={confirmDeleteAccount}
              disabled={deleting}
              style={[
                styles.accountBtn,
                { backgroundColor: theme.dangerSoft, borderColor: theme.danger, paddingHorizontal: 14 },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.danger }}>
                {deleting ? 'Siliniyor…' : 'Hesabı Sil'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={onOpenAuth}
          style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={[styles.rowIconBox, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="person-add-outline" size={20} color={theme.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Hesabınla yedekle / Giriş yap</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              Apple, Google veya 6 haneli e-posta kodu ile profilini bulutta sakla
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
        </Pressable>
      )}

      {/* ÜYELİĞİN — Özgün Kadro Baykuşu Altın-Lacivert Kartı */}
      <Pressable
        onPress={onOpenPaywall}
        style={[
          styles.membershipCard,
          {
            backgroundColor: subscription.active ? theme.success : theme.navy,
            borderWidth: 1,
            borderColor: subscription.active ? theme.success : 'rgba(245, 183, 0, 0.45)',
          },
        ]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.membershipEyebrow, { color: subscription.active ? '#E6F7F5' : '#FFD966' }]}>
            BAYKUŞ PRO ÜYELİĞİ
          </Text>
          <Text style={styles.membershipTitle}>
            {subscription.active
              ? `Aktif Paket: ${activePlanTitle || 'Pro'}`
              : 'Baykuş Pro’yu Keşfet (₺99,99’dan)'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#FFD966" />
      </Pressable>

      {/* Uygulama Tanıtım Turu */}
      {onStartFeatureTour && (
        <Pressable
          onPress={onStartFeatureTour}
          style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={[styles.rowIconBox, { backgroundColor: theme.goldSoft }]}>
            <Ionicons name="compass-outline" size={20} color={theme.goldText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Uygulama tanıtım turunu izle</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              Tüm özellikleri adım adım tanıtım bulutlarıyla gez
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
        </Pressable>
      )}

      {/* Bildirimler & Gece Teması */}
      {onOpenNotifications && (
        <Pressable
          onPress={onOpenNotifications}
          style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <View style={[styles.rowIconBox, { backgroundColor: theme.surfaceAlt }]}>
            <Ionicons name="notifications-outline" size={20} color={theme.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Bildirimler</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              Yeni ilan, başvuru açıldı, son gün alarmları
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
        </Pressable>
      )}

      <Pressable
        onPress={onToggleTheme}
        style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <View style={[styles.rowIconBox, { backgroundColor: theme.surfaceAlt }]}>
          <Ionicons
            name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={20}
            color={theme.text}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Görünüm</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            {theme.mode === 'dark' ? 'Gece Baykuşu (Koyu Tema) aktif' : 'Aydınlık Tema aktif'}
          </Text>
        </View>
        <Ionicons name="swap-horizontal-outline" size={18} color={theme.textMuted} />
      </Pressable>

      <Pressable
        onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
        style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <View style={[styles.rowIconBox, { backgroundColor: theme.surfaceAlt }]}>
          <Ionicons name="lock-closed-outline" size={19} color={theme.textMuted} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowTitle, { color: theme.text }]}>Gizlilik & KVKK</Text>
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>
            kadrobaykusu@gmail.com · Resmî kaynak doğrulaması
          </Text>
        </View>
        <Ionicons name="open-outline" size={16} color={theme.textMuted} />
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
    gap: 12,
  },
  contentDesktop: {
    paddingHorizontal: 24,
    paddingTop: 20,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  headerWrap: {
    gap: 6,
    marginBottom: 2,
  },
  titleUnderlineWrap: {
    alignSelf: 'flex-start',
  },
  bigTitle: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.9,
  },
  greenArcLine: {
    height: 3.5,
    width: '100%',
    borderRadius: 999,
    marginTop: 2,
  },
  subCaption: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  quickWizardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  careerHero: {
    borderRadius: 26,
    padding: 20,
    gap: 16,
  },
  careerHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  careerEyebrow: {
    color: 'rgba(255,255,255,0.76)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  careerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pctPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#E9F8EE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pctPillText: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  careerDesc: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    lineHeight: 18,
  },
  careerAvatarBadge: {
    width: 78,
    height: 78,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  careerOwlImg: {
    width: 66,
    height: 66,
    borderRadius: 18,
  },
  careerCheckDot: {
    position: 'absolute',
    right: -4,
    top: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  careerInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 13,
  },
  careerInnerIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  careerInnerTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  careerInnerSub: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 12.5,
    marginTop: 1,
  },
  sectionEyebrow: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 6,
  },
  grid2: {
    flexDirection: 'row',
    gap: 10,
  },
  squareTile: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  squareTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileEyebrow: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  tileBigValue: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  tileFoot: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  compactCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
  },
  rowIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  rowSub: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  accountCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  accountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  membershipCard: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  membershipEyebrow: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  membershipTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  editorCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    gap: 10,
  },
  editorTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    fontWeight: '600',
  },
  eduRow: {
    flexDirection: 'row',
    gap: 7,
  },
  togglePill: {
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 12,
    marginTop: 1,
    lineHeight: 16,
  },
});
