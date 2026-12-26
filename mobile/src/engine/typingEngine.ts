export type WordStatus = 'pending' | 'active' | 'correct' | 'wrong';

export type ActiveWordHint = 'neutral' | 'typing_ok' | 'ready' | 'typing_wrong';

export interface TypingMistake {
  idx: number;
  expected: string;
  got: string;
  kind: 'typo' | 'missed' | 'extra';
}

export interface TypingAnalysis {
  correct: number;
  wrong: number;
  total: number;
  errorRate: number;
  accuracy: number;
  wpm: number;
  requiredWords: number;
  barPercent: number;
  passed: boolean;
  statuses: WordStatus[];
  mistakes: TypingMistake[];
  activeIndex: number;
  activeHint: ActiveWordHint;
}

const PUNCT_CLASS = `[.,;:!?"'()\\[\\]{}«»…–—\\-]`;
const GLUED_PUNCT_RE = new RegExp(
  `([\\p{L}\\p{N}])${PUNCT_CLASS}+(?=[\\p{L}\\p{N}])`,
  'gu'
);
const STRIP_PUNCT_RE = new RegExp(`${PUNCT_CLASS}+`, 'g');

export function normalizeTurkishWord(word: string, strictPunctuation: boolean): string {
  const nfc = word
    .normalize('NFC')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .trim();
  if (strictPunctuation) return nfc;
  return nfc.toLocaleLowerCase('tr-TR').replace(STRIP_PUNCT_RE, '');
}

/**
 * İki kelime arasında normalize edilmiş benzerlik (0..1).
 * Küçük harf/yazım hatalarında (örn. "müddafii" vs "müdafii", "taraflra" vs "taraflara")
 * kelimenin kaymadan birebir kendi hedefine hizalanmasını sağlar.
 */
function wordSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  if (Math.abs(a.length - b.length) > Math.ceil(maxLen * 0.6)) return 0;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return 1 - prev[b.length] / maxLen;
}

/**
 * Kullanıcının yazdığı metni akıllı biçimde tamamlanmış kelimeler (committed)
 * ve o an yazılmakta olan aktif kelimeye (activeInput) ayırır.
 * İmlasız modda "olundu.sanık" gibi bitişik noktalama ayrılır, "soruldu . Cumhuriyet"
 * gibi tek başına kalan noktalama işaretleri kelime kaydırmaz.
 */
export function splitTypedText(
  rawTyped: string,
  strictPunctuation: boolean,
  includeLastWord: boolean
): { committed: string[]; activeInput: string } {
  const normalizedRaw = rawTyped
    .normalize('NFC')
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"');

  if (!normalizedRaw.trim()) {
    return { committed: [], activeInput: '' };
  }

  const endsWithSpace = /\s$/.test(normalizedRaw);
  const prepared = strictPunctuation
    ? normalizedRaw
    : normalizedRaw.replace(GLUED_PUNCT_RE, '$1 ');

  const rawTokens = prepared.trim().split(/\s+/).filter(Boolean);

  if (includeLastWord || endsWithSpace) {
    const cleaned = strictPunctuation
      ? rawTokens
      : rawTokens.filter((t) => normalizeTurkishWord(t, false).length > 0);
    return { committed: cleaned, activeInput: '' };
  }

  const lastRaw = rawTokens[rawTokens.length - 1] || '';
  const priorRaw = rawTokens.slice(0, -1);
  const committed = strictPunctuation
    ? priorRaw
    : priorRaw.filter((t) => normalizeTurkishWord(t, false).length > 0);

  if (!strictPunctuation && normalizeTurkishWord(lastRaw, false).length === 0) {
    // Kullanıcı boşluktan sonra sadece nokta/virgül koyduysa aktif kelime henüz başlamamış sayılır
    return { committed, activeInput: '' };
  }

  return { committed, activeInput: lastRaw };
}

/**
 * Adalet Bakanlığı Zabıt Katipliği akıllı hizalama motoru:
 * - Tek bir boşluk unutma, kelime atlama veya fazla kelime yazma durumunda
 *   sonraki tüm kelimelerin kırmızıya dönmesini ve vurgulayıcının geriden gelmesini engeller.
 * - Aktif kelime vurgusunu her zaman tam sıradaki kelimeye kilitler.
 */
