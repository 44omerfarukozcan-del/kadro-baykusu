import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, InstitutionCategory } from '../types';
import { ThemePalette } from '../theme';
import {
  FALLBACK_CHANNELS,
  LiveCrawlerSnapshot,
  submitOfficialAnnouncementToBackend,
  triggerLiveChannelScan,
} from '../services/apiClient';

interface LiveRadarModalProps {
  visible: boolean;
  snapshot: LiveCrawlerSnapshot | null;
  totalAnnouncements: number;
  microQuotaCount: number;
  theme: ThemePalette;
  onClose: () => void;
  onScanComplete: (snapshot: LiveCrawlerSnapshot, announcements?: Announcement[]) => void;
  onAnnouncementAdded: (announcement: Announcement) => void;
}

const SAMPLE_1_QUOTA_TEXT = `Bafra Belediyesi Başkanlığı 1 Adet 4/A Kadrolu Bilgisayar İşletmeni Alım İlanı:
2026 KPSS P3 puan türünden en az 65 puan almış, 4001 herhangi bir lisans veya 4431 İşletme mezunu, 35 yaşını doldurmamış, MEB onaylı 6225 bilgisayar sertifikası veya transkriptte bilgisayar dersi olan, mülakatsız alım yapılacaktır. Samsun Bafra ilçesinde görev yapacak 1 kişi alınacaktır.`;

