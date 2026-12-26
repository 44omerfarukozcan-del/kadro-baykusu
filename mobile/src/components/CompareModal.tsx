import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation } from '../types';
import { ThemePalette } from '../theme';

interface CompareModalProps {
  visible: boolean;
  items: Array<{ announcement: Announcement; evaluation: MatchEvaluation }>;
  theme: ThemePalette;
  onClose: () => void;
  onOpenDetail: (id: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  visible,
  items,
  theme,
  onClose,
  onOpenDetail,
}) => {
  if (items.length < 2) return null;
  const [a, b] = items;

  const rows: Array<{ label: string; valA: string; valB: string }> = [
    {
      label: 'Profil Uyumu',
      valA: `%${a.evaluation.matchPercentage} (${a.evaluation.failCount === 0 ? 'Uygun' : `${a.evaluation.failCount} Eksik`})`,
      valB: `%${b.evaluation.matchPercentage} (${b.evaluation.failCount === 0 ? 'Uygun' : `${b.evaluation.failCount} Eksik`})`,
    },
    { label: 'Statü', valA: a.announcement.statusType, valB: b.announcement.statusType },
    {
      label: 'Mülakat',
      valA: a.announcement.interview ? `Var (${a.announcement.interviewMultiplier}x)` : 'Mülakatsız',
      valB: b.announcement.interview ? `Var (${b.announcement.interviewMultiplier}x)` : 'Mülakatsız',
    },
    {
      label: 'Kadro Sayısı',
      valA: `${a.announcement.quota} Kişi`,
      valB: `${b.announcement.quota} Kişi`,
    },
    {
      label: 'Tahmini Net Maaş',
      valA: `${a.announcement.salaryMinNet.toLocaleString('tr-TR')}–${a.announcement.salaryMaxNet.toLocaleString('tr-TR')} ₺`,
      valB: `${b.announcement.salaryMinNet.toLocaleString('tr-TR')}–${b.announcement.salaryMaxNet.toLocaleString('tr-TR')} ₺`,
    },
    {
      label: 'Geçmiş Kapanış',
      valA: a.evaluation.chance.lastNormalCutoff ? String(a.evaluation.chance.lastNormalCutoff) : 'Veri Yok / Kura',
      valB: b.evaluation.chance.lastNormalCutoff ? String(b.evaluation.chance.lastNormalCutoff) : 'Veri Yok / Kura',
    },
    { label: 'Atanma İhtimalin', valA: a.evaluation.chance.label, valB: b.evaluation.chance.label },
    {
      label: '4/B Ceza Riski',
      valA: a.evaluation.penalty4BWarning ? '⚠️ Var' : '✓ Yok',
      valB: b.evaluation.penalty4BWarning ? '⚠️ Var' : '✓ Yok',
    },
    {
      label: 'Son Başvuru',
      valA: `${a.announcement.deadlineDate} (${a.evaluation.daysLeft} gün)`,
      valB: `${b.announcement.deadlineDate} (${b.evaluation.daysLeft} gün)`,
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>Yan Yana İlan Karşılaştırma</Text>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={20} color={theme.textMuted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Sütun Başlıkları */}
            <View style={styles.colHeads}>
              <View style={[styles.colHeadCard, { backgroundColor: theme.primarySoft }]}>
                <Text style={[styles.colInst, { color: theme.primary }]} numberOfLines={1}>
                  {a.announcement.institutionShort}
                </Text>
                <Text style={[styles.colTitle, { color: theme.text }]} numberOfLines={2}>
                  {a.announcement.title}
                </Text>
              </View>
              <View style={[styles.colHeadCard, { backgroundColor: theme.accentSoft }]}>
                <Text style={[styles.colInst, { color: theme.accent }]} numberOfLines={1}>
                  {b.announcement.institutionShort}
                </Text>
                <Text style={[styles.colTitle, { color: theme.text }]} numberOfLines={2}>
                  {b.announcement.title}
                </Text>
              </View>
            </View>

            {rows.map((r) => (
              <View key={r.label} style={[styles.row, { borderBottomColor: theme.border }]}>
                <Text style={[styles.rowLabel, { color: theme.textMuted }]}>{r.label}</Text>
                <View style={styles.rowVals}>
                  <Text style={[styles.rowVal, { color: theme.text }]}>{r.valA}</Text>
                  <Text style={[styles.rowVal, { color: theme.text }]}>{r.valB}</Text>
                </View>
              </View>
            ))}

            <View style={styles.actions}>
              <Pressable
                onPress={() => {
                  onClose();
                  onOpenDetail(a.announcement.id);
                }}
                style={[styles.btn, { backgroundColor: theme.primary }]}
              >
                <Text style={[styles.btnText, { color: theme.primaryText }]}>
                  1. İlana Git →
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  onClose();
                  onOpenDetail(b.announcement.id);
                }}
                style={[styles.btn, { backgroundColor: theme.accent }]}
              >
                <Text style={[styles.btnText, { color: theme.primaryText }]}>
                  2. İlana Git →
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    padding: 18,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  colHeads: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  colHeadCard: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
  },
  colInst: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  colTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 3,
  },
  row: {
    paddingVertical: 9,
    borderBottomWidth: 1,
    gap: 4,
  },
  rowLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  rowVals: {
    flexDirection: 'row',
    gap: 10,
  },
  rowVal: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    marginBottom: 10,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
