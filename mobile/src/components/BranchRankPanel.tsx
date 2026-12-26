import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation, UserProfile } from '../types';
import { ThemePalette } from '../theme';
import {
  BranchRankAiResult,
  buildLocalBranchRankEstimate,
  estimateBranchRankWithKadroAi,
} from '../engine/aiEngine';

interface BranchRankPanelProps {
  profile: UserProfile;
  announcements?: Announcement[];
  evaluations?: Record<string, MatchEvaluation>;
  theme: ThemePalette;
  onSaveBranchRank?: (rank: number) => void;
}

export const BranchRankPanel: React.FC<BranchRankPanelProps> = ({
  profile,
  announcements = [],
  evaluations = {},
  theme,
  onSaveBranchRank,
}) => {
  const [osymRank, setOsymRank] = useState('1450');
  const [loadingAi, setLoadingAi] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [manualOverride, setManualOverride] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Canlı yayındaki gerçek açık kadrolardan profiline uyan kontenjan toplamı
  const liveStats = useMemo(() => {
    let quota = 0;
    let jobs = 0;
    for (const ann of announcements) {
      const tier = evaluations[ann.id]?.tier;
      if (tier === 'perfect' || tier === 'almost') {
        jobs += 1;
        quota += ann.quota || 1;
      }
    }
    return { quota, jobs };
  }, [announcements, evaluations]);

  const initialEstimate = useMemo(
    () => buildLocalBranchRankEstimate(profile, 1450, liveStats.quota, liveStats.jobs),
    [profile.departmentCode, profile.educationLevel, liveStats.quota, liveStats.jobs]
  );

  const [aiResult, setAiResult] = useState<BranchRankAiResult>(initialEstimate);
  const [placedCentralAhead, setPlacedCentralAhead] = useState(
    String(initialEstimate.estimatedPlacedCentral)
  );
  const [placedOpenAhead, setPlacedOpenAhead] = useState(
    String(initialEstimate.estimatedPlacedOpen4B)
  );
  const [expectedNewQuota, setExpectedNewQuota] = useState(
    String(initialEstimate.expectedNewQuota)
  );

  // Bölüm değiştiğinde otomatik güncel tahmini yenile
  useEffect(() => {
    const rankNum = Math.max(1, Number(osymRank.replace(/[^0-9]/g, '')) || 1);
    const local = buildLocalBranchRankEstimate(profile, rankNum, liveStats.quota, liveStats.jobs);
    setAiResult(local);
    setPlacedCentralAhead(String(local.estimatedPlacedCentral));
    setPlacedOpenAhead(String(local.estimatedPlacedOpen4B));
    setExpectedNewQuota(String(local.expectedNewQuota));
    setManualOverride(false);
  }, [profile.departmentCode, profile.educationLevel, liveStats.quota, liveStats.jobs]);

  const handleCalculateWithAi = async () => {
    const rankNum = Math.max(1, Number(osymRank.replace(/[^0-9]/g, '')) || 1);
    setLoadingAi(true);
    setManualOverride(false);
    try {
      const res = await estimateBranchRankWithKadroAi(
        profile,
        rankNum,
        liveStats.quota,
        liveStats.jobs
      );
      setAiResult(res);
      setPlacedCentralAhead(String(res.estimatedPlacedCentral));
      setPlacedOpenAhead(String(res.estimatedPlacedOpen4B));
      setExpectedNewQuota(String(res.expectedNewQuota));
    } finally {
      setLoadingAi(false);
    }
  };

  const analysis = useMemo(() => {
    const raw = Math.max(1, Number(osymRank.replace(/[^0-9]/g, '')) || 1);
    const central = manualOverride
      ? Math.max(0, Number(placedCentralAhead) || 0)
      : aiResult.osymRank === raw
        ? aiResult.estimatedPlacedCentral
        : buildLocalBranchRankEstimate(profile, raw, liveStats.quota, liveStats.jobs)
            .estimatedPlacedCentral;
    const open = manualOverride
      ? Math.max(0, Number(placedOpenAhead) || 0)
      : aiResult.osymRank === raw
        ? aiResult.estimatedPlacedOpen4B
        : buildLocalBranchRankEstimate(profile, raw, liveStats.quota, liveStats.jobs)
            .estimatedPlacedOpen4B;
    const quota = manualOverride
      ? Math.max(1, Number(expectedNewQuota) || 1)
      : aiResult.osymRank === raw
        ? aiResult.expectedNewQuota
        : buildLocalBranchRankEstimate(profile, raw, liveStats.quota, liveStats.jobs)
            .expectedNewQuota;

    const netDropped = Math.min(raw - 1, Math.round((central + open) * 0.88));
    const currentEffectiveRank = Math.max(1, raw - netDropped);
    const ratio = currentEffectiveRank / quota;

    let status: 'strong' | 'mid' | 'hard' = 'hard';
    let badge = '🔴 Rekabet Zorlu — Açıktan 4/B ve Yerel Kurum Takibi Şart';
    if (ratio <= 1.05) {
      status = 'strong';
      badge = '🟢 Çok Güçlü — Yeni Alımda Yerleşme Şansı Yüksek';
    } else if (ratio <= 1.85) {
      status = 'mid';
      badge = '🟡 Sınırda — Doğru Tercih & Yedek Listesiyle Güçlü Şans';
    }

    return {
      raw,
      central,
      open,
      quota,
      netDropped,
      currentEffectiveRank,
      status,
      badge,
      summary: aiResult.aiCommentary,
    };
  }, [
    osymRank,
    manualOverride,
    placedCentralAhead,
    placedOpenAhead,
    expectedNewQuota,
    aiResult,
    profile,
    liveStats.quota,
    liveStats.jobs,
  ]);

  const tone =
    analysis.status === 'strong'
      ? { bg: theme.successSoft, fg: theme.success }
      : analysis.status === 'mid'
        ? { bg: theme.warningSoft, fg: theme.warning }
        : { bg: theme.dangerSoft, fg: theme.danger };

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={[styles.title, { color: theme.text }]}>
          Baykuş AI Branş Sırası Analizi
        </Text>
        <View style={[styles.aiTag, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name="sparkles" size={12} color={theme.primary} />
          <Text style={{ fontSize: 11, fontWeight: '800', color: theme.primary }}>
            Otomatik Hesap
          </Text>
        </View>
      </View>

      <Text style={[styles.sub, { color: theme.textMuted }]}>
        Senin tek girmen gereken şey ÖSYM sonuç ekranındaki branş sıran. Önceki merkezî atamaları, açıktan 4/B düşüşlerini ve bölümün ({profile.departmentCode} — {profile.departmentName}) için beklenen kontenjanı Baykuş AI kendisi hesaplar.
      </Text>

      {/* Kullanıcının Gireceği Tek Alan */}
      <View style={{ gap: 6 }}>
        <Text style={[styles.lbl, { color: theme.textMuted }]}>
          ÖSYM İlk Branş Sıran (ÖSYM AİS Sonuç Belgesinden)
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            keyboardType="numeric"
            value={osymRank}
            placeholder="Örn: 1450"
            placeholderTextColor={theme.textMuted}
            onChangeText={(v) => setOsymRank(v.replace(/[^0-9]/g, ''))}
            style={[
              styles.input,
              { flex: 1, backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
            ]}
          />
          <Pressable
            onPress={handleCalculateWithAi}
            disabled={loadingAi}
            style={[styles.aiBtn, { backgroundColor: theme.primary }]}
          >
            {loadingAi ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={15} color="#FFD966" />
                <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                  AI Hesapla
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {/* Baykuş AI'ın Otomatik Doldurduğu Şeffaf Özet Kartları */}
      <View style={styles.statsGrid}>
        <View style={[styles.statMini, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          <Text style={[styles.statMiniLbl, { color: theme.textMuted }]}>Önceki Merkezî (AI)</Text>
          <Text style={[styles.statMiniVal, { color: theme.text }]}>~{analysis.central} kişi</Text>
        </View>
        <View style={[styles.statMini, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          <Text style={[styles.statMiniLbl, { color: theme.textMuted }]}>Açıktan 4/B (AI)</Text>
          <Text style={[styles.statMiniVal, { color: theme.text }]}>~{analysis.open} kişi</Text>
        </View>
        <View style={[styles.statMini, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          <Text style={[styles.statMiniLbl, { color: theme.textMuted }]}>Beklenen Kontenjan</Text>
          <Text style={[styles.statMiniVal, { color: theme.primary }]}>~{analysis.quota} kadro</Text>
        </View>
        <View style={[styles.statMini, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          <Text style={[styles.statMiniLbl, { color: theme.textMuted }]}>Şu An Açık İlanlar</Text>
          <Text style={[styles.statMiniVal, { color: theme.success }]}>
            {liveStats.jobs} ilan ({liveStats.quota})
          </Text>
        </View>
      </View>

      {/* Canlı Sonuç Kartı */}
      <View style={[styles.resultBox, { backgroundColor: tone.bg, borderColor: tone.fg }]}>
        <View style={styles.resultTop}>
          <View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: tone.fg }}>
              Güncel Tahmini Gerçek Sıran
            </Text>
            <Text style={{ fontSize: 28, fontWeight: '900', color: tone.fg }}>
              {analysis.currentEffectiveRank}. Sıra
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
              İlk Sıra: {analysis.raw}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.success }}>
              Önünden Düşen: -{analysis.netDropped}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 12.5, fontWeight: '800', color: tone.fg, marginTop: 6 }}>
          {analysis.badge}
        </Text>
        <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 4, lineHeight: 18 }}>
          {analysis.summary}
        </Text>
        <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 6, lineHeight: 15 }}>
          {aiResult.methodologyNote}
        </Text>
      </View>

      {/* İsteğe Bağlı İleri Ayar (Varsayılan Kapalı) */}
      <Pressable
        onPress={() => setShowManual((s) => !s)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingVertical: 2 }}
      >
        <Ionicons
          name={showManual ? 'chevron-up-outline' : 'options-outline'}
          size={14}
          color={theme.textMuted}
        />
        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>
          {showManual ? 'Elle düzenlemeyi gizle' : 'Tahmin rakamlarını elle düzenle (isteğe bağlı)'}
        </Text>
      </Pressable>

      {showManual && (
        <View style={[styles.manualBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          <View style={styles.grid2}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.lbl, { color: theme.textMuted }]}>Önceki Merkezi Atanan</Text>
              <TextInput
                keyboardType="numeric"
                value={placedCentralAhead}
                onChangeText={(v) => {
                  setPlacedCentralAhead(v.replace(/[^0-9]/g, ''));
                  setManualOverride(true);
                }}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.lbl, { color: theme.textMuted }]}>Açıktan 4/B Atanan</Text>
              <TextInput
                keyboardType="numeric"
                value={placedOpenAhead}
                onChangeText={(v) => {
                  setPlacedOpenAhead(v.replace(/[^0-9]/g, ''));
                  setManualOverride(true);
                }}
                style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
              />
            </View>
          </View>
          <View style={{ gap: 4 }}>
            <Text style={[styles.lbl, { color: theme.textMuted }]}>Beklenen Yeni Kontenjan</Text>
            <TextInput
              keyboardType="numeric"
              value={expectedNewQuota}
              onChangeText={(v) => {
                setExpectedNewQuota(v.replace(/[^0-9]/g, ''));
                setManualOverride(true);
              }}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>
      )}

      {onSaveBranchRank && (
        <Pressable
          onPress={() => {
            onSaveBranchRank(analysis.currentEffectiveRank);
            setSavedNotice(true);
            setTimeout(() => setSavedNotice(false), 2500);
          }}
          style={[styles.saveBtn, { backgroundColor: theme.primary }]}
        >
          <Ionicons name="bookmark-outline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
            {savedNotice ? '✓ Güncel Branş Sıran Kaydedildi' : 'Güncel Branş Sıramı Kaydet'}
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 11 },
  title: { fontSize: 15, fontWeight: '800' },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sub: { fontSize: 12.5, lineHeight: 18 },
  grid2: { flexDirection: 'row', gap: 10 },
  lbl: { fontSize: 11.5, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
  },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 15,
    borderRadius: 11,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statMini: {
    width: '48%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 2,
  },
  statMiniLbl: { fontSize: 11, fontWeight: '600' },
  statMiniVal: { fontSize: 14, fontWeight: '800' },
  manualBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
    gap: 9,
  },
  resultBox: { borderRadius: 14, borderWidth: 1, padding: 13 },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
