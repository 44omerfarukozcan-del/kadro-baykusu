import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { ThemePalette } from '../theme';
import { evaluateTypingAlignment } from '../engine/typingEngine';

interface KeyboardTestPanelProps {
  theme: ThemePalette;
  isPro?: boolean;
  onOpenPaywall?: (featureLabel?: string) => void;
}

interface KeyboardAttempt {
  id: string;
  dateLabel: string;
  passageTitle: string;
  durationSec: number;
  keyboardType: 'F' | 'Q';
  strictPunctuation: boolean;
  correct: number;
  wrong: number;
  wpm: number;
  errorRate: number;
  passed: boolean;
}

const HISTORY_KEY = '@kadrobaykusu/keyboard_history_v1';

const EXAM_PASSAGES = [
  {
    id: 'cmk',
    title: 'Ceza Duruşma Zaptı',
    tag: 'CMK • Resmi',
    text: 'Mahkememizin açık yargılamasına devam olundu. Sanık müdafii ile katılan vekili duruşma salonunda hazır bulundu. Dosya içerisindeki bilirkişi raporu ve tanık beyanları okunarak taraflara diyecekleri soruldu. Cumhuriyet savcısı esas hakkındaki mütalaasını tekrar ettiğini beyan ederek eksik hususların giderilmesini talep etti. Mahkemece delillerin toplanmış olması ve yargılamanın geldiği aşama dikkate alınarak karar verilmek üzere duruşmanın ertelenmesine oy birliği ile karar verildi. Adalet hizmetlerinin hızlı, şeffaf ve tarafsız yürütülmesi hukuk devletinin temel güvencesidir. Zabıt katibi duruşma sırasında söylenen sözleri eksiksiz ve imla kurallarına uygun şekilde tutanağa geçirmekle yükümlüdür. Dosya içerisindeki tüm müzekkereler kontrol edilerek ilgili kurumlara UYAP üzerinden ivedilikle gönderildi. Taraflara yasal süreler ve istinaf kanun yolu açıkça hatırlatıldı. Karar açıkça okunup usulen anlatıldı. Duruşma tutanağı mahkeme başkanı, üyeler ve zabıt katibi tarafından elektronik imza ile onaylanarak dosya içerisine kaydedildi. Bir sonraki celsede dinlenmesine karar verilen tanıklar adına zorla getirme müzekkeresi düzenlenmesine ve ilgili kolluk birimine gönderilmesine karar verildi.',
  },
  {
    id: 'dmk',
    title: '657 DMK & Memuriyet',
    tag: '657 DMK',
    text: 'Devlet memurları Türkiye Cumhuriyeti Anayasasına ve kanunlarına sadakatle bağlı kalmak ve milletin hizmetinde Türk kanunlarını sadakatle uygulamak zorundadır. Kamu hizmetlerinin yürütülmesinde tarafsızlık, eşitlik ve kamu yararı ilkeleri daima ön planda tutulur. Memurlar görevlerini dikkat ve itina ile yerine getirmek ve kendilerine teslim edilen devlet malını korumakla sorumludur. Kurum içi iletişimde nezaket kurallarına uyulması vatandaş memnuniyetini doğrudan artırır. Süresi içinde teslim edilen evraklar kayıt altına alınarak ilgili birimlere ivedilikle sevk edilir. Devlet memurları herhangi bir siyasi partiye üye olamaz, görevlerini yerine getirirken dil, ırk, cinsiyet, siyasi düşünce, felsefi inanç, din ve mezhep ayrımı yapamazlar. Adaylık süresi bir yıldan az iki yıldan çok olamaz. Temel eğitim, hazırlayıcı eğitim ve staj devrelerini başarıyla tamamlayan adayların asaleti onaylanır. Memurlar kanun, tüzük ve yönetmeliklerde belirtilen esaslara uymakla ve amirler tarafından verilen görevleri yerine getirmekle yükümlüdür. Konusu suç teşkil eden emir hiçbir suretle yerine getirilmez; yerine getiren kimse sorumluluktan kurtulamaz.',
  },
  {
    id: 'hmk',
    title: 'Hukuk Gerekçeli Karar',
    tag: 'HMK • Hukuk',
    text: 'Davacı vekili dava dilekçesinde özetle taraflar arasında akdedilen sözleşmeden kaynaklanan alacağın tahsilini ve yargılama giderlerinin karşı tarafa yükletilmesini talep etmiştir. Davalı vekili süresinde sunduğu cevap dilekçesinde zamanaşımı itirazında bulunarak davanın reddini savunmuştur. Ön inceleme duruşmasında uyuşmazlık konuları tespit edilmiş, tarafların sulh olma ihtimalleri sorulmuş ancak sulh sağlanamadığından tahkikat aşamasına geçilmiştir. Dosya kapsamında alınan hesap bilirkişisi raporu denetime elverişli ve gerekçeli bulunmuştur. Toplanan tüm deliller, banka kayıtları ve tanık ifadeleri birlikte değerlendirildiğinde davanın kısmen kabulüne, bakiye talebin reddine karar vermek gerekmiştir. Gerekçeli kararın tebliğinden itibaren iki hafta içinde Bölge Adliye Mahkemesine istinaf başvurusu yapılabileceği hüküm altına alınmıştır.',
  },
  {
    id: 'icra',
    title: 'İcra & Haciz Tutanağı',
    tag: 'İİK • İcra',
    text: 'Alacaklı vekilinin talebi üzerine borçlunun dosya kapsamındaki adresine icra müdür yardımcısı ve zabıt katibi ile birlikte gidildi. Kapı borçlunun hazır bulunması üzerine açıldı, icra memurluğunca geliş amacı ve takip miktarı açıkça bildirildi. Borçlu tarafından ödeme taahhüdünde bulunulmaması üzerine haczi kabil taşınır malların tespitine geçildi. İcra ve İflas Kanunu uyarınca borçlu ve aynı çatı altında yaşayan aile bireyleri için lüzumlu eşyalar haciz dışı bırakıldı. Tespit edilen malların kıymet takdiri yapılarak tutanağa eksiksiz geçirildi ve yediemin olarak güvenli şekilde teslim edildi. Hazır bulunan taraflara tutanağa karşı şikayet hakları ve yedi günlük yasal süreleri hatırlatıldı. Düzenlenen haciz tutanağı okunarak doğruluğu onaylandı ve birlikte imza altına alındı.',
  },
  {
    id: 'anayasa',
    title: 'Anayasa & Hukuk Devleti',
    tag: 'Anayasa',
    text: 'Türkiye Cumhuriyeti toplumun huzuru, milli dayanışma ve adalet anlayışı içinde, insan haklarına saygılı, Atatürk milliyetçiliğine bağlı, demokratik, laik ve sosyal bir hukuk devletidir. Egemenlik kayıtsız şartsız milletindir. Yasama yetkisi Türk Milleti adına Türkiye Büyük Millet Meclisinindir ve bu yetki devredilemez. Yürütme yetkisi ve görevi Cumhurbaşkanı tarafından Anayasaya ve kanunlara uygun olarak kullanılır. Yargı yetkisi Türk Milleti adına bağımsız ve tarafsız mahkemelerce kullanılır. Kanun önünde herkes dil, ırk, renk, cinsiyet, siyasi düşünce ve inanç ayrımı gözetilmeksizin eşittir. Hiçbir kişiye, aileye, zümreye veya sınıfa imtiyaz tanınamaz. Devlet organları ve idare makamları bütün işlemlerinde kanun önünde eşitlik ilkesine uygun olarak hareket etmek zorundadır.',
  },
  {
    id: 'idare',
    title: 'İdare Mahkemesi Savunma',
    tag: 'İYUK • İdare',
    text: 'İdari işlemler yetki, şekil, sebep, konu ve maksat yönlerinden biri ile hukuka aykırı olduklarından dolayı iptalleri için menfaatleri ihlal edilenler tarafından açılan davalara iptal davası denir. İdari eylem ve işlemlerden dolayı kişisel hakları doğrudan muhtel olanlar tarafından açılan davalara ise tam yargı davası adı verilir. İdari yargı yetkisi idari eylem ve işlemlerin hukuka uygunluğunun denetimi ile sınırlıdır; yerindelik denetimi yapılamaz. Dava açma süresi özel kanunlarında ayrı süre gösterilmeyen hallerde Danıştayda ve idare mahkemelerinde altmış, vergi mahkemelerinde otuz gündür. İdarenin her türlü eylem ve işlemlerine karşı yargı yolu açıktır. Yürütmenin durdurulması kararı verilebilmesi için idari işlemin uygulanması halinde telafisi güç veya imkansız zararların doğması ve işlemin açıkça hukuka aykırı olması şartları birlikte aranır.',
  },
];

