import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemePalette } from '../theme';

interface KeyboardTestPanelProps {
  theme: ThemePalette;
}

const EXAM_PASSAGES = [
  {
    title: 'Ceza Mahkemesi Duruşma Zaptı',
    text: 'Mahkememizin açık yargılamasına devam olundu. Sanık müdafii ile katılan vekili duruşma salonunda hazır bulundu. Dosya içerisindeki bilirkişi raporu ve tanık beyanları okunarak taraflara diyecekleri soruldu. Cumhuriyet savcısı esas hakkındaki mütalaasını tekrar ettiğini beyan ederek eksik hususların giderilmesini talep etti. Mahkemece delillerin toplanmış olması ve yargılamanın geldiği aşama dikkate alınarak karar verilmek üzere duruşmanın ertelenmesine oy birliği ile karar verildi. Adalet hizmetlerinin hızlı şeffaf ve tarafsız yürütülmesi hukuk devletinin temel güvencesidir. Zabıt katibi duruşma sırasında söylenen sözleri eksiksiz ve imla kurallarına uygun şekilde tutanağa geçirmekle yükümlüdür.',
  },
  {
    title: '657 DMK & Kamu Hizmeti Metni',
    text: 'Devlet memurları Türkiye Cumhuriyeti Anayasasına ve kanunlarına sadakatle bağlı kalmak ve milletin hizmetinde Türk kanunlarını sadakatle uygulamak zorundadır. Kamu hizmetlerinin yürütülmesinde tarafsızlık eşitlik ve kamu yararı ilkeleri daima ön planda tutulur. Memurlar görevlerini dikkat ve itina ile yerine getirmek ve kendilerine teslim edilen devlet malını korumakla sorumludur. Kurum içi iletişimde nezaket kurallarına uyulması vatandaş memnuniyetini doğrudan artırır. Süresi içinde teslim edilen evraklar kayıt altına alınarak ilgili birimlere ivedilikle sevk edilir.',
  },
];

