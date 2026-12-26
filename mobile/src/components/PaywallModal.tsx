import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemePalette } from '../theme';
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL } from '../config';

export type SubscriptionPlanId = 'free' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

export interface SubscriptionState {
  planId: SubscriptionPlanId;
  active: boolean;
  activatedAt?: string;
  expiresAt?: string;
}

export interface PlanOption {
  id: Exclude<SubscriptionPlanId, 'free'>;
  sku: string;
  title: string;
  periodLabel: string;
  priceTotal: string;
  priceMonthly: string;
  discountBadge?: string;
  highlightTag?: string;
  days: number;
}

export const SUBSCRIPTION_PLANS: PlanOption[] = [
  {
    id: 'monthly',
    sku: 'com.kadrobaykusu.pro.monthly',
    title: 'Aylık Paket',
    periodLabel: '1 Ay',
    priceTotal: '₺99,99',
    priceMonthly: '₺99,99 / ay',
    days: 30,
  },
  {
    id: 'quarterly',
    sku: 'com.kadrobaykusu.pro.quarterly',
    title: '3 Aylık Paket',
    periodLabel: '3 Ay',
    priceTotal: '₺249,99',
    priceMonthly: '₺83,33 / ay',
    discountBadge: '%17 İndirim',
    days: 90,
  },
  {
    id: 'semiannual',
    sku: 'com.kadrobaykusu.pro.semiannual',
    title: '6 Aylık Paket',
    periodLabel: '6 Ay',
    priceTotal: '₺449,99',
    priceMonthly: '₺75,00 / ay',
    discountBadge: '%25 İndirim',
    highlightTag: '⭐ En Popüler',
    days: 180,
  },
  {
    id: 'yearly',
    sku: 'com.kadrobaykusu.pro.yearly',
    title: 'Yıllık Paket',
    periodLabel: '12 Ay',
    priceTotal: '₺749,99',
    priceMonthly: '₺62,50 / ay',
    discountBadge: '%37 İndirim',
    highlightTag: '👑 En Avantajlı',
    days: 365,
  },
];

