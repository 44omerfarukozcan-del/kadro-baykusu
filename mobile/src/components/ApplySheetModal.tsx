import React from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { Announcement, MatchEvaluation } from '../types';
import { ThemePalette } from '../theme';

interface ApplySheetModalProps {
  visible: boolean;
  announcement: Announcement;
  evaluation: MatchEvaluation;
  readyDocCount: number;
  isAlreadyTracked: boolean;
  theme: ThemePalette;
  onClose: () => void;
  onMarkApplied: () => void;
}

export const ApplySheetModal: React.FC<ApplySheetModalProps> = ({
  visible,
  announcement,
  evaluation,
  readyDocCount,
  isAlreadyTracked,
  theme,
  onClose,
  onMarkApplied,
}) => {
  const totalDocs = announcement.documents.length;

  // Başvuru URL'si ile PDF/Duyuru URL'sinin aynı olması durumunda iki kez aynı linki açma
  const isSameUrl =
    Boolean(announcement.officialApplyUrl) &&
    Boolean(announcement.officialPdfUrl) &&
    announcement.officialApplyUrl.trim() === announcement.officialPdfUrl.trim();
  const applyIsPdf = announcement.officialApplyUrl.toLowerCase().endsWith('.pdf');

  const applyIsDirectKariyer = announcement.officialApplyUrl.toLowerCase().includes('ilandetay?i=');
  const applyIsPortalSearch =
    !applyIsDirectKariyer &&
    (announcement.officialApplyUrl.toLowerCase().includes('kariyerkapisi.gov.tr') ||
      announcement.officialApplyUrl.toLowerCase().includes('iskur.gov.tr') ||
      announcement.officialApplyUrl.toLowerCase().includes('vakifilan.aile.gov.tr'));

  const applyButtonLabel = (() => {
    const u = announcement.officialApplyUrl.toLowerCase();
    if (applyIsDirectKariyer) return 'Doğrudan İlan Başvuru Sayfasını Aç';
    if (u.includes('kariyerkapisi')) return 'Kariyer Kapısı İlan Listesini Aç';
    if (u.includes('iskur.gov.tr')) return 'İŞKUR e-Şube İlan Listesini Aç';
    if (u.includes('personeltemin.msb.gov.tr')) return 'MSB Personel Temin Sayfasını Aç';
    if (u.includes('vakifilan.aile.gov.tr')) return 'SYDV Resmî Başvuru Portalını Aç';
    if (u.includes('ais.osym.gov.tr')) return 'ÖSYM AİS Başvuru Sayfasını Aç';
    if (u.includes('jandarma.gov.tr')) return 'Jandarma PTS Başvuru Sayfasını Aç';
    if (u.includes('turkiye.gov.tr')) return 'e-Devlet Başvuru Sayfasını Aç';
    if (applyIsPdf) return 'Resmî İlan Metnini (PDF) Aç';
    try {
      const host = new URL(announcement.officialApplyUrl).hostname.replace(/^www\./, '');
      return `${host} Başvuru Sayfasını Aç`;
    } catch {
      return `${announcement.sourceLabel} Başvuru Sayfasını Aç`;
    }
  })();

  const openOfficialPage = async (url: string) => {
    try {
      if (Platform.OS === 'web') {
        await Linking.openURL(url);
      } else {
        await WebBrowser.openBrowserAsync(url, {
          presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
          toolbarColor: theme.primary,
        });
      }
    } catch {
      await Linking.openURL(url);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>
              Resmi Başvuru Sayfasına Git
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={theme.textMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {/* Resmi Güven Kalkanı */}
            <View style={[styles.box, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
              <View style={styles.boxRow}>
                <Ionicons name="lock-closed" size={16} color={theme.success} />
                <Text style={[styles.boxTitle, { color: theme.success }]}>
                  {applyIsDirectKariyer ? 'Doğrudan İlan Başvuru Linki' : 'Resmi Başvuru Adresi'}
                </Text>
              </View>
              <Text style={[styles.boxText, { color: theme.text }]} numberOfLines={2}>
                Adres: <Text style={{ fontWeight: '700' }}>{announcement.officialApplyUrl}</Text>
              </Text>
              {applyIsPortalSearch && (
                <Text style={[styles.boxSub, { color: theme.primary, fontWeight: '700' }]}>
                  İpucu: Açılan sayfada arama kutusuna “{announcement.institutionShort}” yazarak doğrudan bu ilana ulaşabilirsin.
                </Text>
              )}
              <Text style={[styles.boxSub, { color: theme.textMuted }]}>
                Kadro Baykuşu bağımsız bir uygulamadır; senden T.C. kimlik, şifre veya başvuru ücreti istemez. Başvurunu doğrudan resmi {announcement.sourceLabel} sayfasından yaparsın.
              </Text>
            </View>

            {/* 4/B Ceza Kalkanı Uyarısı */}
            {evaluation.penalty4BWarning && (
              <View style={[styles.box, { backgroundColor: theme.dangerSoft, borderColor: theme.danger }]}>
                <View style={styles.boxRow}>
                  <Ionicons name="shield-half" size={16} color={theme.danger} />
                  <Text style={[styles.boxTitle, { color: theme.danger }]}>
                    4/B 1 Yıl Bekleme Uyarısı
                  </Text>
                </View>
                <Text style={[styles.boxSub, { color: theme.text }]}>
                  {evaluation.penalty4BWarning}
                </Text>
              </View>
            )}

            {/* Merkezi Atama Kalkanı */}
            {evaluation.centralAtamaWarning && (
              <View style={[styles.box, { backgroundColor: theme.dangerSoft, borderColor: theme.danger }]}>
                <Text style={[styles.boxSub, { color: theme.danger, fontWeight: '700' }]}>
                  {evaluation.centralAtamaWarning}
                </Text>
              </View>
            )}

            {/* Eksik Şart Uyarısı */}
            {evaluation.failCount > 0 && (
              <View style={[styles.box, { backgroundColor: theme.warningSoft, borderColor: theme.warning }]}>
                <Text style={[styles.boxTitle, { color: theme.warning }]}>
                  ⚠️ Profilinde {evaluation.failCount} Şart Uyuşmuyor Görünüyor
                </Text>
                <Text style={[styles.boxSub, { color: theme.text }]}>
                  Başvuru yapmadan önce mutlaka resmi PDF duyurusundaki özel şartları tekrar kontrol edin.
                </Text>
              </View>
            )}

            {/* Belge Hazırlık Özeti */}
            <View style={[styles.docRow, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
              <Ionicons name="document-text-outline" size={18} color={theme.primary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.docTitle, { color: theme.text }]}>
                  Belge Hazırlık Durumu: {readyDocCount} / {totalDocs} Hazır
                </Text>
                <Text style={[styles.docHint, { color: theme.textMuted }]}>
                  Son başvuru: {announcement.deadlineDate} • {announcement.deadlineTime}
                </Text>
              </View>
            </View>

            {/* Doğrudan Resmi Başvuru Sayfasına Git Butonu */}
            <Pressable
              onPress={() => openOfficialPage(announcement.officialApplyUrl)}
              style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            >
              <Ionicons name="open-outline" size={18} color={theme.primaryText} />
              <Text style={[styles.primaryBtnText, { color: theme.primaryText }]}>
                {applyButtonLabel}
              </Text>
            </Pressable>

            {/* Resmi PDF / Duyuru Metnini Aç (Başvuru linkinden farklıysa göster!) */}
            {Boolean(announcement.officialPdfUrl) && !isSameUrl && (
              <Pressable
                onPress={() => openOfficialPage(announcement.officialPdfUrl)}
                style={[styles.secondaryBtn, { borderColor: theme.border, backgroundColor: theme.surfaceAlt }]}
              >
                <Ionicons name="reader-outline" size={16} color={theme.text} />
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                  Resmî İlan Metni / PDF Duyurusunu İncele
                </Text>
              </Pressable>
            )}

            {/* Başvuru Sonrası Süreç & Yedek Takibine Al */}
            <Pressable
              onPress={onMarkApplied}
              style={[styles.trackBtn, { borderColor: theme.success, backgroundColor: theme.successSoft }]}
            >
              <Ionicons name="checkmark-circle" size={18} color={theme.success} />
              <Text style={[styles.trackBtnText, { color: theme.success }]}>
                {isAlreadyTracked
                  ? 'Takibimde Kayıtlı — Süreç Ekranına Git'
                  : 'Başvurdum, takibe al'}
              </Text>
            </Pressable>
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
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: '86%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    gap: 12,
  },
  box: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 5,
  },
  boxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  boxTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  boxText: {
    fontSize: 12.5,
  },
  boxSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  docHint: {
    fontSize: 12,
    marginTop: 2,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  trackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  trackBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