export const KeyboardTestPanel: React.FC<KeyboardTestPanelProps> = ({ theme }) => {
  const [passageIdx, setPassageIdx] = useState(0);
  const [durationSec, setDurationSec] = useState<180 | 60>(180);
  const [keyboardType, setKeyboardType] = useState<'F' | 'Q'>('Q');
  const [typed, setTyped] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  const targetWords = useMemo(
    () => EXAM_PASSAGES[passageIdx].text.split(/\s+/).filter(Boolean),
    [passageIdx]
  );

  useEffect(() => {
    if (!running || finished) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, finished]);

  const resetTest = (nextDur = durationSec, nextPassage = passageIdx) => {
    setDurationSec(nextDur);
    setPassageIdx(nextPassage);
    setTyped('');
    setSecondsLeft(nextDur);
    setRunning(false);
    setFinished(false);
  };

  const handleTyping = (val: string) => {
    if (finished) return;
    if (!running && val.length > 0) setRunning(true);
    setTyped(val);
  };

  const stats = useMemo(() => {
    const typedWords = typed.trim().split(/\s+/).filter(Boolean);
    let correct = 0;
    let wrong = 0;
    for (let i = 0; i < typedWords.length; i++) {
      if (typedWords[i] === targetWords[i]) correct += 1;
      else wrong += 1;
    }
    const total = typedWords.length;
    const errorRate = total > 0 ? Math.round((wrong / total) * 100) : 0;
    const elapsedSec = Math.max(1, durationSec - secondsLeft);
    const wpm = Math.round((correct / elapsedSec) * 60);
    const requiredWords = durationSec === 180 ? 90 : 30;
    const passed = correct >= requiredWords && errorRate <= 40;
    return { correct, wrong, total, errorRate, wpm, requiredWords, passed };
  }, [typed, targetWords, durationSec, secondsLeft]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.headRow}>
        <Text style={[styles.title, { color: theme.text }]}>
          ⌨️ Adliye Zabıt Katibi Klavye Hız Testi
        </Text>
        <View
          style={[
            styles.timerPill,
            { backgroundColor: secondsLeft <= 15 ? theme.dangerSoft : theme.primarySoft },
          ]}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: '900',
              color: secondsLeft <= 15 ? theme.danger : theme.primary,
            }}
          >
            {mm}:{ss}
          </Text>
        </View>
      </View>

      <Text style={[styles.sub, { color: theme.textMuted }]}>
        Adalet Bakanlığı kuralı: 3 dakikada en az 90 doğru kelime ve %40 altı hata oranı gerekir. Yazmaya başladığın an sayaç otomatik başlar!
      </Text>

      {/* Süre & Klavye Seçicileri */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => resetTest(180, passageIdx)}
          style={[
            styles.chip,
            { backgroundColor: durationSec === 180 ? theme.primary : theme.surfaceAlt },
          ]}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: durationSec === 180 ? '#FFFFFF' : theme.textMuted }}>
            Resmi (3 Dk • 90 Kl.)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => resetTest(60, passageIdx)}
          style={[
            styles.chip,
            { backgroundColor: durationSec === 60 ? theme.primary : theme.surfaceAlt },
          ]}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: durationSec === 60 ? '#FFFFFF' : theme.textMuted }}>
            Hızlı (1 Dk • 30 Kl.)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setKeyboardType((k) => (k === 'F' ? 'Q' : 'F'))}
          style={[styles.chip, { backgroundColor: theme.accentSoft }]}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.accent }}>
            {keyboardType} Klavye
          </Text>
        </Pressable>
      </View>

      {/* Metin Seçimi */}
      <View style={styles.controlsRow}>
        {EXAM_PASSAGES.map((p, idx) => (
          <Pressable
            key={p.title}
            onPress={() => resetTest(durationSec, idx)}
            style={[
              styles.chip,
              {
                borderWidth: 1,
                borderColor: passageIdx === idx ? theme.primary : theme.border,
                backgroundColor: passageIdx === idx ? theme.primarySoft : theme.surface,
              },
            ]}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: passageIdx === idx ? theme.primary : theme.textMuted }}>
              {p.title}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* İmla Metni */}
      <View style={[styles.passageBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
        <Text style={[styles.passageText, { color: theme.text }]}>
          {EXAM_PASSAGES[passageIdx].text}
        </Text>
      </View>

      {/* Yazma Alanı */}
      <TextInput
        value={typed}
        onChangeText={handleTyping}
        placeholder="Yukarıdaki resmi duruşma metnini buraya yazmaya başla..."
        placeholderTextColor={theme.textMuted}
        multiline
        editable={!finished}
        autoCorrect={false}
        style={[
          styles.inputArea,
          { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
        ]}
      />

      {/* Canlı Metrikler */}
      <View style={styles.statsRow}>
        <View style={[styles.statBox, { backgroundColor: theme.successSoft }]}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: theme.success }}>{stats.correct}</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.success }}>Doğru Kelime</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.dangerSoft }]}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: theme.danger }}>{stats.wrong}</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.danger }}>
            Yanlış (%{stats.errorRate})
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.primarySoft }]}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: theme.primary }}>{stats.wpm}</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary }}>Kelime / Dk</Text>
        </View>
      </View>

      {/* Butonlar */}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable
          onPress={() => {
            setRunning(false);
            setFinished(true);
          }}
          style={[styles.btn, { backgroundColor: theme.primary, flex: 1 }]}
        >
          <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>Bitir & Değerlendir</Text>
        </Pressable>
        <Pressable
          onPress={() => resetTest(durationSec, passageIdx)}
          style={[styles.btn, { backgroundColor: theme.surfaceAlt, paddingHorizontal: 14 }]}
        >
          <Ionicons name="refresh" size={16} color={theme.text} />
        </Pressable>
      </View>

      {finished && (
        <View
          style={[
            styles.verdictBox,
            {
              backgroundColor: stats.passed ? theme.successSoft : theme.warningSoft,
              borderColor: stats.passed ? theme.success : theme.warning,
            },
          ]}
        >
          <Text
            style={{
              fontSize: 13.5,
              fontWeight: '900',
              color: stats.passed ? theme.success : theme.warning,
            }}
          >
            {stats.passed
              ? `✅ TEBRİKLER! ${stats.requiredWords} Kelime Barajını Geçtin (${keyboardType} Klavye)`
              : `⚠️ Baraj Altı (${stats.correct}/${stats.requiredWords} Doğru Kelime)`}
          </Text>
          <Text style={{ fontSize: 12, color: theme.text, marginTop: 3, lineHeight: 17 }}>
            {stats.errorRate > 40
              ? 'Hata oranın %40 sınırını aştı — Adalet Bakanlığı sınavında doğruluk en az hız kadar önemlidir.'
              : `Hızın dakikada ${stats.wpm} kelime, hata oranın %${stats.errorRate}. Günde 15 dakika çalışarak rahatlıkla 110+ kelimeye çıkabilirsin!`}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 15, fontWeight: '800', flex: 1 },
  timerPill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 10 },
  sub: { fontSize: 12, lineHeight: 17 },
  controlsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  passageBox: { borderRadius: 12, borderWidth: 1, padding: 11 },
  passageText: { fontSize: 12.5, lineHeight: 19 },
  inputArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    minHeight: 92,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  statsRow: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, borderRadius: 11, paddingVertical: 9, alignItems: 'center' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  verdictBox: { borderRadius: 13, borderWidth: 1, padding: 12 },
});
