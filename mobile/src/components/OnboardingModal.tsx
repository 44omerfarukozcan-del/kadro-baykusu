import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EducationLevel, UserProfile } from '../types';
import { ThemePalette } from '../theme';
import { TURKISH_CITIES } from '../data/announcements';
import { FULL_DEPARTMENT_OPTIONS } from '../data/departmentsCatalog';
import { DepartmentPickerField } from './DepartmentPickerField';

interface OnboardingModalProps {
  visible: boolean;
  initialProfile: UserProfile;
  theme: ThemePalette;
  onComplete: (profile: UserProfile) => void;
  onDismiss?: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  visible,
  initialProfile,
  theme,
  onComplete,
  onDismiss,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [citySearch, setCitySearch] = useState('');
  const [draft, setDraft] = useState<UserProfile>(initialProfile);
  const [scoreText, setScoreText] = useState('');

  const scoreKey =
    draft.educationLevel === 'lisans'
      ? 'P3'
      : draft.educationLevel === 'onlisans'
        ? 'P93'
        : 'P94';

  useEffect(() => {
    if (visible) {
      setDraft(initialProfile);
      const initKey =
        initialProfile.educationLevel === 'lisans'
          ? 'P3'
          : initialProfile.educationLevel === 'onlisans'
            ? 'P93'
            : 'P94';
      setScoreText(initialProfile.scores[initKey] > 0 ? String(initialProfile.scores[initKey]) : '');
      setStep(1);
    }
  }, [visible, initialProfile]);