interface PaywallModalProps {
  visible: boolean;
  theme: ThemePalette;
  currentPlan: SubscriptionState;
  livePrices?: Partial<Record<PlanOption['id'], string>>;
  contextFeature?: string | null;
  statusMessage?: string | null;
  loading?: boolean;
  onClose: () => void;
  onActivatePlan: (plan: PlanOption) => void;
  onRestorePurchases: () => void;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  visible,
  theme,
  currentPlan,
  livePrices,
  contextFeature,
  statusMessage,
  loading = false,
  onClose,
  onActivatePlan,
  onRestorePurchases,
}) => {
  const [selectedId, setSelectedId] = useState<PlanOption['id']>('semiannual');
  const selectedPlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedId) || SUBSCRIPTION_PLANS[2];
  const selectedDisplayPrice = livePrices?.[selectedPlan.id] || selectedPlan.priceTotal;
  const isWeb = Platform.OS === 'web';

  const benefits = [
    'Her açılışta değişen mülakat soruları ve sınırsız yeni soru üretimi',
    'Tüm süreli deneme sınavları (Adalet, Genel Kamu ve Hata Defteri sınavı)',
    'Yanlış yaptığın her sorunun altında açıklamalı çözümü ve tekrar defteri',
    'Katiplik klavye testinde 6 hukuk metni ve kendi metninle çalışma',
    'ÖSYM taslak tercih listesi ve sözlü mülakat provası',
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={{ flex: 1, backgroundColor: theme.bg }}>
        {/* Üst Çubuk */}
        <View
          style={[
            styles.topBar,
            { backgroundColor: theme.navy, borderBottomColor: 'rgba(245,183,0,0.35)' },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <Image
              source={require('../../assets/owl-mascot.png')}
              style={styles.topMascot}
            />
            <View>
              <Text style={{ color: '#FFD966', fontSize: 16, fontWeight: '900' }}>
                Kadro Baykuşu Pro
              </Text>
              <Text style={{ color: '#CBD5E1', fontSize: 11.5 }}>
                Sınırsız deneme sınavı, klavye çalışması ve tercih desteği
              </Text>
            </View>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {contextFeature && (
            <View
              style={[
                styles.contextBanner,
                { backgroundColor: theme.goldSoft, borderColor: theme.gold },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.goldText }}>
                🔒 “{contextFeature}” özelliği Baykuş Pro üyelerine açıktır.
              </Text>
            </View>
          )}

          {/* Ücretsiz vs Pro Şeffaflık Notu */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Baykuş Pro ile Neler Açılır?
            </Text>
            <View style={{ gap: 8 }}>
              {benefits.map((b) => (
                <Text key={b} style={{ fontSize: 12.5, color: theme.text, lineHeight: 18 }}>
                  {b}
                </Text>
              ))}
            </View>
            <View
              style={{
                backgroundColor: theme.successSoft,
                borderRadius: 10,
                padding: 9,
                marginTop: 4,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.success }}>
                ✓ 81 il KPSS, Valilik, Adliye, Belediye ilanları, resmi başvuru yönlendirmeleri ve temel deneme sınavları her zaman ÜCRETSİZDİR.
              </Text>
            </View>
          </View>

          {/* 4 Paket Seçeneği: Aylık • 3 Aylık • 6 Aylık • Yıllık */}
          <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 2 }]}>
            Sana uygun paketi seç
          </Text>

          <View style={{ gap: 9 }}>
            {SUBSCRIPTION_PLANS.map((plan) => {
              const selected = plan.id === selectedId;
              const isCurrent = currentPlan.active && currentPlan.planId === plan.id;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => setSelectedId(plan.id)}
                  style={[
                    styles.planCard,
                    {
                      backgroundColor: selected ? theme.goldSoft : theme.surface,
                      borderColor: selected ? '#F5B700' : theme.border,
                      borderWidth: selected ? 2 : 1,
                    },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View
                      style={[
                        styles.radioOuter,
                        { borderColor: selected ? '#D49A00' : theme.border },
                      ]}
                    >
                      {selected && <View style={styles.radioInner} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 14.5, fontWeight: '900', color: theme.text }}>
                          {plan.title}
                        </Text>
                        {plan.highlightTag && (
                          <View style={styles.tagGold}>
                            <Text style={{ fontSize: 10, fontWeight: '900', color: '#0B2545' }}>
                              {plan.highlightTag}
                            </Text>
                          </View>
                        )}
                        {isCurrent && (
                          <View style={[styles.tagActive, { backgroundColor: theme.success }]}>
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>
                              Aktif
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2 }}>
                        {plan.priceMonthly} {plan.discountBadge ? `• ${plan.discountBadge}` : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 17, fontWeight: '900', color: theme.primary }}>
                      {livePrices?.[plan.id] || plan.priceTotal}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }}>{plan.periodLabel}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {statusMessage && (
            <View
              style={[
                styles.contextBanner,
                { backgroundColor: theme.primarySoft, borderColor: theme.primary },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text, lineHeight: 18 }}>
                ℹ️ {statusMessage}
              </Text>
            </View>
          )}

          {/* Satın Alma CTA */}
          <Pressable
            onPress={() => onActivatePlan(selectedPlan)}
            disabled={loading}
            style={[styles.ctaBtn, { opacity: loading ? 0.75 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#FFD966" size="small" />
            ) : (
              <>
                <Text style={styles.ctaBtnText}>
                  👑 {selectedPlan.title} Başlat ({selectedDisplayPrice})
                </Text>
                <Text style={styles.ctaSubText}>
                  {isWeb
                    ? 'Shopier 3D Secure kartla güvenli ödeme • Web ve mobilde ortak geçerli'
                    : 'Apple App Store / Google Play güvenli ödeme • İstediğin zaman iptal et'}
                </Text>
              </>
            )}
          </Pressable>

          {/* Mağaza Zorunlu Alt Bağlantılar (App Store & Google Play & Shopier Uyumu) */}
          <View style={[styles.footerLinks, { flexWrap: 'wrap' }]}>
            <Pressable onPress={onRestorePurchases}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                {isWeb ? 'Hesap Üyeliğini Kontrol Et' : 'Satın Alımları Geri Yükle'}
              </Text>
            </Pressable>
            <Text style={{ color: theme.textMuted }}>•</Text>
            <Pressable onPress={() => Linking.openURL(TERMS_OF_USE_URL)}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>
                Kullanım Koşulları & İade
              </Text>
            </Pressable>
            <Text style={{ color: theme.textMuted }}>•</Text>
            <Pressable onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>
                Gizlilik & KVKK
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.legalNote, { color: theme.textMuted }]}>
            {isWeb
              ? `Web üzerinden alınan Baykuş Pro üyeliği hesabınıza tanımlanır ve hem web sitesinde hem iPhone / Android uygulamalarında ortak kullanılır. Paket kodu: ${selectedPlan.sku}.`
              : `Abonelikler Google Play veya Apple App Store hesabınız üzerinden faturalandırılır; dönem bitiminden en az 24 saat önce iptal edilmediği sürece otomatik yenilenir. Mağaza ürün kimliği: ${selectedPlan.sku}.`}
          </Text>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1.2,
  },
  topMascot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.6,
    borderColor: '#F5B700',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: 16,
    paddingBottom: 42,
    gap: 12,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  contextBanner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
  },
  planCard: {
    borderRadius: 15,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#D49A00',
  },
  tagGold: {
    backgroundColor: '#F5B700',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tagActive: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  ctaBtn: {
    backgroundColor: '#0B2545',
    borderWidth: 1.5,
    borderColor: '#F5B700',
    borderRadius: 15,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaBtnText: {
    color: '#FFD966',
    fontSize: 15,
    fontWeight: '900',
  },
  ctaSubText: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 2,
  },
  footerLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  legalNote: {
    fontSize: 10.5,
    lineHeight: 15,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
