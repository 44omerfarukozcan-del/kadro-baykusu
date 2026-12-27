import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemePalette } from '../theme';

export type TourTabKey = 'feed' | 'matched' | 'track' | 'tools' | 'ai' | 'profile';

export interface FeatureTourStep {
  id: string;
  tab: TourTabKey;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  icon: keyof typeof Ionicons.glyphMap;
  /** Mobilde 0..4 alt sekme sütunu, 'top-ai' üst bardaki Baykuş AI hapı */
  mobilePointer: 0 | 1 | 2 | 3 | 4 | 'top-ai';
}

export const FEATURE_TOUR_STEPS: FeatureTourStep[] = [
  {
    id: 'feed',
    tab: 'feed',
    eyebrow: 'CANLI RESMÎ İLANLAR',
    title: '81 ilin resmî kamu ilanları tek akışta',
    description:
      'Resmî Gazete, SBB Kamu İlan, 81 Valilik, belediyeler ve Adalet ilanları her 10 dakikada taranır. Filtrele ve arama ile 1 kontenjanlı yerel fırsatları bile anında yakalarsın.',
    highlights: ['Canlı PDF doğrulama', '81 İl & İlçeler', 'Son gün uyarısı'],
    icon: 'document-text-outline',
    mobilePointer: 0,
  },
  {
    id: 'matched',
    tab: 'matched',
    eyebrow: 'MİLİMETRİK EŞLEŞTİRME',
    title: 'Sana uyan kadroları saniyeler içinde gör',
    description:
      'Bölümün, KPSS puanın, doğum tarihin ve sertifikalarına göre başvurabileceğin tüm ilanları ve yalnızca 1 şartla kaçırdığın fırsatları ayrı ayrı listeleriz.',
    highlights: ['ÖSYM bölüm kodu', 'Gün bazlı yaş kontrolü', 'Eksik belge radarı'],
    icon: 'shield-checkmark-outline',
    mobilePointer: 1,
  },
  {
    id: 'track',
    tab: 'track',
    eyebrow: 'BAŞVURU & YEDEK TAKİBİ',
    title: 'Evraklarını ve mülakat aşamalarını takip et',
    description:
      'Başvurduğun ilanların e-Devlet evrak listesini işaretle, mülakat ve yedek çağrısı aşamalarını takip et, tek dokunuşla takvimine hatırlatıcı ekle.',
    highlights: ['e-Devlet evrak listesi', 'Yedek takip alarmı', '48 saat takvim uyarısı'],
    icon: 'clipboard-outline',
    mobilePointer: 2,
  },
  {
    id: 'tools',
    tab: 'tools',
    eyebrow: 'TÜM KPSS & MÜLAKAT ARAÇLARI',
    title: 'Mülakat, Katiplik Pro, Puan & 30’lu Tercih',
    description:
      'Kamu mülakatı soruları, 3 dk 90 kelime Katiplik Pro klavye sınavı, GY/GK puan hesaplayıcı, branş sırası, 30’lu tercih ve ÖSYM nitelik kodları tek menüde.',
    highlights: ['Katiplik Pro (F & Q)', 'Mülakat denemeleri', 'ÖSYM Nitelik Sözlüğü'],
    icon: 'grid-outline',
    mobilePointer: 3,
  },
  {
    id: 'ai',
    tab: 'ai',
    eyebrow: 'BAYKUŞ AI ASİSTAN',
    title: 'İlan çözümle, mülakat provası ve tercih taslağı yap',
    description:
      'Herhangi bir ilan metnini yapıştırıp sana uyup uymadığını sorabilir, komisyon mülakatı provası yapabilir veya puanına göre akıllı tercih sırası oluşturabilirsin.',
    highlights: ['İlan PDF / metin analizi', 'Komisyon provası', 'Akıllı tercih taslağı'],
    icon: 'sparkles-outline',
    mobilePointer: 'top-ai',
  },
  {
    id: 'profile',
    tab: 'profile',
    eyebrow: 'HEMEN BAŞLA',
    title: 'Profilini 30 saniyede doldur, eşleşmeler açılsın',
    description:
      'Eğitim düzeyini, bölümünü, KPSS puanını ve belgelerini girdiğinde tüm ilanlar ve uyarılar anında sana özel hesaplanır. İstediğin zaman güncelleyebilirsin.',
    highlights: ['714 YÖK/MEB bölümü', '28+ kamu belgesi', 'Ücretsiz temel eşleşme'],
    icon: 'person-outline',
    mobilePointer: 4,
  },
];

