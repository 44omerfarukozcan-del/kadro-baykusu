import React, { useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppNotification, NotificationPrefs } from '../types';
import { ThemePalette } from '../theme';

export interface PushStatusInfo {
  registered: boolean;
  isRealDevicePush: boolean;
  permissionGranted: boolean;
  statusNote?: string;
}

interface NotificationsModalProps {
  visible: boolean;
  notifications: AppNotification[];
  prefs: NotificationPrefs;
  pushStatus: PushStatusInfo;
  theme: ThemePalette;
  onClose: () => void;
  onMarkAllRead: () => void;
  onPressNotification: (n: AppNotification) => void;
  onUpdatePrefs: (next: NotificationPrefs) => void;
  onTriggerSmartScan: () => void;
  onRequestPushEnable: () => Promise<void>;
  onSendTestPush: () => Promise<void>;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  visible,
  notifications,
  prefs,
  pushStatus,
  theme,
  onClose,
  onMarkAllRead,
  onPressNotification,
  onUpdatePrefs,
  onTriggerSmartScan,
  onRequestPushEnable,
  onSendTestPush,
}) => {
  const [showPrefs, setShowPrefs] = useState(false);
  const [testingPush, setTestingPush] = useState(false);

  const tierStyle = (tier: AppNotification['tier']) => {
    switch (tier) {
      case 'match':
        return { label: '🔴 Tam Eşleşme', bg: theme.successSoft, fg: theme.success };
      case 'process':
        return { label: '🟣 Süreç / Yedek', bg: theme.purpleSoft, fg: theme.purple };
      case 'deadline':
        return { label: '🟠 Son 48 Saat', bg: theme.warningSoft, fg: theme.warning };
      case 'digest':
        return { label: '⚪ Sessiz Özet', bg: theme.primarySoft, fg: theme.primary };
    }
  };

  const handleTest = async () => {
    setTestingPush(true);
    try {
      await onSendTestPush();
    } finally {
      setTestingPush(false);
    }
  };

  const isWeb = Platform.OS === 'web';
  const pushActive = isWeb ? pushStatus.permissionGranted : pushStatus.isRealDevicePush && pushStatus.registered;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Pressable onPress={onClose} style={styles.closeRow}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
            <Text style={[styles.title, { color: theme.text }]}>Bildirimler</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={() => setShowPrefs((s) => !s)}>
              <Ionicons
                name={showPrefs ? 'list-outline' : 'settings-outline'}
                size={20}
                color={theme.primary}
              />
            </Pressable>
            <Pressable onPress={onMarkAllRead}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.primary }}>
                Tümünü Oku
              </Text>
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {/* Anlık Telefon Bildirimi & Otomatik Tarama Durumu */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: pushActive ? theme.success : theme.border,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={[
                  styles.statusIconBox,
                  { backgroundColor: pushActive ? theme.successSoft : theme.primarySoft },
                ]}
              >
                <Ionicons
                  name={pushActive ? 'notifications' : 'notifications-outline'}
                  size={20}
                  color={pushActive ? theme.success : theme.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                  {isWeb
                    ? pushStatus.permissionGranted
                      ? 'Otomatik Tarama + Tarayıcı Bildirimi Aktif'
                      : 'Otomatik İlan Tarama Aktif (Her 10 dk)'
                    : pushActive
                      ? 'Anlık Telefon Bildirimi Aktif'
                      : 'Telefon Bildirimlerini Aktifleştir'}
                </Text>
                <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 17, marginTop: 2 }}>
                  {isWeb
                    ? 'Site resmî kaynakları 10 dakikada bir kendiliğinden tarar. Uygulama kapalıyken telefonuna bildirim gelmesi için mobil uygulamadan bildirim izni açık olmalıdır.'
                    : pushActive
                      ? 'SBB, 81 Valilik, Belediye, Adalet ve Resmî Gazete 10 dakikada bir otomatik taranır; profiline %100 uyan ilan açıldığı an telefonuna bildirim düşer.'
                      : pushStatus.statusNote ||
                        'Profiline uyan yeni kamu ilanı açıldığı an telefonuna anlık bildirim gelmesi için bildirim iznini aç.'}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              {!pushActive && (
                <Pressable
                  onPress={() => onRequestPushEnable()}
                  style={[styles.secondaryBtn, { flex: 1, backgroundColor: theme.primary }]}
                >
                  <Ionicons name="checkmark-circle-outline" size={15} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
                    {isWeb ? 'Tarayıcı Bildirimini Aç' : 'Bildirim İzni Ver'}
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={handleTest}
                disabled={testingPush}
                style={[
                  styles.secondaryBtn,
                  {
                    flex: 1,
                    backgroundColor: theme.surfaceAlt,
                    borderWidth: 1,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Ionicons name="paper-plane-outline" size={14} color={theme.primary} />
                <Text style={{ color: theme.text, fontSize: 12.5, fontWeight: '800' }}>
                  {testingPush ? 'Gönderiliyor…' : 'Test Bildirimi Gönder'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Anlık Kontrol Düğmesi */}
          <Pressable
            onPress={onTriggerSmartScan}
            style={[styles.scanBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="sync-outline" size={17} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
              Şimdi Yeni Uygun İlanları Kontrol Et
            </Text>
          </Pressable>

          {/* 4 Seviyeli Sıfır-Spam Bildirim Ayarları */}
          {showPrefs && (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Bildirim Tercihleri</Text>
              <View style={styles.prefLine}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: theme.text }]}>
                    🔴 Tam Eşleşme (Anlık Push)
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Tüm şartların %100 uyduğunda uygulama kapalıyken bile telefonuna bildir.
                  </Text>
                </View>
                <Switch
                  value={prefs.instantMatch}
                  onValueChange={(v) => onUpdatePrefs({ ...prefs, instantMatch: v })}
                  trackColor={{ true: theme.success }}
                />
              </View>
              <View style={styles.prefLine}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: theme.text }]}>
                    🟣 Yedek Liste & Kurum Duyuru Alarmı
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Başvurduğun kurumlarda yedek/mülakat/tekzip çıktığında uyar.
                  </Text>
                </View>
                <Switch
                  value={prefs.reserveAndProcess}
                  onValueChange={(v) => onUpdatePrefs({ ...prefs, reserveAndProcess: v })}
                  trackColor={{ true: theme.purple }}
                />
              </View>
              <View style={styles.prefLine}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: theme.text }]}>
                    🟠 Son 48 Saat & Son 6 Saat Hatırlatıcısı
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Kariyer Kapısı son gün kilitlenmeden önce erken uyarı.
                  </Text>
                </View>
                <Switch
                  value={prefs.deadline48h}
                  onValueChange={(v) => onUpdatePrefs({ ...prefs, deadline48h: v })}
                  trackColor={{ true: theme.warning }}
                />
              </View>
              <View style={styles.prefLine}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: theme.text }]}>
                    ⚪ Akşam 20:00 Sessiz Özet (1 Şartla Kaçanlar)
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Gün içinde rahatsız etmeden tek özet olarak gelir.
                  </Text>
                </View>
                <Switch
                  value={prefs.dailyDigest}
                  onValueChange={(v) => onUpdatePrefs({ ...prefs, dailyDigest: v })}
                  trackColor={{ true: theme.primary }}
                />
              </View>
              <View style={styles.prefLine}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: theme.text }]}>
                    🌙 Gece Sessiz Saatler ({prefs.quietStart} – {prefs.quietEnd})
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Gece sesli bildirim yerine sessiz bildirim düşer.
                  </Text>
                </View>
                <Switch
                  value={prefs.quietHoursEnabled}
                  onValueChange={(v) => onUpdatePrefs({ ...prefs, quietHoursEnabled: v })}
                  trackColor={{ true: theme.primary }}
                />
              </View>
            </View>
          )}

          {/* Boş Durum */}
          {notifications.length === 0 && (
            <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="checkmark-done-circle-outline" size={32} color={theme.success} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>
                Bildirim kutun temiz
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.textMuted, textAlign: 'center', lineHeight: 18 }}>
                Profiline %100 uyan yeni bir kamu ilanı yayımlandığında burada listelenecek ve telefonuna anında düşecek.
              </Text>
            </View>
          )}

          {/* Bildirim Akışı */}
          {notifications.map((n) => {
            const st = tierStyle(n.tier);
            return (
              <Pressable
                key={n.id}
                onPress={() => onPressNotification(n)}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.surface,
                    borderColor: n.unread ? theme.primary : theme.border,
                    borderWidth: n.unread ? 1.5 : 1,
                  },
                ]}
              >
                <View style={styles.notifTop}>
                  <View style={[styles.tierPill, { backgroundColor: st.bg }]}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: st.fg }}>{st.label}</Text>
                  </View>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{n.createdAt}</Text>
                </View>
                <Text style={[styles.notifTitle, { color: theme.text }]}>{n.title}</Text>
                <Text style={[styles.notifBody, { color: theme.textMuted }]}>{n.body}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  closeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  body: {
    padding: 14,
    gap: 10,
    paddingBottom: 40,
  },
  statusIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 11,
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 13,
  },
  card: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    gap: 7,
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  prefLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  prefTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  prefSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  notifTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  notifTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  notifBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});
