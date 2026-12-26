import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
  onOpenFeed?: () => void;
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
  onOpenFeed,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && windowWidth >= 960;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      showsVerticalScrollIndicator={false}
    >
      {/* Özgün Başlık (Altın Sol Çubuklu) */}
      <View style={styles.headerRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 5, height: 28, borderRadius: 3, backgroundColor: theme.gold }} />
          <Text style={[styles.bigTitle, { color: theme.text }]}>Başvurularım</Text>
        </View>
        {trackedApps.length > 0 && (
          <Pressable
            onPress={onSimulateReserveCall}
            style={[styles.subtlePill, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="notifications-outline" size={14} color={theme.primary} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.primary }}>
              Yedek Bildirimi Test Et
            </Text>
          </Pressable>
        )}
      </View>

      {/* Boş Durum — Minimalist Ferah Tasarım */}
      {trackedApps.length === 0 ? (
        <View style={styles.emptyStage}>
          <View style={[styles.dashedIconBox, { borderColor: theme.gold, backgroundColor: theme.goldSoft, transform: [] }]}>
            <Ionicons name="clipboard-outline" size={30} color={theme.goldText} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            Takip ettiğin başvurular burada toplanır
          </Text>
          <Text style={[styles.emptySub, { color: theme.textMuted }]}>
            Başvurduğun bir ilanın detayında “Başvurdum” butonuna dokun; evrak, mülakat ve yedek çağrı aşamalarını buradan adım adım izle.
          </Text>
          {onOpenFeed && (
            <Pressable
              onPress={onOpenFeed}
              style={[
                styles.emptyActionBtn,
                { backgroundColor: theme.navy, borderColor: theme.navy },
              ]}
            >
              <Text style={[styles.emptyActionText, { color: '#FFD966' }]}>Açık İlanları Gör</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFD966" />
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            AKTİF BAŞVURU SÜREÇLERİN ({trackedApps.length})
          </Text>

          {trackedApps.map((app) => {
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
                    <Text style={[styles.instText, { color: theme.textMuted }]}>
                      {ann.institution.toLocaleUpperCase('tr-TR')}
                    </Text>
                    <Text style={[styles.jobTitle, { color: theme.text }]}>{ann.title}</Text>
                    <Text style={[styles.metaText, { color: theme.textMuted }]}>
                      Başvuru: {app.appliedAt} · Evraklar: {readyCount}/{ann.documents.length}
                    </Text>
                  </View>
                  <Pressable onPress={() => onRemoveTracked(app.announcementId)} style={{ padding: 6 }}>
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
                          { backgroundColor: st <= app.stage ? theme.success : theme.border },
                        ]}
                      />
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: st <= app.stage ? '800' : '600',
                          color: st <= app.stage ? theme.success : theme.textMuted,
                        }}
                      >
                        {st}
                      </Text>
                    </View>
                  ))}
                </View>

                <Text style={[styles.stageLabel, { color: theme.text }]}>
                  Mevcut aşama: <Text style={{ color: theme.success }}>{STAGE_LABELS[app.stage - 1]}</Text>
                </Text>

                {app.latestNotice && (
                  <View
                    style={[
                      styles.noticeBanner,
                      {
                        backgroundColor: app.latestNotice.isCritical
                          ? theme.dangerSoft
                          : theme.primarySoft,
                        borderColor: app.latestNotice.isCritical ? theme.danger : theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: '800',
                        color: app.latestNotice.isCritical ? theme.danger : theme.primary,
                      }}
                    >
                      {app.latestNotice.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.text, marginTop: 2, lineHeight: 17 }}>
                      {app.latestNotice.body}
                    </Text>
                  </View>
                )}

                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => onToggleReserveWatch(app.announcementId)}
                    style={[
                      styles.smallBtn,
                      {
                        backgroundColor: app.watchReserveList ? theme.successSoft : theme.surfaceAlt,
                        borderColor: app.watchReserveList ? theme.mintBorder : theme.border,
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
                        fontSize: 12,
                        fontWeight: '700',
                        color: app.watchReserveList ? theme.success : theme.textMuted,
                      }}
                    >
                      {app.watchReserveList ? 'Yedek Alarmı Açık' : 'Yedek Alarmı'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => onAdvanceStage(app.announcementId)}
                    style={[styles.smallBtn, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                      Aşamayı İlerlet →
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => onAddProcessToCalendar(ann, STAGE_LABELS[app.stage - 1])}
                    style={[styles.smallBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                  >
                    <Ionicons name="calendar-outline" size={13} color={theme.text} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                      Takvim
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => onOpenAnnouncement(app.announcementId)}
                    style={[styles.smallBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                      Detay
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Kurum Duyuruları & Tekzip Akışı (Yalnızca duyuru varsa göster — boşken tertemiz kalsın) */}
      {notices.length > 0 && (
        <View style={{ gap: 10, marginTop: 12 }}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            RESMÎ KURUM DUYURULARI ({notices.length})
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
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: n.isCritical ? theme.danger : theme.primary }}>
                    {n.institution} · {n.noticeType.toUpperCase()}
                  </Text>
                  <Text style={[styles.jobTitle, { color: theme.text, marginTop: 2 }]}>{n.title}</Text>
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{n.publishedAt}</Text>
              </View>
              <Text style={[styles.metaText, { color: theme.text, lineHeight: 18 }]}>{n.body}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4 }}>
                <Pressable onPress={() => onOpenAnnouncement(n.announcementId)}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.primary }}>
                    İlgili İlanı Aç →
                  </Text>
                </Pressable>
                <Pressable onPress={() => onAddNoticeToCalendar(n)}>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.success }}>
                    Takvime Ekle
                  </Text>
                </Pressable>
                <Pressable onPress={() => Linking.openURL(n.officialUrl)}>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textMuted }}>
                    Resmî Kaynak ↗
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
    gap: 18,
    flexGrow: 1,
  },
  contentDesktop: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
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
  subtlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 72,
    paddingHorizontal: 20,
    gap: 14,
  },
  dashedIconBox: {
    width: 78,
    height: 78,
    borderRadius: 24,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 330,
  },
  emptyActionBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  emptyActionText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  sectionEyebrow: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  instText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  jobTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    lineHeight: 21,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12.5,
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
    gap: 4,
  },
  stageBar: {
    width: '100%',
    height: 6,
    borderRadius: 999,
  },
  stageLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  noticeBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
});
