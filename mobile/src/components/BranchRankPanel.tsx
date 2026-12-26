import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UserProfile } from '../types';
import { ThemePalette } from '../theme';

interface BranchRankPanelProps {
  profile: UserProfile;
  theme: ThemePalette;
  onSaveBranchRank?: (rank: number) => void;
}

export const BranchRankPanel: React.FC<BranchRankPanelProps> = ({
  profile,
  theme,
  onSaveBranchRank,
}) => {
  const [osymRank, setOsymRank] = useState('1450');
  const [placedCentralAhead, setPlacedCentralAhead] = useState('320');
  const [placedOpenAhead, setPlacedOpenAhead] = useState('280');
  const [expectedNewQuota, setExpectedNewQuota] = useState('450');
  const [savedNotice, setSavedNotice] = useState(false);

  const analysis = useMemo(() => {
    const raw = Math.max(1, Number(osymRank) || 1);
    const central = Math.max(0, Number(placedCentralAhead) || 0);
    const open = Math.max(0, Number(placedOpenAhead) || 0);
    const quota = Math.max(1, Number(expectedNewQuota) || 1);

    // Önden atananlar çıktıktan sonra tahmini aktif rakip sayısı (çifte atama düzeltmesi %12 pay)
    const netDropped = Math.round((central + open) * 0.88);
    const currentEffectiveRank = Math.max(1, raw - netDropped);
    const ratio = currentEffectiveRank / quota;

    let status: 'strong' | 'mid' | 'hard' = 'hard';
    let badge = '🔴 Rekabet Zorlu — Açıktan Alım & 1 Kontenjan Takibi Şart';
    let summary =
      'Mevcut güncel branş sıran beklenen merkezi kontenjanın belirgin üzerinde. 4/B açıktan alımlar, Valilik/Belediye 1 kontenjanlı ilanlar ve yedek çağrılarıyla şansını çok yükseltebilirsin.';

    if (ratio <= 1.05) {
      status = 'strong';
      badge = '🟢 Çok Güçlü — İlk Atamada Yerleşme İhtimali Yüksek!';
      summary =
        'Önündeki atananlar düştüğünde tahmini güncel sıran yeni açılacak kontenjanın içinde kalıyor! Merkezi atamada 399 KİT ve 4/A kadroları mutlaka üst sıralara yaz.';
    } else if (ratio <= 1.85) {
      status = 'mid';
      badge = '🟡 Sınırda — Akıllı Tercih & Yedek Listesiyle Güçlü Şans';
      summary =
        'Sıralaman kontenjana çok yakın! Herkesin tercih etmediği şehirler, 1–5 kontenjanlı yerel kurumlar ve doğru ÖSYM sıralamasıyla atanma ihtimalin oldukça yüksek.';
    }

    return {
      raw,
      netDropped,
      currentEffectiveRank,
      quota,
      status,
      badge,
      summary,
    };
  }, [osymRank, placedCentralAhead, placedOpenAhead, expectedNewQuota]);

  const tone =
    analysis.status === 'strong'
      ? { bg: theme.successSoft, fg: theme.success }
      : analysis.status === 'mid'
        ? { bg: theme.warningSoft, fg: theme.warning }
        : { bg: theme.dangerSoft, fg: theme.danger };

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.title, { color: theme.text }]}>
        📊 Branş Sıralaması & Önümden Kaç Kişi Atandı Analizi
      </Text>
      <Text style={[styles.sub, { color: theme.textMuted }]}>
        Bölümün ({profile.departmentCode} — {profile.departmentName}) için ÖSYM AİS’teki branş sıralamanı gir; önceki merkezi ve 4/B atamalardan önünden düşen adayları hesaplayarak gerçek güncel sıranı gör.
      </Text>

      <View style={styles.grid2}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.lbl, { color: theme.textMuted }]}>ÖSYM İlk Branş Sıran</Text>
          <TextInput
            keyboardType="numeric"
            value={osymRank}
            onChangeText={setOsymRank}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.lbl, { color: theme.textMuted }]}>Beklenen Yeni Kontenjan</Text>
          <TextInput
            keyboardType="numeric"
            value={expectedNewQuota}
            onChangeText={setExpectedNewQuota}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
        </View>
      </View>

      <View style={styles.grid2}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.lbl, { color: theme.textMuted }]}>Önceki Merkezi Atanan (Tah.)</Text>
          <TextInput
            keyboardType="numeric"
            value={placedCentralAhead}
            onChangeText={setPlacedCentralAhead}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.lbl, { color: theme.textMuted }]}>Açıktan 4/B Atanan (Tah.)</Text>
          <TextInput
            keyboardType="numeric"
            value={placedOpenAhead}
            onChangeText={setPlacedOpenAhead}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
          />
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
        <Text style={{ fontSize: 12, color: theme.text, marginTop: 4, lineHeight: 18 }}>
          {analysis.summary}
        </Text>
      </View>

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
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 12.5, lineHeight: 18 },
  grid2: { flexDirection: 'row', gap: 10 },
  lbl: { fontSize: 11.5, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5, fontWeight: '700' },
  resultBox: { borderRadius: 14, borderWidth: 1, padding: 13 },
  resultTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 12, borderRadius: 12 },
});
