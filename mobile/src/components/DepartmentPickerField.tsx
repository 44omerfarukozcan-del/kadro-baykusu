import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EducationLevel } from '../types';
import { ThemePalette } from '../theme';
import {
  DEPARTMENT_CATALOG_COUNTS,
  DepartmentOption,
  FULL_DEPARTMENT_OPTIONS,
  normalizeTrSearch,
  searchDepartments,
} from '../data/departmentsCatalog';

interface DepartmentPickerFieldProps {
  educationLevel: EducationLevel;
  selectedCode: string;
  selectedName: string;
  theme: ThemePalette;
  onSelect: (dept: { code: string; name: string }) => void;
}

const POPULAR_NAMES_BY_EDU: Record<EducationLevel, string[]> = {
  lisans: [
    'İşletme',
    'İktisat',
    'Hukuk',
    'Kamu Yönetimi',
    'Hemşirelik',
    'Bilgisayar Mühendisliği',
    'Diğer / Herhangi Bir Lisans Programı (4001)',
  ],
  onlisans: [
    'Adalet',
    'Büro Yönetimi ve Yönetici Asistanlığı',
    'Bilgisayar Programcılığı',
    'Tıbbi Dokümantasyon ve Sekreterlik',
    'Muhasebe ve Vergi Uygulamaları',
    'Diğer / Herhangi Bir Önlisans Programı (3001)',
  ],
  ortaogretim: [
    'Anadolu Lisesi',
    'Fen Lisesi',
    'Anadolu İmam Hatip Lisesi',
    'Açık Öğretim Lisesi (AÖL)',
    'Meslek Lisesi — Bilişim Teknolojileri (Yazılım Geliştirme)',
    'Meslek Lisesi — Adalet (Zabıt Kâtipliği / İnfaz ve Koruma)',
  ],
};

const LISE_SUBFILTERS = [
  { key: 'all', label: 'Tümü' },
  { key: 'Genel Lise', label: 'Anadolu / Fen / Genel' },
  { key: 'MTAL / Meslek', label: 'Meslek Lisesi (MTAL)' },
  { key: 'Sağlık Meslek', label: 'Sağlık Meslek' },
  { key: 'İmam Hatip', label: 'İmam Hatip' },
  { key: 'Açık Lise', label: 'Açık Lise' },
] as const;