export const LiveRadarModal: React.FC<LiveRadarModalProps> = ({
  visible,
  snapshot,
  totalAnnouncements,
  microQuotaCount,
  theme,
  onClose,
  onScanComplete,
  onAnnouncementAdded,
}) => {
  const [tab, setTab] = useState<'channels' | 'submit'>('channels');
  const [scanning, setScanning] = useState(false);

  // Yerel 1 kontenjanlı ilan ekleme formu
  const [officialUrl, setOfficialUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [categoryHint, setCategoryHint] = useState<InstitutionCategory>('belediye');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const channels = snapshot?.channels || FALLBACK_CHANNELS;

  const handleScanNow = async () => {
    setScanning(true);
    const res = await triggerLiveChannelScan();
    if (res?.snapshot) {
      onScanComplete(res.snapshot, res.announcements);
    }
    setScanning(false);
  };

  const handleSubmitOfficial = async () => {
    setSubmitError(null);
    if (!officialUrl.trim() || rawText.trim().length < 20) {
      setSubmitError('Lütfen resmi .gov.tr / .bel.tr linkini ve ilan metnini eksiksiz girin.');
      return;
    }
    setSubmitting(true);
    const res = await submitOfficialAnnouncementToBackend({
      rawText,
      officialUrl,
      categoryHint,
    });
    setSubmitting(false);
    if (res.error || !res.announcement) {
      setSubmitError(res.error || 'İlan eklenemedi.');
      return;
    }
    onAnnouncementAdded(res.announcement);
    setOfficialUrl('');
    setRawText('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.bg }]}>
        {/* Üst Başlık */}
        <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Pressable onPress={onClose} style={styles.backRow}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              81 İl & 7 Resmi Kanal Canlı Radarı
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {/* Kapsama Garantisi Hero Kartı */}
          <View style={[styles.hero, { backgroundColor: theme.navy }]}>
            <Text style={styles.heroTitle}>
              Türkiye’deki En Ufak Kamu Kurumu Bile Kaçmaz!
            </Text>
            <Text style={styles.heroSub}>
              {snapshot?.totalTrackedInstitutionsLabel ||
                '81 Valilik • 973 Kaymakamlık/SYDV • 1.390+ Belediye • 208 Üniversite • Tüm Adliyeler & Bakanlıklar'}
            </Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{totalAnnouncements}</Text>
                <Text style={styles.statLbl}>Aktif Resmi İlan</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: '#5EEAD4' }]}>{microQuotaCount}</Text>
                <Text style={styles.statLbl}>💎 1–5 Kontenjan</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>7 / 7</Text>
                <Text style={styles.statLbl}>Resmi Ana Kanal</Text>
              </View>
            </View>
          </View>

          {/* 2 Sekme */}
          <View style={[styles.segWrap, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Pressable
              onPress={() => setTab('channels')}
              style={[styles.segBtn, tab === 'channels' && { backgroundColor: theme.surface }]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: tab === 'channels' ? theme.primary : theme.textMuted,
                }}
              >
                📡 7 Resmi Kanal Durumu
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('submit')}
              style={[styles.segBtn, tab === 'submit' && { backgroundColor: theme.surface }]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: tab === 'submit' ? theme.primary : theme.textMuted,
                }}
              >
                ➕ 1 Kontenjanlı İlan Ekle
              </Text>
            </Pressable>
          </View>

          {tab === 'channels' ? (
            <View style={{ gap: 10 }}>
              <Pressable
                onPress={handleScanNow}
                style={[styles.scanBtn, { backgroundColor: theme.primary }]}
              >
                {scanning ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="radio" size={17} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                      Tüm 7 Resmi Devlet Kanalını Şimdi Canlı Tara
                    </Text>
                  </>
                )}
              </Pressable>

              {channels.map((ch) => (
                <View
                  key={ch.id}
                  style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                        {ch.name}
                      </Text>
                      <Pressable onPress={() => Linking.openURL(ch.url)}>
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.primary }}>
                          {ch.domain} ↗
                        </Text>
                      </Pressable>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor:
                            ch.status === 'online' ? theme.successSoft : theme.warningSoft,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: ch.status === 'online' ? theme.success : theme.warning,
                        }}
                      >
                        {ch.status === 'online' ? '● Canlı' : '● Kontrol'}
                        {ch.latencyMs ? ` (${ch.latencyMs}ms)` : ''}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 17 }}>
                    {ch.coverageLabel}
                  </Text>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accent }}>
                      ⏱️ {ch.frequencyLabel}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.success }}>
                      ✓ 1 Kontenjan Dahil
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>
                Eksik Yerel İlanı Anında Sisteme Düşür (AI Doğrulamalı)
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.textMuted, lineHeight: 18 }}>
                Bir belde belediyesi, kaymakamlık SYDV veya ilçe adliyesi 1 kontenjanlı ilan açtıysa resmi linkini ve metnini yapıştır; Baykuş AI saniyeler içinde şartları çıkarıp tüm uygun adaylara bildirim göndersin!
              </Text>

              <Pressable
                onPress={() => {
                  setOfficialUrl('https://www.bafra.bel.tr');
                  setRawText(SAMPLE_1_QUOTA_TEXT);
                  setCategoryHint('belediye');
                  setSubmitError(null);
                }}
                style={[styles.demoBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
              >
                <Ionicons name="flash-outline" size={15} color={theme.accent} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.accent }}>
                  Örnek 1 Kontenjanlı İlçe Belediyesi İlanı Doldur
                </Text>
              </Pressable>

              <Text style={[styles.lbl, { color: theme.textMuted }]}>Kurum Türü</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(
                  [
                    ['belediye', '🏙️ Belediye'],
                    ['valilik', '🏛️ Valilik / SYDV'],
                    ['adliye', '⚖️ Adliye'],
                    ['il_ozel_idare', '🏗️ İl Özel İd.'],
                    ['universite', '🎓 Üniversite'],
                    ['bakanlik', '🏢 Bakanlık'],
                  ] as Array<[InstitutionCategory, string]>
                ).map(([k, lbl]) => (
                  <Pressable
                    key={k}
                    onPress={() => setCategoryHint(k)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: categoryHint === k ? theme.primary : theme.surfaceAlt,
                        borderColor: categoryHint === k ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: categoryHint === k ? '#FFFFFF' : theme.textMuted,
                      }}
                    >
                      {lbl}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.lbl, { color: theme.textMuted }]}>
                Resmi Kurum Başvuru / İlan Linki (.gov.tr, .bel.tr, .edu.tr)
              </Text>
              <TextInput
                value={officialUrl}
                onChangeText={setOfficialUrl}
                placeholder="https://www.bafra.bel.tr veya https://samsun.gov.tr"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="none"
                style={[
                  styles.input,
                  { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
                ]}
              />

              <Text style={[styles.lbl, { color: theme.textMuted }]}>Resmi İlan Metni</Text>
              <TextInput
                value={rawText}
                onChangeText={setRawText}
                placeholder="Kurumun duyuru metnini buraya yapıştır (1 kontenjan bile olsa tüm şartlar otomatik çıkarılır)..."
                placeholderTextColor={theme.textMuted}
                multiline
                style={[
                  styles.input,
                  {
                    minHeight: 110,
                    textAlignVertical: 'top',
                    backgroundColor: theme.bg,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              {submitError && (
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.danger }}>
                  ⚠️ {submitError}
                </Text>
              )}

              <Pressable
                onPress={handleSubmitOfficial}
                style={[styles.scanBtn, { backgroundColor: theme.success }]}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>
                      Doğrula, AI ile Çözümle & Canlı Akışa Ekle
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 15.5, fontWeight: '800' },
  body: { padding: 14, gap: 12, paddingBottom: 40 },
  hero: { borderRadius: 18, padding: 15, gap: 8 },
  heroTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  heroSub: { color: '#CBD5E1', fontSize: 12, lineHeight: 17 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 11,
    paddingVertical: 8,
    alignItems: 'center',
  },
  statNum: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  statLbl: { color: '#CBD5E1', fontSize: 11, fontWeight: '600', marginTop: 1 },
  segWrap: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3, gap: 3 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 13,
  },
  card: { borderRadius: 15, borderWidth: 1, padding: 13, gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  lbl: { fontSize: 11.5, fontWeight: '700' },
  catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13 },
});
