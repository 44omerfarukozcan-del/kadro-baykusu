import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, InstitutionNotice, TrackedApplication } from '../types';
import { ThemePalette } from '../theme';

const STAGE_LABELS = [
  '1. Başvuruldu',
  '2. Evrak / İnceleme',
  '3. Mülakat / Sınav',
  '4. Asil / Yedek Sonuç',
  '5. Göreve Başlama',
];

interface TrackScreenProps {
  trackedApps: TrackedApplication[];
  announcements: Announcement[];
  notices: InstitutionNotice[];
  theme: ThemePalette;
  onOpenAnnouncement: (id: string) => void;
  onAdvanceStage: (announcementId: string) => void;
  onToggleReserveWatch: (announcementId: string) => void;
  onRemoveTracked: (announcementId: string) => void;
  onSimulateReserveCall: () => void;
  onAddProcessToCalendar: (ann: Announcement, stageLabel: string) => void;
  onAddNoticeToCalendar: (notice: InstitutionNotice) => void;
}

export const TrackScreen: React.FC<TrackScreenProps> = ({
  trackedApps,
  announcements,
  notices,
  theme,
  onOpenAnnouncement,
  onAdvanceStage,
  onToggleReserveWatch,
  onRemoveTracked,
  onSimulateReserveCall,
  onAddProcessToCalendar,
  onAddNoticeToCalendar,
}) => {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Yedek Liste Avcısı Başlık Kartı */}
      <View style={[styles.hero, { backgroundColor: theme.navy }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={styles.heroIcon}>
            <Ionicons name="radio" size={20} color="#5EEAD4" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Başvurularım & Yedek Liste Avcısı</Text>
            <Text style={styles.heroSub}>
              Kurumların .gov.tr duyurularını takip eder; 3 günlük yedek çağrılarını kaçırmaman için kritik alarm gönderir.
            </Text>
          </View>
        </View>
        <Pressable onPress={onSimulateReserveCall} style={styles.testBtn}>
          <Ionicons name="notifications-outline" size={15} color="#FFFFFF" />
          <Text style={styles.testBtnText}>Canlı Yedek Çağrı Alarmını Test Et</Text>
        </Pressable>
      </View>

      {/* Takip Edilen Başvurular */}
      <Text style={[styles.sectionHeader, { color: theme.text }]}>
        Aktif Başvuru Süreçlerin ({trackedApps.length})
      </Text>

      {trackedApps.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="clipboard-outline" size={32} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Henüz takip edilen başvuru yok</Text>
          <Text style={[styles.emptySub, { color: theme.textMuted }]}>
            Herhangi bir ilanın detay ekranında "Başvur" → "Başvurdum, Süreç & Yedek Takibine Al" dediğinde burada 5 aşamalı takibe alınır.
          </Text>
        </View>
      ) : (
        trackedApps.map((app) => {
          const ann = announcements.find((a) => a.id === app.announcementId);
          if (!ann) return null;
          const hasCritical = Boolean(app.latestNotice?.isCritical);
          const readyCount = app.checkedDocIds.length;
          return (
            <View
              key={app.announcementId}
              style={[
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: hasCritical ? theme.danger : theme.border,
                  borderWidth: hasCritical ? 1.5 : 1,
                },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.instText, { color: theme.primary }]}>
                    {ann.institution}
                  </Text>
                  <Text style={[styles.jobTitle, { color: theme.text }]}>{ann.title}</Text>
                  <Text style={[styles.metaText, { color: theme.textMuted }]}>
                    Başvuru: {app.appliedAt} • Belgeler: {readyCount}/{ann.documents.length}
                  </Text>
                </View>
                <Pressable onPress={() => onRemoveTracked(app.announcementId)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={17} color={theme.textMuted} />
                </Pressable>
              </View>

              {/* 5 Aşamalı İlerleme Çubuğu */}
              <View style={styles.stageRow}>
                {[1, 2, 3, 4, 5].map((st) => (
                  <View key={st} style={styles.stageCol}>
                    <View
                      style={[
                        styles.stageBar,
                        { backgroundColor: st <= app.stage ? theme.primary : theme.border },
                      ]}
                    />
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: st <= app.stage ? '800' : '600',
                        color: st <= app.stage ? theme.primary : theme.textMuted,
                      }}
                    >
                      {st}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={[styles.stageLabel, { color: theme.primary }]}>
                Mevcut Aşama: {STAGE_LABELS[app.stage - 1]}
              </Text>

              {/* Kritik Kurum Duyurusu / Yedek Çağrısı Varsa */}
              {app.latestNotice && (
                <View
                  style={[
                    styles.noticeBanner,
                    {
                      backgroundColor: app.latestNotice.isCritical
                        ? theme.dangerSoft
                        : theme.purpleSoft,
                      borderColor: app.latestNotice.isCritical ? theme.danger : theme.purple,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: '800',
                      color: app.latestNotice.isCritical ? theme.danger : theme.purple,
                    }}
                  >
                    {app.latestNotice.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme.text, marginTop: 2, lineHeight: 17 }}>
                    {app.latestNotice.body}
                  </Text>
                </View>
              )}

              {/* Aksiyonlar */}
              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => onToggleReserveWatch(app.announcementId)}
                  style={[
                    styles.smallBtn,
                    {
                      backgroundColor: app.watchReserveList ? theme.successSoft : theme.surfaceAlt,
                      borderColor: app.watchReserveList ? theme.success : theme.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={app.watchReserveList ? 'notifications' : 'notifications-off-outline'}
                    size={14}
                    color={app.watchReserveList ? theme.success : theme.textMuted}
                  />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: app.watchReserveList ? theme.success : theme.textMuted,
                    }}
                  >
                    {app.watchReserveList ? 'Yedek Alarmı Açık' : 'Yedek Alarmı Kapalı'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onAdvanceStage(app.announcementId)}
                  style={[styles.smallBtn, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.primary }}>
                    Aşamayı İlerlet →
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onAddProcessToCalendar(ann, STAGE_LABELS[app.stage - 1])}
                  style={[styles.smallBtn, { backgroundColor: theme.accentSoft, borderColor: theme.accent }]}
                >
                  <Ionicons name="calendar-outline" size={13} color={theme.accent} />
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.accent }}>
                    Takvime Ekle
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onOpenAnnouncement(app.announcementId)}
                  style={[styles.smallBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.text }}>
                    Detay
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      {/* Kurum Duyuruları & Tekzip Akışı */}
      <Text style={[styles.sectionHeader, { color: theme.text, marginTop: 6 }]}>
        Resmi Kurum Duyuruları & Tekzip Radarı ({notices.length})
      </Text>

      {notices.map((n) => (
        <View
          key={n.id}
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: n.isCritical ? theme.danger : theme.border,
            },
          ]}
        >
          <View style={styles.cardTop}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: n.isCritical ? theme.danger : theme.purple }}>
                {n.institution} • {n.noticeType.toUpperCase()}
              </Text>
              <Text style={[styles.jobTitle, { color: theme.text, marginTop: 2 }]}>{n.title}</Text>
            </View>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>{n.publishedAt}</Text>
          </View>
          <Text style={[styles.metaText, { color: theme.text, lineHeight: 18 }]}>{n.body}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
            <Pressable onPress={() => onOpenAnnouncement(n.announcementId)}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                İlgili İlanı Aç →
              </Text>
            </Pressable>
            <Pressable onPress={() => onAddNoticeToCalendar(n)}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.purple }}>
                📅 Takvime Ekle
              </Text>
            </Pressable>
            <Pressable onPress={() => Linking.openURL(n.officialUrl)}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accent }}>
                Resmi Kaynak ↗
              </Text>
            </Pressable>
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 14,
    paddingBottom: 40,
    gap: 11,
  },
  hero: {
    borderRadius: 18,
    padding: 15,
    gap: 12,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(20, 184, 166, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  heroSub: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  testBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  sectionHeader: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 9,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  instText: {
    fontSize: 12,
    fontWeight: '800',
  },
  jobTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    lineHeight: 20,
  },
  metaText: {
    fontSize: 12,
    marginTop: 2,
  },
  stageRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  stageCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  stageBar: {
    width: '100%',
    height: 6,
    borderRadius: 999,
  },
  stageLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  noticeBanner: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 2,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
  },
});