export const KeyboardTestPanel: React.FC<KeyboardTestPanelProps> = ({
  theme,
  isPro = false,
  onOpenPaywall,
}) => {
  const [passageIdx, setPassageIdx] = useState(0);
  const [customMode, setCustomMode] = useState(false);
  const [customText, setCustomText] = useState(
    'Adalet Bakanlığı zabıt katipliği uygulama sınavında adayların üç dakika içerisinde en az doksan doğru kelime yazması gerekmektedir. Düzenli pratik ile hızınızı ve doğruluğunuzu her gün artırabilirsiniz.'
  );
  const [durationSec, setDurationSec] = useState<60 | 180 | 300>(180);
  const [keyboardType, setKeyboardType] = useState<'F' | 'Q'>('F');
  const [strictPunctuation, setStrictPunctuation] = useState(false);
  const [typed, setTyped] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [history, setHistory] = useState<KeyboardAttempt[]>([]);
  const [showMistakes, setShowMistakes] = useState(false);

  const passageScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const wordYRef = useRef<Record<number, number>>({});
  const lastScrolledYRef = useRef<number>(-1);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HISTORY_KEY);
        if (raw) setHistory(JSON.parse(raw) as KeyboardAttempt[]);
      } catch {}
    })();
  }, []);

  const activeText = customMode ? customText : EXAM_PASSAGES[passageIdx].text;
  const activeTitle = customMode ? 'Özel Çalışma Metni' : EXAM_PASSAGES[passageIdx].title;

  const targetWords = useMemo(
    () => activeText.trim().split(/\s+/).filter(Boolean),
    [activeText]
  );

  // Metin değiştiğinde kelime konum haritasını sıfırla ve başa kaydır
  useEffect(() => {
    wordYRef.current = {};
    lastScrolledYRef.current = -1;
    passageScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [activeText]);

  // Canlı akıllı kelime hizalama ve karşılaştırma (kayma ve sahte kırmızı zinciri yok!)
  const analysis = useMemo(
    () =>
      evaluateTypingAlignment({
        targetWords,
        rawTyped: typed,
        strictPunctuation,
        finished,
        durationSec,
        secondsLeft,
      }),
    [typed, targetWords, strictPunctuation, finished, durationSec, secondsLeft]
  );

  // Kullanıcı yazdıkça metni otomatik olarak aktif satıra kaydır
  useEffect(() => {
    const y = wordYRef.current[analysis.activeIndex];
    if (typeof y !== 'number') return;
    // Üstte 1 önceki satırı, altta 3-4 sonraki satırı rahat görebilmek için aktif satırı üstten ~32px aşağıda tut
    const targetY = Math.max(0, y - 32);
    if (Math.abs(targetY - lastScrolledYRef.current) >= 8) {
      lastScrolledYRef.current = targetY;
      passageScrollRef.current?.scrollTo({ y: targetY, animated: true });
    }
  }, [analysis.activeIndex, activeText]);

  const recordAttempt = (snapshot: typeof analysis) => {
    if (snapshot.total === 0) return;
    const entry: KeyboardAttempt = {
      id: `kb-${Date.now()}`,
      dateLabel: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      passageTitle: activeTitle,
      durationSec,
      keyboardType,
      strictPunctuation,
      correct: snapshot.correct,
      wrong: snapshot.wrong,
      wpm: snapshot.wpm,
      errorRate: snapshot.errorRate,
      passed: snapshot.passed,
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 10);
      AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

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

  // Süre sıfırlanarak bittiğinde otomatik kaydet
  useEffect(() => {
    if (finished && secondsLeft === 0 && analysis.total > 0) {
      recordAttempt(analysis);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, secondsLeft]);

  const resetTest = (nextDur = durationSec, nextPassage = passageIdx, nextCustom = customMode) => {
    setDurationSec(nextDur);
    setPassageIdx(nextPassage);
    setCustomMode(nextCustom);
    setTyped('');
    setSecondsLeft(nextDur);
    setRunning(false);
    setFinished(false);
    setShowMistakes(false);
    lastScrolledYRef.current = -1;
    passageScrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const handleTyping = (val: string) => {
    if (finished) return;
    if (!running && val.length > 0) setRunning(true);
    setTyped(val);
  };

  const handleManualFinish = () => {
    const finalSnapshot = evaluateTypingAlignment({
      targetWords,
      rawTyped: typed,
      strictPunctuation,
      finished: true,
      durationSec,
      secondsLeft,
    });
    setRunning(false);
    setFinished(true);
    recordAttempt(finalSnapshot);
  };

  const bestCorrect = useMemo(
    () => history.reduce((max, h) => Math.max(max, h.correct), 0),
    [history]
  );
  const bestWpm = useMemo(
    () => history.reduce((max, h) => Math.max(max, h.wpm), 0),
    [history]
  );

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <View style={{ gap: 12 }}>
      {/* Üst Baykuş Katiplik Başlık & Kişisel Rekor Kartı */}
      <View
        style={[
          styles.heroBanner,
          { backgroundColor: theme.navy, borderColor: 'rgba(245, 183, 0, 0.45)' },
        ]}
      >
        <View style={styles.headRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFD966', fontSize: 15.5, fontWeight: '900' }}>
              ⌨️ Zabıt Katibi Klavye Testi
            </Text>
            <Text style={{ color: '#CBD5E1', fontSize: 11.5, marginTop: 2 }}>
              3 dakikada 90 doğru kelime barajı ve %40 hata sınırı
            </Text>
          </View>
          <View
            style={[
              styles.timerPill,
              {
                backgroundColor:
                  secondsLeft <= 15 && running ? '#DC2626' : 'rgba(245, 183, 0, 0.18)',
                borderColor: secondsLeft <= 15 && running ? '#FCA5A5' : '#F5B700',
              },
            ]}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: '900',
                color: secondsLeft <= 15 && running ? '#FFFFFF' : '#FFD966',
              }}
            >
              {mm}:{ss}
            </Text>
          </View>
        </View>

        <View style={styles.recordRow}>
          <View style={styles.recordPill}>
            <Text style={styles.recordNum}>{bestCorrect}</Text>
            <Text style={styles.recordLbl}>Rekor Kelime</Text>
          </View>
          <View style={styles.recordPill}>
            <Text style={styles.recordNum}>{bestWpm}</Text>
            <Text style={styles.recordLbl}>En İyi Kelime/Dk</Text>
          </View>
          <View style={styles.recordPill}>
            <Text style={styles.recordNum}>{history.length}</Text>
            <Text style={styles.recordLbl}>Toplam Deneme</Text>
          </View>
        </View>
      </View>

      {/* Ana Test Kartı */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {/* Süre, F/Q ve İmla Ayarları */}
        <View style={styles.controlsRow}>
          {(
            [
              [60, '1 Dk Isınma'],
              [180, '3 Dk Resmi (90+)'],
              [300, '5 Dk Maraton'],
            ] as Array<[60 | 180 | 300, string]>
          ).map(([sec, lbl]) => {
            const active = durationSec === sec;
            return (
              <Pressable
                key={sec}
                onPress={() => resetTest(sec, passageIdx, customMode)}
                style={[
                  styles.chip,
                  { backgroundColor: active ? theme.primary : theme.surfaceAlt },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '800',
                    color: active ? '#FFFFFF' : theme.textMuted,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={() => setKeyboardType((k) => (k === 'F' ? 'Q' : 'F'))}
            style={[styles.chip, { backgroundColor: theme.goldSoft, borderWidth: 1, borderColor: theme.gold }]}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.goldText }}>
              ⌨️ {keyboardType} Klavye
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setStrictPunctuation((v) => !v)}
            style={[
              styles.chip,
              {
                backgroundColor: strictPunctuation ? theme.warningSoft : theme.accentSoft,
                borderWidth: 1,
                borderColor: strictPunctuation ? theme.warning : theme.accent,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '800',
                color: strictPunctuation ? theme.warning : theme.accent,
              }}
            >
              {strictPunctuation ? 'İmlalı (Birebir)' : 'İmlasız (Standart)'}
            </Text>
          </Pressable>
        </View>

        {/* 6 Resmi Metin + Özel Metin Seçici (İlk 2 ücretsiz, diğer 4 + Özel Metin Pro) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {EXAM_PASSAGES.map((p, idx) => {
            const active = !customMode && passageIdx === idx;
            const locked = idx >= 2 && !isPro;
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  if (locked && onOpenPaywall) {
                    onOpenPaywall(`Adliye Katiplik Pro: ${p.title}`);
                    return;
                  }
                  resetTest(durationSec, idx, false);
                }}
                style={[
                  styles.chip,
                  {
                    borderWidth: 1,
                    borderColor: active ? theme.primary : locked ? theme.gold : theme.border,
                    backgroundColor: active ? theme.primarySoft : theme.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: active ? '800' : '600',
                    color: active ? theme.primary : theme.textMuted,
                  }}
                >
                  {locked ? '👑 ' : ''}{p.title}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => {
              if (!isPro && onOpenPaywall) {
                onOpenPaywall('Kendi Metnini Yapıştır (Katiplik Pro)');
                return;
              }
              resetTest(durationSec, passageIdx, true);
            }}
            style={[
              styles.chip,
              {
                borderWidth: 1,
                borderColor: customMode ? theme.gold : theme.border,
                backgroundColor: customMode ? theme.goldSoft : theme.surface,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '800',
                color: customMode ? theme.goldText : theme.textMuted,
              }}
            >
              {!isPro ? '👑 ' : ''}✍️ Kendi Metnim
            </Text>
          </Pressable>
        </ScrollView>

        {customMode && !running && (
          <TextInput
            value={customText}
            onChangeText={setCustomText}
            placeholder="Çalışmak istediğin resmi tutanak veya sınav metnini buraya yapıştır..."
            placeholderTextColor={theme.textMuted}
            multiline
            style={[
              styles.customInput,
              { backgroundColor: theme.bg, borderColor: theme.gold, color: theme.text },
            ]}
          />
        )}

        {/* 90 Kelime Barajı Canlı İlerleme Çubuğu */}
        <View style={{ gap: 4 }}>
          <View style={styles.progressHead}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.textMuted }}>
              Hedef Baraj: {analysis.correct} / {analysis.requiredWords} doğru kelime
            </Text>
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '900',
                color: analysis.correct >= analysis.requiredWords ? theme.success : theme.primary,
              }}
            >
              {analysis.correct >= analysis.requiredWords
                ? '🎉 BARAJ GEÇİLDİ!'
                : `%${analysis.barPercent}`}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${analysis.barPercent}%`,
                  backgroundColor:
                    analysis.errorRate > 40
                      ? theme.danger
                      : analysis.correct >= analysis.requiredWords
                        ? theme.success
                        : '#F5B700',
                },
              ]}
            />
          </View>
        </View>

        {/* Canlı Kelime-Kelime Renklendirmeli & Otomatik Kayan Metin Kutusu */}
        <ScrollView
          ref={passageScrollRef}
          nestedScrollEnabled
          style={[styles.passageBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          <View style={styles.wordsWrap}>
            {targetWords.map((w, i) => {
              const st = analysis.statuses[i];
              const isActive = st === 'active';
              const activeBg =
                analysis.activeHint === 'typing_wrong'
                  ? '#FEE2E2'
                  : analysis.activeHint === 'ready'
                    ? '#D1FAE5'
                    : '#F5B700';
              const activeBorder =
                analysis.activeHint === 'typing_wrong'
                  ? '#DC2626'
                  : analysis.activeHint === 'ready'
                    ? '#059669'
                    : '#D99B00';
              const activeTextColor =
                analysis.activeHint === 'typing_wrong'
                  ? '#B91C1C'
                  : analysis.activeHint === 'ready'
                    ? '#065F46'
                    : '#0B2545';

              return (
                <View
                  key={`${passageIdx}-${customMode ? 'c' : 'p'}-${i}`}
                  onLayout={(e) => {
                    const nextY = e.nativeEvent.layout.y;
                    wordYRef.current[i] = nextY;
                    if (i === analysis.activeIndex && nextY > 32) {
                      const targetY = Math.max(0, nextY - 32);
                      if (Math.abs(targetY - lastScrolledYRef.current) >= 8) {
                        lastScrolledYRef.current = targetY;
                        passageScrollRef.current?.scrollTo({ y: targetY, animated: true });
                      }
                    }
                  }}
                  style={[
                    styles.wordChip,
                    isActive && {
                      backgroundColor: activeBg,
                      borderColor: activeBorder,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.passageWord,
                      st === 'correct'
                        ? { color: theme.success, fontWeight: '700' }
                        : st === 'wrong'
                          ? {
                              color: theme.danger,
                              fontWeight: '800',
                              textDecorationLine: 'underline',
                            }
                          : isActive
                            ? { color: activeTextColor, fontWeight: '900' }
                            : { color: theme.textMuted },
                    ]}
                  >
                    {w}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>

        {/* Yazma Alanı */}
        <TextInput
          value={typed}
          onChangeText={handleTyping}
          placeholder="Yazmaya başladığın an sayaç otomatik başlar; her kelime sonunda boşluk (Space) bırak..."
          placeholderTextColor={theme.textMuted}
          multiline
          editable={!finished}
          autoCorrect={false}
          autoCapitalize="none"
          style={[
            styles.inputArea,
            {
              backgroundColor: theme.bg,
              borderColor: running ? '#F5B700' : theme.border,
              color: theme.text,
            },
          ]}
        />

        {/* Canlı 4 Metrik */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: theme.successSoft }]}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: theme.success }}>{analysis.correct}</Text>
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.success }}>Doğru</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.dangerSoft }]}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: theme.danger }}>{analysis.wrong}</Text>
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.danger }}>
              Hata (%{analysis.errorRate})
            </Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.primarySoft }]}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: theme.primary }}>{analysis.wpm}</Text>
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.primary }}>Kelime/Dk</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: theme.goldSoft }]}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: theme.goldText }}>%{analysis.accuracy}</Text>
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.goldText }}>Doğruluk</Text>
          </View>
        </View>

        {analysis.errorRate > 30 && analysis.total >= 5 && (
          <View
            style={{
              backgroundColor: analysis.errorRate > 40 ? theme.dangerSoft : theme.warningSoft,
              borderRadius: 10,
              padding: 9,
            }}
          >
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '800',
                color: analysis.errorRate > 40 ? theme.danger : theme.warning,
              }}
            >
              {analysis.errorRate > 40
                ? '🚨 Dikkat: Hata oranın %40 yönetmelik sınırını aştı! Biraz yavaşlayıp hatasız yazmaya odaklan.'
                : '⚠️ Hata oranın %30 üstüne çıktı (%40 üstü sınavda elenme sebebidir).'}
            </Text>
          </View>
        )}

        {/* Aksiyon Butonları */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => (finished ? resetTest(durationSec, passageIdx, customMode) : handleManualFinish())}
            style={[
              styles.btn,
              { backgroundColor: finished ? theme.navy : theme.primary, flex: 1 },
            ]}
          >
            <Ionicons
              name={finished ? 'refresh' : 'checkmark-done'}
              size={16}
              color={finished ? '#FFD966' : theme.primaryText}
            />
            <Text
              style={{
                color: finished ? '#FFD966' : theme.primaryText,
                fontSize: 13,
                fontWeight: '800',
              }}
            >
              {finished ? 'Yeni Deneme Başlat' : 'Bitir & Karne Çıkar'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => resetTest(durationSec, passageIdx, customMode)}
            style={[styles.btn, { backgroundColor: theme.surfaceAlt, paddingHorizontal: 14 }]}
          >
            <Ionicons name="refresh" size={16} color={theme.text} />
          </Pressable>
        </View>

        {/* Sınav Sonucu & Hata Analizi */}
        {finished && (
          <View
            style={[
              styles.verdictBox,
              {
                backgroundColor: analysis.passed ? theme.successSoft : theme.warningSoft,
                borderColor: analysis.passed ? theme.success : theme.warning,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 13.5,
                fontWeight: '900',
                color: analysis.passed ? theme.success : theme.warning,
              }}
            >
              {analysis.passed
                ? `✅ TEBRİKLER! ${analysis.requiredWords} Kelime Barajını Geçtin (${keyboardType} Klavye)`
                : `⚠️ Baraj Altı (${analysis.correct}/${analysis.requiredWords} Doğru Kelime)`}
            </Text>
            <Text style={{ fontSize: 12, color: theme.text, marginTop: 3, lineHeight: 17 }}>
              Net Hız: {analysis.wpm} kelime/dk • Doğruluk: %{analysis.accuracy} • Hata Oranı: %{analysis.errorRate}.
              {analysis.errorRate > 40
                ? ' Adalet Bakanlığı kuralına göre hata oranını %40 altına çekmelisin.'
                : ' Günde 15 dakika düzenli tekrar ile 110+ kelime bandına rahatlıkla çıkabilirsin.'}
            </Text>

            {analysis.mistakes.length > 0 && (
              <Pressable
                onPress={() => setShowMistakes((v) => !v)}
                style={{ marginTop: 8 }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                  {showMistakes
                    ? '▲ Hatalı Kelimeleri Gizle'
                    : `🔍 Hatalı Yazılan ${analysis.mistakes.length} Kelimeyi İncele`}
                </Text>
              </Pressable>
            )}

            {showMistakes && analysis.mistakes.length > 0 && (
              <View style={{ marginTop: 6, gap: 4 }}>
                {analysis.mistakes.slice(0, 12).map((m, mIdx) => (
                  <Text key={`${m.idx}-${mIdx}`} style={{ fontSize: 11.5, color: theme.text }}>
                    #{m.idx}. Doğrusu:{' '}
                    <Text style={{ fontWeight: '800', color: theme.success }}>{m.expected}</Text> →
                    Yazılan:{' '}
                    <Text style={{ fontWeight: '800', color: theme.danger }}>{m.got}</Text>
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      {/* Son Denemeler & Gelişim Geçmişi */}
      {history.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.headRow}>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.text }}>
              📈 Son Klavye Denemelerin
            </Text>
            <Pressable
              onPress={() => {
                setHistory([]);
                AsyncStorage.removeItem(HISTORY_KEY).catch(() => {});
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>Temizle</Text>
            </Pressable>
          </View>
          {history.slice(0, 5).map((h) => (
            <View
              key={h.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 7,
                borderTopWidth: 1,
                borderTopColor: theme.border,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }} numberOfLines={1}>
                  {h.passed ? '✅' : '⏳'} {h.passageTitle} ({h.keyboardType})
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  {h.dateLabel} • {Math.round(h.durationSec / 60)} dk • Hata %{h.errorRate}
                </Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '900', color: theme.primary }}>
                {h.correct} kl. ({h.wpm} kl/dk)
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  heroBanner: {
    borderRadius: 16,
    borderWidth: 1.2,
    padding: 14,
    gap: 10,
  },
  recordRow: {
    flexDirection: 'row',
    gap: 8,
  },
  recordPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  recordNum: {
    color: '#FFD966',
    fontSize: 16,
    fontWeight: '900',
  },
  recordLbl: {
    color: '#CBD5E1',
    fontSize: 10.5,
    fontWeight: '600',
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  timerPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 11,
    borderWidth: 1.2,
  },
  controlsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  customInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 70,
    fontSize: 12.5,
    textAlignVertical: 'top',
  },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTrack: { height: 8, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  passageBox: { borderRadius: 12, borderWidth: 1, padding: 11, height: 164, overflow: 'hidden' },
  wordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: 4,
    columnGap: 5,
  },
  wordChip: {
    paddingHorizontal: 3,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  passageWord: { fontSize: 13.5, lineHeight: 20 },
  inputArea: {
    borderWidth: 1.4,
    borderRadius: 12,
    padding: 11,
    minHeight: 92,
    fontSize: 13.5,
    textAlignVertical: 'top',
  },
  statsRow: { flexDirection: 'row', gap: 6 },
  statBox: { flex: 1, borderRadius: 11, paddingVertical: 8, alignItems: 'center' },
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