export const DepartmentPickerField: React.FC<DepartmentPickerFieldProps> = ({
  educationLevel,
  selectedCode,
  selectedName,
  theme,
  onSelect,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [liseFilter, setLiseFilter] = useState<string>('all');

  const levelMeta = useMemo(() => {
    if (educationLevel === 'lisans') {
      return {
        sourceLabel: 'YÖK Lisans',
        count: DEPARTMENT_CATALOG_COUNTS.lisans,
        genericCode: '4001',
        placeholder: 'Lisans bölümü veya kod ara... (örn. İşletme, Hukuk, 4431)',
      };
    }
    if (educationLevel === 'onlisans') {
      return {
        sourceLabel: 'YÖK Önlisans',
        count: DEPARTMENT_CATALOG_COUNTS.onlisans,
        genericCode: '3001',
        placeholder: 'Önlisans programı veya kod ara... (örn. Adalet, Büro, 3179)',
      };
    }
    return {
      sourceLabel: 'MEB Ortaöğretim',
      count: DEPARTMENT_CATALOG_COUNTS.ortaogretim,
      genericCode: '2001',
      placeholder: 'Lise türü veya meslek alanı ara... (örn. Anadolu, Bilişim, Sağlık)',
    };
  }, [educationLevel]);

  const popularShortcuts = useMemo(() => {
    const names = POPULAR_NAMES_BY_EDU[educationLevel];
    const pool = FULL_DEPARTMENT_OPTIONS.filter((d) => d.edu === educationLevel);
    return names
      .map((n) => pool.find((d) => d.name === n))
      .filter((d): d is DepartmentOption => Boolean(d));
  }, [educationLevel]);

  const results = useMemo(() => {
    const base = searchDepartments(educationLevel, query, 400);
    if (educationLevel === 'ortaogretim' && liseFilter !== 'all') {
      return base.filter((d) => d.category === liseFilter);
    }
    return base;
  }, [educationLevel, query, liseFilter]);

  const handleOpen = () => {
    setQuery('');
    setLiseFilter('all');
    setModalVisible(true);
  };

  const handlePick = (item: { code: string; name: string }) => {
    onSelect(item);
    setModalVisible(false);
  };

  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const norm = normalizeTrSearch(trimmedQuery);
    return results.some((r) => normalizeTrSearch(r.name) === norm);
  }, [results, trimmedQuery]);

  return (
    <View style={{ gap: 8 }}>
      {/* Seçili Bölüm Kutusu (Tıklanınca Tüm YÖK/MEB Listesinde Arama Açar) */}
      <Pressable
        onPress={handleOpen}
        style={[
          styles.selectorBox,
          { backgroundColor: theme.bg, borderColor: theme.primary },
        ]}
      >
        <View style={[styles.codeBadge, { backgroundColor: theme.primarySoft }]}>
          <Text style={[styles.codeText, { color: theme.primary }]}>
            {selectedCode || 'Seç'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.selectedTitle,
              { color: selectedName ? theme.text : theme.textMuted },
            ]}
            numberOfLines={2}
          >
            {selectedName || 'Bölümünü / lise alanını seç'}
          </Text>
          <Text style={[styles.selectedSub, { color: theme.textMuted }]}>
            {levelMeta.sourceLabel} • {levelMeta.count} bölüm/alan içinde ara
          </Text>
        </View>
        <View style={[styles.searchTriggerPill, { backgroundColor: theme.primary }]}>
          <Ionicons name="search" size={14} color="#FFFFFF" />
          <Text style={styles.searchTriggerText}>Ara</Text>
        </View>
      </Pressable>

      {/* Sık Seçilen Kısayollar */}
      <View style={styles.quickWrap}>
        {popularShortcuts.map((d) => {
          const active = selectedName === d.name && selectedCode === d.code;
          return (
            <Pressable
              key={d.id}
              onPress={() => onSelect({ code: d.code, name: d.name })}
              style={[
                styles.quickChip,
                {
                  backgroundColor: active ? theme.primarySoft : theme.surfaceAlt,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '700',
                  color: active ? theme.primary : theme.textMuted,
                }}
                numberOfLines={1}
              >
                {d.name.replace(/^Meslek Lisesi — /, '').replace(/^Diğer \/ /, '')}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={handleOpen}
          style={[
            styles.quickChip,
            {
              backgroundColor: theme.goldSoft,
              borderColor: '#F5B700',
            },
          ]}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.goldText }}>
            + Tüm {levelMeta.count} Bölümde Ara
          </Text>
        </Pressable>
      </View>

      {/* Tam YÖK / MEB Aranabilir Bölüm Seçici Modalı */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={[styles.modalRoot, { backgroundColor: theme.bg }]}>
          {/* Üst Başlık */}
          <View
            style={[
              styles.modalHeader,
              { backgroundColor: theme.surface, borderBottomColor: theme.border },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {levelMeta.sourceLabel} Bölümleri ({levelMeta.count})
              </Text>
              <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                {educationLevel === 'ortaogretim'
                  ? 'MEB tüm lise türleri ve Mesleki & Teknik Anadolu Lisesi alanları'
                  : 'YÖK Atlas resmi program listesi ve ÖSYM nitelik kodları'}
              </Text>
            </View>
            <Pressable
              onPress={() => setModalVisible(false)}
              style={[styles.closeBtn, { backgroundColor: theme.surfaceAlt }]}
            >
              <Ionicons name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          {/* Arama Kutusu */}
          <View
            style={[
              styles.searchBarWrap,
              { backgroundColor: theme.surface, borderBottomColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.searchInputRow,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              <Ionicons name="search" size={18} color={theme.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={levelMeta.placeholder}
                placeholderTextColor={theme.textMuted}
                autoFocus
                style={[styles.searchInput, { color: theme.text }]}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={theme.textMuted} />
                </Pressable>
              )}
            </View>

            {/* Lise için Alt Kategori Filtresi (Anadolu / Meslek / Sağlık / İmam Hatip / Açık) */}
            {educationLevel === 'ortaogretim' && (
              <View style={styles.filterRow}>
                {LISE_SUBFILTERS.map((f) => {
                  const active = liseFilter === f.key;
                  return (
                    <Pressable
                      key={f.key}
                      onPress={() => setLiseFilter(f.key)}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: active ? theme.primary : theme.surfaceAlt,
                          borderColor: active ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: active ? '#FFFFFF' : theme.textMuted,
                        }}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Text style={{ fontSize: 11.5, color: theme.textMuted, fontWeight: '600' }}>
              {results.length} sonuç gösteriliyor
            </Text>
          </View>

          {/* Bölüm Listesi */}
          <FlatList
            data={results}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const active = selectedName === item.name && selectedCode === item.code;
              return (
                <Pressable
                  onPress={() => handlePick({ code: item.code, name: item.name })}
                  style={[
                    styles.listRow,
                    {
                      backgroundColor: active ? theme.primarySoft : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.rowCodeBadge,
                      { backgroundColor: active ? theme.primary : theme.surfaceAlt },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '900',
                        color: active ? '#FFFFFF' : theme.primary,
                      }}
                    >
                      {item.code}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowName, { color: theme.text }]}>{item.name}</Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>
                      {item.source}
                      {item.category ? ` • ${item.category}` : ''}
                      {item.code === levelMeta.genericCode ? ' • Genel Nitelik Kodu' : ' • Özel ÖSYM Kodu'}
                    </Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={20} color={theme.primary} />}
                </Pressable>
              );
            }}
            ListFooterComponent={
              trimmedQuery.length >= 2 && !hasExactMatch ? (
                <Pressable
                  onPress={() =>
                    handlePick({ code: levelMeta.genericCode, name: trimmedQuery })
                  }
                  style={[
                    styles.customAddRow,
                    { backgroundColor: theme.goldSoft, borderColor: '#F5B700' },
                  ]}
                >
                  <Ionicons name="add-circle-outline" size={20} color={theme.goldText} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.goldText }}>
                      “{trimmedQuery}” olarak seç ({levelMeta.genericCode})
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>
                      Aradığın alt dal listede farklı geçiyorsa kendi bölüm adınla devam edebilirsin.
                    </Text>
                  </View>
                </Pressable>
              ) : undefined
            }
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  selectorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.4,
  },
  codeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  codeText: { fontSize: 12, fontWeight: '900' },
  selectedTitle: { fontSize: 13.5, fontWeight: '800', lineHeight: 18 },
  selectedSub: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  searchTriggerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  searchTriggerText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  quickWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  quickChip: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    maxWidth: '100%',
  },
  modalRoot: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 16, fontWeight: '900' },
  modalSub: { fontSize: 11.5, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', paddingVertical: 0 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  listContent: { padding: 12, gap: 7, paddingBottom: 32 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  rowCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    minWidth: 48,
    alignItems: 'center',
  },
  rowName: { fontSize: 13.5, fontWeight: '700', lineHeight: 18 },
  customAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.2,
    marginTop: 6,
  },
});
