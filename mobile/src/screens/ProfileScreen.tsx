import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthSession, EducationLevel, UserProfile } from '../types';
import { ThemePalette } from '../theme';
import { TURKISH_CITIES } from '../data/announcements';
import { FULL_DEPARTMENT_OPTIONS } from '../data/departmentsCatalog';
import { DepartmentPickerField } from '../components/DepartmentPickerField';
import { PRIVACY_POLICY_URL } from '../config';
import { SUBSCRIPTION_PLANS, SubscriptionState } from '../components/PaywallModal';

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
  onDeleteAccount: () => void;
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
}) => {
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);

  const updateScore = (key: keyof UserProfile['scores'], val: string) => {
    const cleaned = val.replace(',', '.');
    const num = parseFloat(cleaned);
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

  const [cityQuery, setCityQuery] = useState('');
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

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hesap & Oturum Yönetimi (Apple • Google • E-posta Kodlu Giriş) */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {authSession ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: theme.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={
                    authSession.user.provider === 'apple'
                      ? 'logo-apple'
                      : authSession.user.provider === 'google'
                        ? 'logo-google'
                        : 'mail'
                  }
                  size={20}
                  color={theme.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                  {authSession.user.email}
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.success, fontWeight: '700' }}>
                  ✓{' '}
                  {authSession.user.provider === 'apple'
                    ? 'Apple ile bağlı'
                    : authSession.user.provider === 'google'
                      ? 'Google ile bağlı'
                      : 'E-posta ile giriş yapıldı'}{' '}
                  • Bilgilerin kayıtlı
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <Pressable
                onPress={onSignOut}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 11,
                  backgroundColor: theme.surfaceAlt,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              >
                <Ionicons name="log-out-outline" size={16} color={theme.text} />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                  Hesaptan Çıkış Yap
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  if (Platform.OS === 'web') {
                    if (!confirmDeleteStep) {
                      setConfirmDeleteStep(true);
                      return;
                    }
                    setConfirmDeleteStep(false);
                    onDeleteAccount();
                  } else {
                    Alert.alert(
                      'Hesabı Kalıcı Olarak Sil',
                      'Hesabınız ve buluttaki profil kaydınız kalıcı olarak silinecek. Devam etmek istiyor musunuz?',
                      [
                        { text: 'Vazgeç', style: 'cancel' },
                        { text: 'Evet, Sil', style: 'destructive', onPress: onDeleteAccount },
                      ]
                    );
                  }
                }}
                style={{
                  paddingHorizontal: 13,
                  paddingVertical: 10,
                  borderRadius: 11,
                  backgroundColor: theme.dangerSoft,
                  borderWidth: 1,
                  borderColor: theme.danger,
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.danger }}>
                  {confirmDeleteStep ? 'Emin misin? Onayla' : 'Hesabı Sil'}
                </Text>
              </Pressable>
            </View>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>
              Çıkış yapıp e-posta ile tekrar girdiğinde güvenliğin için e-postana yeni 6 haneli doğrulama kodu gönderilir.
            </Text>
          </>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="person-circle-outline" size={22} color={theme.primary} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>
                  Hesap Oluştur / Giriş Yap
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  Apple, Google veya 6 haneli e-posta kodu ile profilini bulutta sakla.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onOpenAuth}
              style={{
                backgroundColor: '#0B2545',
                borderRadius: 12,
                paddingVertical: 11,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '800' }}>
                Giriş Yap / Üye Ol (Apple • Google • E-posta)
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Baykuş Pro Üyelik Paketi Kartı */}
      <Pressable
        onPress={onOpenPaywall}
        style={[
          styles.card,
          {
            backgroundColor: subscription.active ? theme.successSoft : theme.goldSoft,
            borderColor: subscription.active ? theme.success : '#F5B700',
            borderWidth: 1.4,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '900',
                color: subscription.active ? theme.success : theme.goldText,
              }}
            >
              {subscription.active
                ? `👑 Baykuş Pro Aktif (${
                    SUBSCRIPTION_PLANS.find((p) => p.id === subscription.planId)?.title || 'Pro'
                  })`
                : '👑 Baykuş Pro’ya Geç (Aylık ₺99,99’dan)'}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.text, marginTop: 2, lineHeight: 16 }}>
              {subscription.active
                ? 'Tüm süreli mülakat sınavları, sınırsız soru üretimi ve Katiplik Klavye Pro açık.'
                : 'Aylık, 3 aylık, 6 aylık veya yıllık paketle tüm deneme sınavlarını ve klavye metinlerini aç.'}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: '#0B2545',
              paddingHorizontal: 11,
              paddingVertical: 7,
              borderRadius: 10,
            }}
          >
            <Text style={{ color: '#FFD966', fontSize: 11.5, fontWeight: '800' }}>
              {subscription.active ? 'Paketler' : 'İncele →'}
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Profil Üst Kartı */}
      <View
        style={[
          styles.headerCard,
          { backgroundColor: theme.navy, borderWidth: 1.2, borderColor: 'rgba(245, 183, 0, 0.4)' },
        ]}
      >
        <View style={[styles.avatar, { borderWidth: 1.8, borderColor: '#F5B700', backgroundColor: 'rgba(245, 183, 0, 0.16)' }]}>
          <Text style={[styles.avatarText, { color: '#FFD966' }]}>
            {(profile.fullName.trim() || authSession?.user.fullName || 'KB')
              .split(/\s+/)
              .filter(Boolean)
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerName}>
            {profile.fullName.trim() || authSession?.user.fullName || 'Misafir Aday'}
          </Text>
          <Text style={styles.headerMeta}>
            {profile.departmentCode} • {profile.departmentName}
          </Text>
          <Text style={styles.headerMeta}>
            Doğum: {profile.birthDate} • İkamet: {profile.residenceCity}
          </Text>
        </View>
        <Pressable
          onPress={onToggleTheme}
          style={[styles.themeBtn, { borderWidth: 1, borderColor: 'rgba(245, 183, 0, 0.45)' }]}
          accessibilityLabel="Gece Baykuşu Teması"
        >
          <Ionicons
            name={theme.mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color="#FFD966"
          />
        </Pressable>
      </View>

      {/* Temel Bilgiler & Eğitim */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.cardHead}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Eğitim, Bölüm & KPSS Puanların
          </Text>
          <Pressable onPress={onOpenOnboarding}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
              Hızlı Kurulum
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.label, { color: theme.textMuted }]}>Ad Soyad</Text>
        <TextInput
          value={profile.fullName}
          onChangeText={(v) => onUpdateProfile({ ...profile, fullName: v })}
          placeholder="Adın Soyadın"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
        />

        <Text style={[styles.label, { color: theme.textMuted }]}>Mezuniyet Düzeyi</Text>
        <View style={styles.row3}>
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
                  const firstDept =
                    defaultByLevel[lvl] ||
                    FULL_DEPARTMENT_OPTIONS.find((d) => d.edu === lvl)!;
                  onUpdateProfile({
                    ...profile,
                    educationLevel: lvl,
                    departmentCode: firstDept.code,
                    departmentName: firstDept.name,
                  });
                }}
                style={[
                  styles.segBtn,
                  { backgroundColor: active ? theme.primary : theme.surfaceAlt },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: active ? '#FFFFFF' : theme.textMuted,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: theme.textMuted }]}>
          Bölüm / Lise Alanı (YÖK & MEB Tam Liste)
        </Text>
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

        {/* Puan Girişleri */}
        <View style={styles.grid2}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Ana KPSS Puanı (
              {profile.educationLevel === 'lisans'
                ? 'P3'
                : profile.educationLevel === 'onlisans'
                  ? 'P93'
                  : 'P94'}
              )
            </Text>
            <TextInput
              keyboardType="decimal-pad"
              value={String(
                profile.educationLevel === 'lisans'
                  ? profile.scores.P3
                  : profile.educationLevel === 'onlisans'
                    ? profile.scores.P93
                    : profile.scores.P94
              )}
              onChangeText={(v) =>
                updateScore(
                  profile.educationLevel === 'lisans'
                    ? 'P3'
                    : profile.educationLevel === 'onlisans'
                      ? 'P93'
                      : 'P94',
                  v
                )
              }
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>KPSS A Grubu (P48)</Text>
            <TextInput
              keyboardType="decimal-pad"
              value={String(profile.scores.P48)}
              onChangeText={(v) => updateScore('P48', v)}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>

        <View style={styles.grid2}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Doğum Tarihi (YYYY-AA-GG)</Text>
            <TextInput
              value={profile.birthDate}
              onChangeText={(v) => onUpdateProfile({ ...profile, birthDate: v })}
              placeholder="1998-05-14"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.textMuted }]}>YDS / YÖKDİL Puanı</Text>
            <TextInput
              keyboardType="numeric"
              value={String(profile.ydsScore)}
              onChangeText={(v) =>
                onUpdateProfile({
                  ...profile,
                  ydsScore: Math.min(100, Math.max(0, Number(v) || 0)),
                })
              }
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>
      </View>

      {/* Sertifikalar, 6225 Eşdeğerlik & Ehliyet */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          Özel Nitelikler & 6225 Eşdeğerlik Ayarları
        </Text>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: theme.text }]}>
              MEB Onaylı 6225 Bilgisayar Sertifikam Var
            </Text>
            <Text style={[styles.switchSub, { color: theme.textMuted }]}>
              VHKİ ve Büro Personeli ilanlarında 🟢 tam onay verir.
            </Text>
          </View>
          <Switch
            value={profile.hasCert6225}
            onValueChange={(v) => onUpdateProfile({ ...profile, hasCert6225: v })}
            trackColor={{ true: theme.success }}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: theme.text }]}>
              Transkriptte Bilgisayar Dersi Aldım (6225 Eşdeğeri)
            </Text>
            <Text style={[styles.switchSub, { color: theme.textMuted }]}>
              Sertifikan yoksa bile 6225 şartını 🟡 eşdeğerlikle geçmeni sağlar.
            </Text>
          </View>
          <Switch
            value={profile.hasTranscriptComputerCourse}
            onValueChange={(v) => onUpdateProfile({ ...profile, hasTranscriptComputerCourse: v })}
            trackColor={{ true: theme.warning }}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: theme.text }]}>
              EKPSS Adayıyım (Engelli KPSS)
            </Text>
            <Text style={[styles.switchSub, { color: theme.textMuted }]}>
              Normal KPSS puanlarından tamamen ayrı EKPSS kadrolarını açar.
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
              value={String(profile.scores.EKPSS)}
              onChangeText={(v) => updateScore('EKPSS', v)}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        )}

        <Text style={[styles.label, { color: theme.textMuted }]}>Sürücü Belgelerin</Text>
        <View style={styles.chipsWrap}>
          {['B', 'C', 'D', 'E', 'A2'].map((lic) => {
            const active = profile.driverLicenses.includes(lic);
            return (
              <Pressable
                key={lic}
                onPress={() => toggleDriverLicense(lic)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : theme.surfaceAlt,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : theme.textMuted }}>
                  {lic} Sınıfı
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* İkamet & Hedef Şehirler (81 İl Tam Liste) */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          İkamet İli (81 İl — İŞKUR/SYDV İçin) & Hedef Şehirler
        </Text>
        <TextInput
          value={cityQuery}
          onChangeText={setCityQuery}
          placeholder="81 il içinde ara (örn: İzmir, Samsun, Tekirdağ, Rize)..."
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
          ]}
        />
        <Text style={[styles.label, { color: theme.textMuted }]}>
          MERNİS İkamet İlin: {profile.residenceCity}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {(cityQuery.trim()
            ? filtered81Cities
            : [profile.residenceCity, ...filtered81Cities.filter((c) => c !== profile.residenceCity)]
          )
            .slice(0, 24)
            .map((c) => {
              const active = profile.residenceCity === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => onUpdateProfile({ ...profile, residenceCity: c })}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.accent : theme.surfaceAlt,
                      borderColor: active ? theme.accent : theme.border,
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

        <Text style={[styles.label, { color: theme.textMuted, marginTop: 4 }]}>
          Bildirim Almak İstediğin Hedef Şehirler ({profile.preferredCities.join(', ')})
        </Text>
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

      {/* Atama Kısıtı Uyarıları */}
      <View style={[styles.card, { backgroundColor: theme.dangerSoft, borderColor: theme.danger }]}>
        <Text style={[styles.cardTitle, { color: theme.danger }]}>
          Atama Kısıtı Uyarıları
        </Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.switchTitle, { color: theme.text }]}>
              Şu An 4/B Sözleşmeli Çalışıyorum
            </Text>
            <Text style={[styles.switchSub, { color: theme.textMuted }]}>
              Yeni 4/B ilanlarda 1 yıl bekleme cezası uyarısını otomatik aktif eder.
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
              Bu KPSS Puanıyla Merkezi Atamaya Yerleştim
            </Text>
            <Text style={[styles.switchSub, { color: theme.textMuted }]}>
              ÖSYM merkezi alımlarda tekrar tercih kısıtını hatırlatır.
            </Text>
          </View>
          <Switch
            value={profile.placedViaCentralAtama}
            onValueChange={(v) => onUpdateProfile({ ...profile, placedViaCentralAtama: v })}
            trackColor={{ true: theme.danger }}
          />
        </View>
      </View>

      {/* KVKK & Şeffaflık Garantisi */}
      <View style={[styles.card, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Ionicons name="lock-closed" size={16} color={theme.success} />
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.success }}>
            Gizlilik ve Bilgilendirme
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.text, lineHeight: 18 }}>
          Kadro Baykuşu herhangi bir devlet kurumunun resmi uygulaması değildir. Girdiğin puan ve bölüm bilgileri sadece sana uyan ilanları göstermek için kullanılır; T.C. kimlik numarası, belge fotoğrafı veya başvuru ücreti istenmez.
        </Text>
        <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.primary, marginTop: 2 }}>
            Gizlilik Politikası ve Resmi Kaynak Beyanını Oku ↗
          </Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL('mailto:kadrobaykusu@gmail.com')}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginTop: 2 }}>
            ✉️ Destek & Veri Silme İletişim: kadrobaykusu@gmail.com
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 14,
    paddingBottom: 44,
    gap: 12,
  },
  headerCard: {
    borderRadius: 18,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'rgba(59, 130, 246, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  headerName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  headerMeta: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
  },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 9,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    fontWeight: '600',
  },
  row3: {
    flexDirection: 'row',
    gap: 7,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  grid2: {
    flexDirection: 'row',
    gap: 10,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchSub: {
    fontSize: 11.5,
    marginTop: 1,
    lineHeight: 16,
  },
});