  const finish = () => {
    onComplete({ ...draft, onboardingCompleted: true });
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.backdrop}>
        <View style={[styles.box, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.topRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="compass" size={22} color={theme.primary} />
              <Text style={[styles.brand, { color: theme.text }]}>Kadro Baykuşu Kurulumu</Text>
            </View>
            <Pressable onPress={() => (onDismiss ? onDismiss() : finish())}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>
                Sonra Gir →
              </Text>
            </Pressable>
          </View>

          {/* Adım Çubuğu */}
          <View style={styles.stepBars}>
            {[1, 2, 3].map((s) => (
              <View
                key={s}
                style={[
                  styles.stepBar,
                  { backgroundColor: s <= step ? theme.primary : theme.border },
                ]}
              />
            ))}
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {step === 1 && (
              <View style={{ gap: 10 }}>
                <Text style={[styles.heading, { color: theme.text }]}>
                  1/3 — Eğitim Düzeyin ve Bölümün
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]}>
                  Bölümünü seçtiğinde ÖSYM nitelik kodların (4001/3001/2001 + bölüm kodu) otomatik eşlenir.
                </Text>

                <TextInput
                  value={draft.fullName}
                  onChangeText={(v) => setDraft({ ...draft, fullName: v })}
                  placeholder="Adın Soyadın"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
                />

                <View style={styles.row3}>
                  {(
                    [
                      ['lisans', 'Lisans (P3)'],
                      ['onlisans', 'Önlisans (P93)'],
                      ['ortaogretim', 'Lise (P94)'],
                    ] as Array<[EducationLevel, string]>
                  ).map(([lvl, lbl]) => (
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
                        const nextKey = lvl === 'lisans' ? 'P3' : lvl === 'onlisans' ? 'P93' : 'P94';
                        setScoreText(draft.scores[nextKey] > 0 ? String(draft.scores[nextKey]) : '');
                        setDraft({
                          ...draft,
                          educationLevel: lvl,
                          departmentCode: first.code,
                          departmentName: first.name,
                          isAGroupCandidate: isLisans ? draft.isAGroupCandidate : false,
                          scores: isLisans ? draft.scores : { ...draft.scores, P48: 0 },
                        });
                      }}
                      style={[
                        styles.pillBtn,
                        { backgroundColor: draft.educationLevel === lvl ? theme.primary : theme.surfaceAlt },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: draft.educationLevel === lvl ? '#FFFFFF' : theme.textMuted,
                        }}
                      >
                        {lbl}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <DepartmentPickerField
                  educationLevel={draft.educationLevel}
                  selectedCode={draft.departmentCode}
                  selectedName={draft.departmentName}
                  theme={theme}
                  onSelect={(dept) =>
                    setDraft({ ...draft, departmentCode: dept.code, departmentName: dept.name })
                  }
                />
              </View>
            )}

            {step === 2 && (
              <View style={{ gap: 10 }}>
                <Text style={[styles.heading, { color: theme.text }]}>
                  2/3 — KPSS Puanın, Yaşın ve Şehrin
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]}>
                  Doğum tarihine göre yaş şartını gün gün kontrol eder, puanına uyan ilanları çıkarırız.
                </Text>

                <Text style={[styles.lbl, { color: theme.textMuted }]}>KPSS {scoreKey} Puanın</Text>
                <TextInput
                  keyboardType="decimal-pad"
                  value={scoreText}
                  placeholder="Örn: 76,5"
                  placeholderTextColor={theme.textMuted}
                  onChangeText={(v) => {
                    const cleaned = v.replace(/[^0-9.,]/g, '');
                    setScoreText(cleaned);
                    const num = parseFloat(cleaned.replace(',', '.'));
                    setDraft({
                      ...draft,
                      scores: {
                        ...draft.scores,
                        [scoreKey]: Number.isNaN(num) ? 0 : Math.min(100, Math.max(0, num)),
                      },
                    });
                  }}
                  style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
                />

                <Text style={[styles.lbl, { color: theme.textMuted }]}>Doğum Tarihin (YYYY-AA-GG)</Text>
                <TextInput
                  value={draft.birthDate}
                  onChangeText={(v) => setDraft({ ...draft, birthDate: v })}
                  placeholder="1998-05-14"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
                />

                <Text style={[styles.lbl, { color: theme.textMuted }]}>
                  İkamet Şehrin (81 İl — Seçili: {draft.residenceCity})
                </Text>
                <TextInput
                  value={citySearch}
                  onChangeText={setCitySearch}
                  placeholder="İl ara (örn: Ankara, İzmir, Samsun, Muğla)..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
                />
                <View style={styles.chipsWrap}>
                  {TURKISH_CITIES.filter((c) => {
                    if (c === 'Tüm Türkiye') return false;
                    const q = citySearch.trim().toLocaleLowerCase('tr-TR');
                    return !q || c.toLocaleLowerCase('tr-TR').includes(q);
                  })
                    .slice(0, 12)
                    .map((c) => (
                      <Pressable
                        key={c}
                        onPress={() => setDraft({ ...draft, residenceCity: c })}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: draft.residenceCity === c ? theme.accent : theme.surfaceAlt,
                            borderColor: draft.residenceCity === c ? theme.accent : theme.border,
                          },
                        ]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: draft.residenceCity === c ? '#FFFFFF' : theme.textMuted }}>
                          {c}
                        </Text>
                      </Pressable>
                    ))}
                </View>
              </View>
            )}

            {step === 3 && (
              <View style={{ gap: 10 }}>
                <Text style={[styles.heading, { color: theme.text }]}>
                  3/3 — 6225 Eşdeğerlik & Mevzuat Kalkanın
                </Text>
                <Text style={[styles.sub, { color: theme.textMuted }]}>
                  Rakiplerde olmayan akıllı kontroller: transkript bilgisayar dersi eşdeğerliği ve 4/B 1 yıl ceza koruması!
                </Text>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                      Transkriptimde Bilgisayar Dersi Aldım
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                      MEB sertifikası olmadan 6225 kadrolarını yakalar!
                    </Text>
                  </View>
                  <Switch
                    value={draft.hasTranscriptComputerCourse}
                    onValueChange={(v) => setDraft({ ...draft, hasTranscriptComputerCourse: v })}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                      B Sınıfı Sürücü Belgem Var
                    </Text>
                  </View>
                  <Switch
                    value={draft.driverLicenses.includes('B')}
                    onValueChange={(v) =>
                      setDraft({
                        ...draft,
                        driverLicenses: v ? ['B'] : [],
                      })
                    }
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.danger }}>
                      Şu an 4/B Sözleşmeli Çalışıyorum
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                      1 yıl istifa cezası kalkanını devreye alır.
                    </Text>
                  </View>
                  <Switch
                    value={draft.currentlyWorking4B}
                    onValueChange={(v) => setDraft({ ...draft, currentlyWorking4B: v })}
                  />
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            {step > 1 ? (
              <Pressable
                onPress={() => setStep((s) => (s === 3 ? 2 : 1))}
                style={[styles.backBtn, { borderColor: theme.border }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>← Geri</Text>
              </Pressable>
            ) : (
              <View />
            )}

            <Pressable
              onPress={() => (step < 3 ? setStep((s) => (s === 1 ? 2 : 3)) : finish())}
              style={[styles.nextBtn, { backgroundColor: theme.primary }]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                {step < 3 ? 'Devam Et →' : 'Profilimi Kaydet & İlanları Gör'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  box: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    maxHeight: '86%',
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brand: {
    fontSize: 16,
    fontWeight: '900',
  },
  stepBars: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  stepBar: {
    flex: 1,
    height: 5,
    borderRadius: 999,
  },
  body: {
    paddingBottom: 10,
  },
  heading: {
    fontSize: 16,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  lbl: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    fontWeight: '600',
  },
  row3: {
    flexDirection: 'row',
    gap: 7,
  },
  pillBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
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
    paddingVertical: 6,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    gap: 10,
  },
  backBtn: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  nextBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
