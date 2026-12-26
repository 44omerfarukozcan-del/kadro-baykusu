import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Announcement } from '../types';
import { ThemePalette } from '../theme';
import {
  WidgetConfig,
  WidgetLiveSnapshot,
  WidgetVisualTheme,
} from '../services/widgetBridge';

interface WidgetStudioPanelProps {
  snapshot: WidgetLiveSnapshot;
  config: WidgetConfig;
  announcements: Announcement[];
  theme: ThemePalette;
  onUpdateConfig: (next: WidgetConfig) => void;
  onSyncWidgetNow: () => void;
  onOpenAnnouncement: (id: string) => void;
  onQuickAddCalendar: (ann: Announcement) => void;
}

export const WidgetStudioPanel: React.FC<WidgetStudioPanelProps> = ({
  snapshot,
  config,
  announcements,
  theme,
  onUpdateConfig,
  onSyncWidgetNow,
  onOpenAnnouncement,
  onQuickAddCalendar,
}) => {
  const [syncedNotice, setSyncedNotice] = useState(false);

  const wColors =
    config.visualTheme === 'navy'
      ? { bg: '#0B2545', card: '#13335C', text: '#FFFFFF', sub: '#CBD5E1', accent: '#FFD966' }
      : config.visualTheme === 'glass_dark'
        ? { bg: '#061224', card: 'rgba(255,255,255,0.09)', text: '#F8FAFC', sub: '#9FB3CC', accent: '#F5B700' }
        : { bg: '#FFFFFF', card: '#F5F7FA', text: '#0B1D35', sub: '#475569', accent: '#0E2F56' };

  const pinnedAnn = snapshot.urgentJob
    ? announcements.find((a) => a.id === snapshot.urgentJob?.id) || null
    : null;

  return (
    <View style={{ gap: 12 }}>
      {/* Üst Tanıtım & Tema Seçici */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.headRow}>
          <Text style={[styles.title, { color: theme.text }]}>
            📱 Ana Ekran & Kilit Ekranı Widget Stüdyosu
          </Text>
          <View style={[styles.badge, { backgroundColor: theme.successSoft }]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: theme.success }}>
              iOS & Android
            </Text>
          </View>
        </View>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          Uygulamayı açmadan kilit ekranından son başvuru geri sayımını, ana ekranından uygun KPSS ilanlarını ve yedek çağrılarını canlı izle. Aşağıdan görünümü özelleştir!
        </Text>

        <Text style={[styles.lbl, { color: theme.textMuted }]}>Widget Görünüm Teması</Text>
        <View style={styles.row3}>
          {(
            [
              ['navy', '🦉 Baykuş'],
              ['glass_dark', 'Gece Cam'],
              ['clean_light', 'Açık Sade'],
            ] as Array<[WidgetVisualTheme, string]>
          ).map(([k, lbl]) => {
            const active = config.visualTheme === k;
            return (
              <Pressable
                key={k}
                onPress={() => onUpdateConfig({ ...config, visualTheme: k })}
                style={[
                  styles.themeChip,
                  {
                    backgroundColor: active ? theme.primary : theme.surfaceAlt,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : theme.textMuted }}>
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.lbl, { color: theme.textMuted }]}>
          Kilit Ekranına Sabitlenecek İlan (Geri Sayım)
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          <Pressable
            onPress={() => onUpdateConfig({ ...config, pinnedAnnouncementId: null })}
            style={[
              styles.pinChip,
              {
                backgroundColor: !config.pinnedAnnouncementId ? theme.accent : theme.surfaceAlt,
                borderColor: !config.pinnedAnnouncementId ? theme.accent : theme.border,
              },
            ]}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: !config.pinnedAnnouncementId ? '#FFFFFF' : theme.textMuted }}>
              ⚡ Otomatik En Acil İlan
            </Text>
          </Pressable>
          {announcements.slice(0, 6).map((a) => {
            const active = config.pinnedAnnouncementId === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => onUpdateConfig({ ...config, pinnedAnnouncementId: a.id })}
                style={[
                  styles.pinChip,
                  {
                    backgroundColor: active ? theme.primary : theme.surfaceAlt,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#FFFFFF' : theme.textMuted }}>
                  {a.institutionShort}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* --- CANLI ÖNİZLEME 1: KİLİT EKRANI (LOCK SCREEN) --- */}
      <View style={[styles.lockFrame, { backgroundColor: '#09152B', borderColor: theme.border }]}>
        <View style={styles.lockTopMeta}>
          <Ionicons name="lock-closed" size={14} color="#94A3B8" />
          <Text style={styles.lockDate}>26 Aralık Cumartesi</Text>
        </View>

        {/* Kilit Ekranı Widget 1: Satır İçi (Inline) */}
        {config.enabledWidgets.lockReserveInline && (
          <Pressable
            onPress={() => snapshot.urgentJob && onOpenAnnouncement(snapshot.urgentJob.id)}
            style={styles.lockInlineBar}
          >
            <Text style={styles.lockInlineText} numberOfLines={1}>
              🧭 {snapshot.urgentJob ? `${snapshot.urgentJob.institutionShort}: Son ${snapshot.urgentJob.daysLeft}g` : 'KPSS Radar'} • {snapshot.matchingCount} Uygun İlan
            </Text>
          </Pressable>
        )}

        <Text style={styles.lockClock}>12:30</Text>

        {/* Kilit Ekranı Widget 2 & 3: Dairesel + Dikdörtgen */}
        {config.enabledWidgets.lockCountdown && (
          <View style={styles.lockWidgetsRow}>
            {/* Dairesel Geri Sayım */}
            <Pressable
              onPress={() => snapshot.urgentJob && onOpenAnnouncement(snapshot.urgentJob.id)}
              style={styles.lockCircle}
            >
              <Text style={styles.lockCircleNum}>
                {snapshot.urgentJob ? `${snapshot.urgentJob.daysLeft}g` : `${snapshot.nearestMilestone.daysLeft}g`}
              </Text>
              <Text style={styles.lockCircleSub}>SON GÜN</Text>
            </Pressable>

            {/* Dikdörtgen Canlı Durum */}
            <Pressable
              onPress={() => snapshot.urgentJob && onOpenAnnouncement(snapshot.urgentJob.id)}
              style={styles.lockRect}
            >
              <Text style={styles.lockRectHead} numberOfLines={1}>
                🦉 Kadro Baykuşu • {snapshot.matchingCount} Uygun
              </Text>
              <Text style={styles.lockRectLine} numberOfLines={1}>
                ⏳ {snapshot.urgentJob?.institutionShort}: Son {snapshot.urgentJob?.daysLeft} gün
              </Text>
              <Text
                style={[
                  styles.lockRectSub,
                  snapshot.trackedSummary.hasReserveAlert && { color: '#FCA5A5', fontWeight: '800' },
                ]}
                numberOfLines={1}
              >
                {snapshot.trackedSummary.headline}
              </Text>
            </Pressable>
          </View>
        )}
        <Text style={styles.previewCaption}>🔒 Kilit Ekranı Canlı Widget Önizlemesi (Dokunulabilir)</Text>
      </View>

      {/* --- CANLI ÖNİZLEME 2: ANA EKRAN (HOME SCREEN — MEDIUM 4x2 & SMALL 2x2) --- */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          🏠 Ana Ekran (Home Screen) Canlı Widget’ları
        </Text>

        {/* Home Medium 4x2 Widget */}
        {config.enabledWidgets.homeRadarMedium && (
          <View
            style={[
              styles.homeWidgetMedium,
              { backgroundColor: wColors.bg, borderColor: theme.border },
            ]}
          >
            <View style={styles.hwHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Image
                  source={require('../../assets/icon.png')}
                  style={{ width: 18, height: 18, borderRadius: 5 }}
                />
                <Text style={{ fontSize: 12, fontWeight: '900', color: wColors.accent }}>
                  Kadro Baykuşu • Canlı Radar
                </Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: '700', color: wColors.sub }}>
                {snapshot.primaryScoreLabel} • {snapshot.updatedAt}
              </Text>
            </View>

            <View style={styles.hwMidGrid}>
              <View style={[styles.hwMetric, { backgroundColor: wColors.card }]}>
                <Text style={{ fontSize: 22, fontWeight: '900', color: wColors.text }}>
                  {snapshot.matchingCount}
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: wColors.sub }}>
                  %100 Uygun
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '800', color: wColors.accent, marginTop: 2 }}>
                  💎 {snapshot.microQuotaCount} Mikro (1–5)
                </Text>
              </View>

              <View style={{ flex: 1.5, gap: 6 }}>
                {snapshot.topMatching.slice(0, 2).map((job) => (
                  <Pressable
                    key={job.id}
                    onPress={() => onOpenAnnouncement(job.id)}
                    style={[styles.hwMiniJob, { backgroundColor: wColors.card }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: wColors.text }} numberOfLines={1}>
                      {job.institutionShort} ({job.quota}K)
                    </Text>
                    <Text style={{ fontSize: 11, color: wColors.sub }} numberOfLines={1}>
                      Son {job.daysLeft}g • {job.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* Home Small 2x2 Widget + Hızlı Takvim Kartı */}
        {config.enabledWidgets.homeScoreSmall && (
          <View style={styles.smallPair}>
            <View
              style={[
                styles.homeWidgetSmall,
                { backgroundColor: wColors.bg, borderColor: theme.border },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: wColors.accent }}>
                📅 YAKLAŞAN SINAV / ATAMA
              </Text>
              <Text style={{ fontSize: 24, fontWeight: '900', color: wColors.text, marginTop: 2 }}>
                {snapshot.nearestMilestone.daysLeft} Gün
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: wColors.sub }} numberOfLines={2}>
                {snapshot.nearestMilestone.title}
              </Text>
            </View>

            <View
              style={[
                styles.homeWidgetSmall,
                { backgroundColor: wColors.bg, borderColor: theme.border },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#F87171' }}>
                ⏳ ACİL SON BAŞVURU
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: wColors.text, marginTop: 2 }}>
                {snapshot.urgentJob ? `Son ${snapshot.urgentJob.daysLeft}g` : '-'}
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: wColors.sub }} numberOfLines={1}>
                {snapshot.urgentJob?.institutionShort || 'İlan Yok'}
              </Text>
              {pinnedAnn && (
                <Pressable
                  onPress={() => onQuickAddCalendar(pinnedAnn)}
                  style={styles.hwCalBtn}
                >
                  <Ionicons name="calendar-outline" size={12} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                    Takvime Ekle
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* Widget Aç/Kapat Anahtarları */}
        <View style={{ gap: 6, marginTop: 4 }}>
          <View style={styles.switchRow}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text, flex: 1 }}>
              🔒 Kilit Ekranı — Dairesel & Dikdörtgen Geri Sayım
            </Text>
            <Switch
              value={config.enabledWidgets.lockCountdown}
              onValueChange={(v) =>
                onUpdateConfig({
                  ...config,
                  enabledWidgets: { ...config.enabledWidgets, lockCountdown: v },
                })
              }
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text, flex: 1 }}>
              🔒 Kilit Ekranı — Saat Üstü Satır İçi Şerit
            </Text>
            <Switch
              value={config.enabledWidgets.lockReserveInline}
              onValueChange={(v) =>
                onUpdateConfig({
                  ...config,
                  enabledWidgets: { ...config.enabledWidgets, lockReserveInline: v },
                })
              }
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text, flex: 1 }}>
              🏠 Ana Ekran — Orta Boy (4×2) Canlı İlan Radarı
            </Text>
            <Switch
              value={config.enabledWidgets.homeRadarMedium}
              onValueChange={(v) =>
                onUpdateConfig({
                  ...config,
                  enabledWidgets: { ...config.enabledWidgets, homeRadarMedium: v },
                })
              }
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.text, flex: 1 }}>
              🏠 Ana Ekran — Küçük Boy (2×2) Geri Sayım & Takvim
            </Text>
            <Switch
              value={config.enabledWidgets.homeScoreSmall}
              onValueChange={(v) =>
                onUpdateConfig({
                  ...config,
                  enabledWidgets: { ...config.enabledWidgets, homeScoreSmall: v },
                })
              }
            />
          </View>
        </View>

        <Pressable
          onPress={() => {
            onSyncWidgetNow();
            setSyncedNotice(true);
            setTimeout(() => setSyncedNotice(false), 2600);
          }}
          style={[styles.syncBtn, { backgroundColor: theme.primary }]}
        >
          <Ionicons name="sync-outline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
            {syncedNotice
              ? '✓ Widget Köprüsü Güncellendi!'
              : 'Widget Verisini Şimdi Senkronize Et'}
          </Text>
        </Pressable>

        {/* Telefona Ekleme Rehberi */}
        <View style={[styles.guideBox, { backgroundColor: theme.surfaceAlt }]}>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
            📲 Telefonuna Widget Nasıl Eklenir? (Native iOS & Android Hazır)
          </Text>
          <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 18 }}>
            • <Text style={{ fontWeight: '700' }}>iPhone (iOS WidgetKit):</Text> Kilit ekranına veya ana ekrana uzun bas → Sol üstten <Text style={{ fontWeight: '700' }}>+</Text> → <Text style={{ fontWeight: '700' }}>Kadro Baykuşu</Text> seç.{'\n'}
            • <Text style={{ fontWeight: '700' }}>Android (AppWidget):</Text> Ana ekranda boş alana uzun bas → <Text style={{ fontWeight: '700' }}>Widget’lar</Text> → <Text style={{ fontWeight: '700' }}>Kadro Baykuşu Canlı Radar</Text> sürükleyip bırak.
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '800', flex: 1 },
  sub: { fontSize: 12.5, lineHeight: 18 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  lbl: { fontSize: 11.5, fontWeight: '700' },
  row3: { flexDirection: 'row', gap: 7 },
  themeChip: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  pinChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  lockFrame: { borderRadius: 22, borderWidth: 1, padding: 16, alignItems: 'center', gap: 8 },
  lockTopMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lockDate: { color: '#CBD5E1', fontSize: 12.5, fontWeight: '700' },
  lockInlineBar: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  lockInlineText: { color: '#E2E8F0', fontSize: 11.5, fontWeight: '700' },
  lockClock: { color: '#FFFFFF', fontSize: 44, fontWeight: '900', letterSpacing: -1 },
  lockWidgetsRow: { flexDirection: 'row', width: '100%', gap: 10, marginTop: 2 },
  lockCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: '#14B8A6',
    backgroundColor: 'rgba(20, 184, 166, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockCircleNum: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  lockCircleSub: { color: '#5EEAD4', fontSize: 9.5, fontWeight: '800' },
  lockRect: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    justifyContent: 'center',
    gap: 2,
  },
  lockRectHead: { color: '#5EEAD4', fontSize: 11.5, fontWeight: '800' },
  lockRectLine: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  lockRectSub: { color: '#CBD5E1', fontSize: 11 },
  previewCaption: { color: '#64748B', fontSize: 11, fontWeight: '600', marginTop: 2 },
  homeWidgetMedium: { borderRadius: 18, borderWidth: 1, padding: 13, gap: 9 },
  hwHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hwMidGrid: { flexDirection: 'row', gap: 9 },
  hwMetric: { flex: 1, borderRadius: 13, padding: 10, justifyContent: 'center' },
  hwMiniJob: { borderRadius: 11, paddingHorizontal: 10, paddingVertical: 7 },
  smallPair: { flexDirection: 'row', gap: 10 },
  homeWidgetSmall: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 12, gap: 4 },
  hwCalBtn: {
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#0D9488',
    paddingVertical: 6,
    borderRadius: 8,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 2 },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 12,
  },
  guideBox: { borderRadius: 12, padding: 11, gap: 4 },
});