interface FeatureTourOverlayProps {
  visible: boolean;
  stepIndex: number;
  isDesktop: boolean;
  isProfileBlank: boolean;
  theme: ThemePalette;
  onStepChange: (nextIndex: number) => void;
  onSkip: () => void;
  onComplete: (openProfileSetup: boolean) => void;
}

export const FeatureTourOverlay: React.FC<FeatureTourOverlayProps> = ({
  visible,
  stepIndex,
  isDesktop,
  isProfileBlank,
  theme,
  onStepChange,
  onSkip,
  onComplete,
}) => {
  if (!visible) return null;

  const total = FEATURE_TOUR_STEPS.length;
  const safeIdx = Math.max(0, Math.min(total - 1, stepIndex));
  const step = FEATURE_TOUR_STEPS[safeIdx];
  const isFirst = safeIdx === 0;
  const isLast = safeIdx === total - 1;
  const isTopAnchored = isDesktop || step.mobilePointer === 'top-ai';

  // Mobilde alt sekme barındaki hedef sekmenin tam üstüne ok hizalama (5 sekme => %10, %30, %50, %70, %90)
  const bottomCaretLeftPct =
    typeof step.mobilePointer === 'number'
      ? `${step.mobilePointer * 20 + 10}%`
      : '50%';

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      {/* Hafif karartma perdesi — arka plandaki gerçek ekran görünmeye devam eder */}
      <Pressable
        style={styles.scrim}
        onPress={() => {
          if (!isLast) onStepChange(safeIdx + 1);
        }}
        accessibilityLabel="Tanıtım arka planı"
      />

      {/* Yüzen Tanıtım Bulutu (Speech Bubble Cloud) */}
      <View
        pointerEvents="box-none"
        style={[
          styles.cloudAnchor,
          isDesktop
            ? styles.cloudAnchorDesktop
            : isTopAnchored
              ? styles.cloudAnchorMobileTop
              : styles.cloudAnchorMobileBottom,
        ]}
      >
        <View style={styles.bubbleWrapper}>
          {/* Üstten bakan konuşma balonu oku (Masaüstü veya Mobil AI sekmesi) */}
          {isTopAnchored && (
            <View
              style={[
                styles.caretUp,
                { backgroundColor: theme.navy },
                isDesktop ? { alignSelf: 'center' } : { alignSelf: 'flex-end', marginRight: 66 },
              ]}
            />
          )}

          {/* Ana Bulut Kartı */}
          <View
            style={[
              styles.cloudCard,
              {
                backgroundColor: theme.navy,
                borderColor: 'rgba(245, 183, 0, 0.58)',
              },
            ]}
          >
            {/* Üst Satır: Baykuş Maskotu + Adım Sayacı + Geç Tuşu */}
            <View style={styles.topRow}>
              <View style={styles.brandBadgeRow}>
                <View style={styles.owlRing}>
                  <Image
                    source={require('../../assets/owl-mascot.png')}
                    style={styles.owlAvatar}
                  />
                </View>
                <View style={styles.stepPill}>
                  <Ionicons name={step.icon} size={12} color="#0B2545" />
                  <Text style={styles.stepPillText}>
                    {safeIdx + 1} / {total} · {step.eyebrow}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={onSkip}
                style={({ pressed }) => [styles.skipBtn, { opacity: pressed ? 0.7 : 1 }]}
                accessibilityLabel="Tanıtımı geç"
              >
                <Text style={styles.skipBtnText}>Geç</Text>
                <Ionicons name="close" size={14} color="rgba(255,255,255,0.85)" />
              </Pressable>
            </View>

            {/* Başlık & Açıklama */}
            <Text style={styles.title}>{step.title}</Text>
            <Text style={styles.desc}>{step.description}</Text>

            {/* Özellik Hapları */}
            <View style={styles.highlightsWrap}>
              {step.highlights.map((h) => (
                <View key={h} style={styles.highlightPill}>
                  <Ionicons name="checkmark-circle" size={12} color="#FFD966" />
                  <Text style={styles.highlightText}>{h}</Text>
                </View>
              ))}
            </View>

            {/* Alt Satır: İlerleme Noktaları + Geri / İleri Butonları */}
            <View style={styles.footerRow}>
              <View style={styles.dotsRow}>
                {FEATURE_TOUR_STEPS.map((s, idx) => (
                  <Pressable
                    key={s.id}
                    onPress={() => onStepChange(idx)}
                    style={[
                      styles.dot,
                      idx === safeIdx ? styles.dotActive : styles.dotIdle,
                    ]}
                    accessibilityLabel={`Adım ${idx + 1}`}
                  />
                ))}
              </View>

              <View style={styles.navBtns}>
                {!isFirst && (
                  <Pressable
                    onPress={() => onStepChange(safeIdx - 1)}
                    style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.75 : 1 }]}
                  >
                    <Ionicons name="arrow-back" size={14} color="#FFFFFF" />
                    <Text style={styles.backBtnText}>Geri</Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    if (isLast) {
                      onComplete(isProfileBlank);
                    } else {
                      onStepChange(safeIdx + 1);
                    }
                  }}
                  style={({ pressed }) => [styles.nextBtn, { opacity: pressed ? 0.88 : 1 }]}
                >
                  <Text style={styles.nextBtnText}>
                    {isLast ? (isProfileBlank ? 'Profilimi Doldur' : 'Başla') : 'İleri'}
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color="#0B2545" />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Alttan hedef sekmeyi işaret eden konuşma balonu oku (Mobil alt bar) */}
          {!isTopAnchored && (
            <View style={styles.caretDownTrack} pointerEvents="none">
              <View
                style={[
                  styles.caretDown,
                  { backgroundColor: theme.navy, left: bottomCaretLeftPct as `${number}%` },
                ]}
              />
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 950,
    elevation: 40,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 19, 38, 0.42)',
  },
  cloudAnchor: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  cloudAnchorMobileBottom: {
    bottom: Platform.OS === 'web' ? 76 : 82,
  },
  cloudAnchorMobileTop: {
    top: Platform.OS === 'web' ? 68 : 74,
  },
  cloudAnchorDesktop: {
    top: 78,
  },
  bubbleWrapper: {
    width: '100%',
    maxWidth: 440,
  },
  cloudCard: {
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.34,
    shadowRadius: 22,
    elevation: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  owlRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: '#FFD966',
    overflow: 'hidden',
    backgroundColor: '#13315C',
  },
  owlAvatar: {
    width: '100%',
    height: '100%',
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFD966',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 1,
  },
  stepPillText: {
    color: '#0B2545',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  skipBtnText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 11.5,
    fontWeight: '800',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  desc: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12.8,
    lineHeight: 18.5,
  },
  highlightsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  highlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 217, 102, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 217, 102, 0.3)',
  },
  highlightText: {
    color: '#FFE799',
    fontSize: 11,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  dotActive: {
    width: 20,
    backgroundColor: '#FFD966',
  },
  dotIdle: {
    width: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  navBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  backBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8.5,
    borderRadius: 999,
    backgroundColor: '#FFD966',
  },
  nextBtnText: {
    color: '#0B2545',
    fontSize: 12.8,
    fontWeight: '900',
  },
  caretUp: {
    width: 14,
    height: 14,
    backgroundColor: '#0B2545',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: 'rgba(245, 183, 0, 0.58)',
    transform: [{ rotate: '45deg' }],
    marginBottom: -7,
    zIndex: 2,
  },
  caretDownTrack: {
    position: 'relative',
    height: 12,
    width: '100%',
  },
  caretDown: {
    position: 'absolute',
    top: -7,
    marginLeft: -7,
    width: 14,
    height: 14,
    backgroundColor: '#0B2545',
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: 'rgba(245, 183, 0, 0.58)',
    transform: [{ rotate: '45deg' }],
  },
});