export function evaluateTypingAlignment(params: {
  targetWords: string[];
  rawTyped: string;
  strictPunctuation: boolean;
  finished: boolean;
  durationSec: number;
  secondsLeft: number;
}): TypingAnalysis {
  const { targetWords, rawTyped, strictPunctuation, finished, durationSec, secondsLeft } = params;
  const N = targetWords.length;
  const { committed, activeInput } = splitTypedText(rawTyped, strictPunctuation, finished);
  const M = committed.length;

  const statuses: WordStatus[] = new Array<WordStatus>(N).fill('pending');
  const mistakes: TypingMistake[] = [];
  let correct = 0;
  let wrong = 0;
  let activeIndex = 0;

  if (M > 0 && N > 0) {
    const normTargets = targetWords.map((w) => normalizeTurkishWord(w, strictPunctuation));
    const normTyped = committed.map((w) => normalizeTurkishWord(w, strictPunctuation));

    // Hedef önek üst sınırı: atlanan kelimeleri yakalamaya yetecek güvenli pencere
    const maxI = Math.min(N, M + 12);
    const cols = M + 1;
    const NEG_INF = -1_000_000;

    // 0: diag (eşleş/hata), 1: up (hedef kelime atlandı), 2: left (fazla kelime yazıldı)
    const dp = new Int32Array((maxI + 1) * cols);
    const bt = new Uint8Array((maxI + 1) * cols);
    dp.fill(NEG_INF);

    dp[0] = 0;
    for (let i = 1; i <= maxI; i++) {
      dp[i * cols] = i * -3;
      bt[i * cols] = 1;
    }
    for (let j = 1; j <= M; j++) {
      dp[j] = j * -3;
      bt[j] = 2;
    }

    const BAND = 14;
    for (let i = 1; i <= maxI; i++) {
      const tNorm = normTargets[i - 1];
      const jMin = Math.max(1, i - BAND);
      const jMax = Math.min(M, i + BAND);
      for (let j = jMin; j <= jMax; j++) {
        const yNorm = normTyped[j - 1];
        let subScore: number;
        if (tNorm === yNorm) {
          subScore = 5;
        } else {
          const sim = wordSimilarity(tNorm, yNorm);
          subScore = sim >= 0.45 ? 2 : -1;
        }

        const diagVal = dp[(i - 1) * cols + (j - 1)] + subScore;
        const upVal = dp[(i - 1) * cols + j] - 3;
        const leftVal = dp[i * cols + (j - 1)] - 3;

        let best = diagVal;
        let dir = 0;
        if (upVal > best) {
          best = upVal;
          dir = 1;
        }
        if (leftVal > best) {
          best = leftVal;
          dir = 2;
        }

        dp[i * cols + j] = best;
        bt[i * cols + j] = dir;
      }
    }

    // Tüm yazılan kelimeleri (j = M) kapsayan en iyi hedef önek bitişini (bestI) bul
    let bestI = Math.min(M, maxI);
    let bestScore = NEG_INF;
    const iStart = Math.max(0, M - BAND);
    for (let i = iStart; i <= maxI; i++) {
      const sc = dp[i * cols + M];
      if (sc > bestScore) {
        bestScore = sc;
        bestI = i;
      }
    }

    // Geri izleme (backtrack)
    const ops: Array<{ dir: number; ti: number; yi: number }> = [];
    let ci = bestI;
    let cj = M;
    while (ci > 0 || cj > 0) {
      const dir = bt[ci * cols + cj];
      if (dir === 0 && ci > 0 && cj > 0) {
        ops.push({ dir: 0, ti: ci - 1, yi: cj - 1 });
        ci -= 1;
        cj -= 1;
      } else if (dir === 1 && ci > 0) {
        ops.push({ dir: 1, ti: ci - 1, yi: -1 });
        ci -= 1;
      } else if (cj > 0) {
        ops.push({ dir: 2, ti: -1, yi: cj - 1 });
        cj -= 1;
      } else {
        break;
      }
    }
    ops.reverse();

    for (const op of ops) {
      if (op.dir === 0) {
        if (normTargets[op.ti] === normTyped[op.yi]) {
          correct += 1;
          statuses[op.ti] = 'correct';
        } else {
          wrong += 1;
          statuses[op.ti] = 'wrong';
          mistakes.push({
            idx: op.ti + 1,
            expected: targetWords[op.ti],
            got: committed[op.yi],
            kind: 'typo',
          });
        }
      } else if (op.dir === 1) {
        wrong += 1;
        statuses[op.ti] = 'wrong';
        mistakes.push({
          idx: op.ti + 1,
          expected: targetWords[op.ti],
          got: '(atlandı)',
          kind: 'missed',
        });
      } else {
        wrong += 1;
        mistakes.push({
          idx: Math.min(bestI + 1, N),
          expected: '(fazla kelime)',
          got: committed[op.yi],
          kind: 'extra',
        });
      }
    }

    activeIndex = bestI;
  }

  let activeHint: ActiveWordHint = 'neutral';
  if (!finished && activeIndex < N) {
    statuses[activeIndex] = 'active';
    if (activeInput.length > 0) {
      const expNorm = normalizeTurkishWord(targetWords[activeIndex], strictPunctuation);
      const curNorm = normalizeTurkishWord(activeInput, strictPunctuation);
      if (curNorm.length === 0) {
        activeHint = 'neutral';
      } else if (expNorm === curNorm) {
        activeHint = 'ready';
      } else if (expNorm.startsWith(curNorm)) {
        activeHint = 'typing_ok';
      } else {
        activeHint = 'typing_wrong';
      }
    }
  }

  const total = correct + wrong;
  const errorRate = total > 0 ? Math.round((wrong / total) * 100) : 0;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;
  const elapsedSec = Math.max(1, durationSec - secondsLeft);
  const wpm = Math.round((correct / elapsedSec) * 60);
  const requiredWords = durationSec === 180 ? 90 : durationSec === 300 ? 150 : 30;
  const barPercent = Math.min(100, Math.round((correct / requiredWords) * 100));
  const passed = correct >= requiredWords && errorRate <= 40;

  return {
    correct,
    wrong,
    total,
    errorRate,
    accuracy,
    wpm,
    requiredWords,
    barPercent,
    passed,
    statuses,
    mistakes,
    activeIndex: Math.min(activeIndex, Math.max(0, N - 1)),
    activeHint,
  };
}
