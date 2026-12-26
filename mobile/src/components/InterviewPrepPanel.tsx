import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { ThemePalette } from '../theme';
import { API_BASE_URL } from '../config';
import {
  BULK_EXAM_QUESTIONS,
  BULK_EXAMS,
  BulkExamDefinition,
  INTERVIEW_CATEGORIES,
  INTERVIEW_FLASHCARDS,
  InterviewCategory,
  QUIZ_QUESTIONS,
  QuizQuestion,
  shuffleArray,
  TRUE_FALSE_QUESTIONS,
  TrueFalseQuestion,
} from '../data/interviewBank';

interface InterviewPrepPanelProps {
  theme: ThemePalette;
  isPro: boolean;
  onOpenPaywall: (featureLabel?: string) => void;
  onLaunchAiInterviewSim?: () => void;
}

type PrepMode = 'tf' | 'quiz' | 'exams' | 'mistakes' | 'flashcards';

interface WrongNoteRecord {
  id: string;
  kind: 'tf' | 'quiz';
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  sourceRef: string;
  createdAt: string;
}

interface PrepStats {
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  wrongTfIds: string[];
  wrongQuizIds: string[];
  wrongExamIds: string[];
  solvedTfIds: string[];
  solvedQuizIds: string[];
  seenExamIds: string[];
  wrongNotes: WrongNoteRecord[];
  masteredCardIds: string[];
  aiGenCount: number;
  savedAiTf?: TrueFalseQuestion[];
  savedAiQuiz?: QuizQuestion[];
}

interface UnifiedExamItem {
  id: string;
  kind: 'tf' | 'quiz' | 'exam';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceRef: string;
}

const STATS_KEY = '@kadrobaykusu/interview_prep_stats_v2';

const INITIAL_STATS: PrepStats = {
  totalAnswered: 0,
  totalCorrect: 0,
  bestStreak: 0,
  wrongTfIds: [],
  wrongQuizIds: [],
  wrongExamIds: [],
  solvedTfIds: [],
  solvedQuizIds: [],
  seenExamIds: [],
  wrongNotes: [],
  masteredCardIds: [],
  aiGenCount: 0,
};

export const InterviewPrepPanel: React.FC<InterviewPrepPanelProps> = ({
  theme,
  isPro,
  onOpenPaywall,
  onLaunchAiInterviewSim,
}) => {
  const [mode, setMode] = useState<PrepMode>('tf');
  const [category, setCategory] = useState<InterviewCategory>('all');
  const [shuffleSeed, setShuffleSeed] = useState(1);

  // Canlı Baykuş AI ile üretilip havuza eklenen yeni sorular
  const [aiTfBank, setAiTfBank] = useState<TrueFalseQuestion[]>([]);
  const [aiQuizBank, setAiQuizBank] = useState<QuizQuestion[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);
  const [statsLoaded, setStatsLoaded] = useState(false);

  const [stats, setStats] = useState<PrepStats>(INITIAL_STATS);
  const [streak, setStreak] = useState(0);

  // D/Y Sprint state (yalnızca çözülmemiş soruları sırayla sunar; doğru bilinenler bir daha çıkmaz!)
  const [tfQueue, setTfQueue] = useState<TrueFalseQuestion[]>(() => shuffleArray(TRUE_FALSE_QUESTIONS));
  const [tfIndex, setTfIndex] = useState(0);
  const [tfSelected, setTfSelected] = useState<boolean | null>(null);
  const [tfSessionScore, setTfSessionScore] = useState({ correct: 0, total: 0 });
  const [tfRoundDone, setTfRoundDone] = useState(false);

  // 4 Şıklı Quiz state (yalnızca çözülmemiş soruları sırayla sunar; doğru bilinenler bir daha çıkmaz!)
  const [quizQueue, setQuizQueue] = useState<QuizQuestion[]>(() => shuffleArray(QUIZ_QUESTIONS));
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizSessionScore, setQuizSessionScore] = useState({ correct: 0, total: 0 });
  const [quizRoundDone, setQuizRoundDone] = useState(false);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Toplu Deneme Sınavı state
  const [activeExam, setActiveExam] = useState<BulkExamDefinition | null>(null);
  const [examItems, setExamItems] = useState<UnifiedExamItem[]>([]);
  const [examCursor, setExamCursor] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examSecondsLeft, setExamSecondsLeft] = useState(0);
  const [examFinished, setExamFinished] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STATS_KEY);
        if (raw) {
          const merged: PrepStats = { ...INITIAL_STATS, ...(JSON.parse(raw) as Partial<PrepStats>) };
          setStats(merged);
          const loadedAiTf = Array.isArray(merged.savedAiTf) ? merged.savedAiTf : [];
          const loadedAiQuiz = Array.isArray(merged.savedAiQuiz) ? merged.savedAiQuiz : [];
          if (loadedAiTf.length > 0) setAiTfBank(loadedAiTf);
          if (loadedAiQuiz.length > 0) setAiQuizBank(loadedAiQuiz);

          const solvedTfSet = new Set(merged.solvedTfIds || []);
          const solvedQuizSet = new Set(merged.solvedQuizIds || []);
          const nextTf = shuffleArray(
            [...loadedAiTf, ...TRUE_FALSE_QUESTIONS].filter((q) => !solvedTfSet.has(q.id))
          );
          const nextQuiz = shuffleArray(
            [...loadedAiQuiz, ...QUIZ_QUESTIONS].filter((q) => !solvedQuizSet.has(q.id))
          );
          setTfQueue(nextTf);
          setTfRoundDone(nextTf.length === 0);
          setQuizQueue(nextQuiz);
          setQuizRoundDone(nextQuiz.length === 0);
        }
      } catch {}
      setStatsLoaded(true);
    })();
  }, []);

  const persistStats = (next: PrepStats) => {
    setStats(next);
    AsyncStorage.setItem(STATS_KEY, JSON.stringify(next)).catch(() => {});
  };

  // Toplu sınav geri sayım sayacı
  useEffect(() => {
    if (!activeExam || examFinished) return;
    const id = setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setExamFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeExam, examFinished]);

  const allTfQuestions = useMemo(() => [...aiTfBank, ...TRUE_FALSE_QUESTIONS], [aiTfBank]);
  const allQuizQuestions = useMemo(() => [...aiQuizBank, ...QUIZ_QUESTIONS], [aiQuizBank]);

  const rebuildPracticeQueues = (
    targetCategory: InterviewCategory,
    solvedTfList: string[],
    solvedQuizList: string[],
    tfBank: TrueFalseQuestion[],
    quizBank: QuizQuestion[]
  ) => {
    const solvedTfSet = new Set(solvedTfList);
    const solvedQuizSet = new Set(solvedQuizList);
    const nextTf = shuffleArray(
      tfBank.filter(
        (q) =>
          (targetCategory === 'all' || q.category === targetCategory) && !solvedTfSet.has(q.id)
      )
    );
    const nextQuiz = shuffleArray(
      quizBank.filter(
        (q) =>
          (targetCategory === 'all' || q.category === targetCategory) && !solvedQuizSet.has(q.id)
      )
    );
    setTfQueue(nextTf);
    setTfIndex(0);
    setTfSelected(null);
    setTfSessionScore({ correct: 0, total: 0 });
    setTfRoundDone(nextTf.length === 0);

    setQuizQueue(nextQuiz);
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizSessionScore({ correct: 0, total: 0 });
    setQuizRoundDone(nextQuiz.length === 0);
  };

  const flashcardPool = useMemo(() => {
    const filtered =
      category === 'all'
        ? INTERVIEW_FLASHCARDS
        : INTERVIEW_FLASHCARDS.filter((c) => c.category === category);
    return shuffleArray(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, shuffleSeed]);

  // Kategori değiştiğinde veya kullanıcı "Karıştır"a bastığında SADECE çözülmemiş soruları yeniden sırala
  useEffect(() => {
    if (!statsLoaded) return;
    rebuildPracticeQueues(
      category,
      stats.solvedTfIds || [],
      stats.solvedQuizIds || [],
      allTfQuestions,
      allQuizQuestions
    );
    setCardIndex(0);
    setCardFlipped(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, shuffleSeed]);

  const currentTf = !tfRoundDone ? tfQueue[tfIndex] : undefined;
  const currentQuiz = !quizRoundDone ? quizQueue[quizIndex] : undefined;
  const currentCard = flashcardPool[cardIndex];

  const categoryTfTotal = useMemo(
    () =>
      category === 'all'
        ? allTfQuestions.length
        : allTfQuestions.filter((q) => q.category === category).length,
    [category, allTfQuestions]
  );
  const categoryTfSolvedCount = useMemo(() => {
    const solvedSet = new Set(stats.solvedTfIds || []);
    return allTfQuestions.filter(
      (q) => (category === 'all' || q.category === category) && solvedSet.has(q.id)
    ).length;
  }, [category, allTfQuestions, stats.solvedTfIds]);

  const categoryQuizTotal = useMemo(
    () =>
      category === 'all'
        ? allQuizQuestions.length
        : allQuizQuestions.filter((q) => q.category === category).length,
    [category, allQuizQuestions]
  );
  const categoryQuizSolvedCount = useMemo(() => {
    const solvedSet = new Set(stats.solvedQuizIds || []);
    return allQuizQuestions.filter(
      (q) => (category === 'all' || q.category === category) && solvedSet.has(q.id)
    ).length;
  }, [category, allQuizQuestions, stats.solvedQuizIds]);

  const handleStartWrongOnlyRound = (targetMode: 'tf' | 'quiz') => {
    if (targetMode === 'tf') {
      const wrongSet = new Set(stats.wrongTfIds || []);
      const wrongItems = shuffleArray(allTfQuestions.filter((q) => wrongSet.has(q.id)));
      if (wrongItems.length === 0) return;
      setTfQueue(wrongItems);
      setTfIndex(0);
      setTfSelected(null);
      setTfSessionScore({ correct: 0, total: 0 });
      setTfRoundDone(false);
      setAiStatusMsg(`🔴 Yalnızca yanlış yaptığın ${wrongItems.length} D/Y sorusu yüklendi!`);
    } else {
      const wrongSet = new Set(stats.wrongQuizIds || []);
      const wrongItems = shuffleArray(allQuizQuestions.filter((q) => wrongSet.has(q.id)));
      if (wrongItems.length === 0) return;
      setQuizQueue(wrongItems);
      setQuizIndex(0);
      setQuizSelected(null);
      setQuizSessionScore({ correct: 0, total: 0 });
      setQuizRoundDone(false);
      setAiStatusMsg(`🔴 Yalnızca yanlış yaptığın ${wrongItems.length} test sorusu yüklendi!`);
    }
  };

  const handleResetCategoryProgress = (targetMode: 'tf' | 'quiz') => {
    if (targetMode === 'tf') {
      const catIds = new Set(
        allTfQuestions
          .filter((q) => category === 'all' || q.category === category)
          .map((q) => q.id)
      );
      const nextSolved = (stats.solvedTfIds || []).filter((id) => !catIds.has(id));
      persistStats({ ...stats, solvedTfIds: nextSolved });
      const fresh = shuffleArray(
        allTfQuestions.filter((q) => category === 'all' || q.category === category)
      );
      setTfQueue(fresh);
      setTfIndex(0);
      setTfSelected(null);
      setTfSessionScore({ correct: 0, total: 0 });
      setTfRoundDone(fresh.length === 0);
      setAiStatusMsg('🔁 D/Y soru havuzu sıfırlandı, yeni tur başladı!');
    } else {
      const catIds = new Set(
        allQuizQuestions
          .filter((q) => category === 'all' || q.category === category)
          .map((q) => q.id)
      );
      const nextSolved = (stats.solvedQuizIds || []).filter((id) => !catIds.has(id));
      persistStats({ ...stats, solvedQuizIds: nextSolved });
      const fresh = shuffleArray(
        allQuizQuestions.filter((q) => category === 'all' || q.category === category)
      );
      setQuizQueue(fresh);
      setQuizIndex(0);
      setQuizSelected(null);
      setQuizSessionScore({ correct: 0, total: 0 });
      setQuizRoundDone(fresh.length === 0);
      setAiStatusMsg('🔁 4 Şıklı Test havuzu sıfırlandı, yeni tur başladı!');
    }
  };

  // Baykuş AI Canlı Yeni Soru Üretici (Eski doğru bilinen soruları ASLA geri karıştırmaz, sadece yeni 5 soruyu öne ekler!)
  const handleGenerateFreshAiQuestions = async (targetMode: 'tf' | 'quiz') => {
    if (!isPro && stats.aiGenCount >= 1) {
      onOpenPaywall('Baykuş AI Sınırsız Yeni Soru Üretici');
      return;
    }
    setAiLoading(true);
    setAiStatusMsg(null);
    try {
      const existingPrompts =
        targetMode === 'tf'
          ? allTfQuestions.map((q) => q.statement)
          : allQuizQuestions.map((q) => q.question);
      const existingNorm = new Set(
        existingPrompts.map((p) => p.trim().toLocaleLowerCase('tr-TR'))
      );

      const res = await fetch(`${API_BASE_URL}/api/ai/interview-questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          mode: targetMode,
          count: 5,
          excludePrompts: existingPrompts.slice(0, 20),
        }),
      });
      const data = (await res.json()) as {
        provider?: string;
        items?: Array<TrueFalseQuestion | QuizQuestion>;
      };
      if (res.ok && data.items && data.items.length > 0) {
        if (targetMode === 'tf') {
          const freshItems = (data.items as TrueFalseQuestion[]).filter(
            (q) => !existingNorm.has(q.statement.trim().toLocaleLowerCase('tr-TR'))
          );
          if (freshItems.length > 0) {
            const nextBank = [...freshItems, ...aiTfBank].slice(0, 45);
            setAiTfBank(nextBank);
            const solvedSet = new Set(stats.solvedTfIds || []);
            const remainingCurrent = tfQueue
              .slice(tfRoundDone ? tfQueue.length : tfIndex)
              .filter((q) => !solvedSet.has(q.id));
            setTfQueue([...freshItems, ...remainingCurrent]);
            setTfIndex(0);
            setTfSelected(null);
            setTfRoundDone(false);
            persistStats({
              ...stats,
              aiGenCount: stats.aiGenCount + 1,
              savedAiTf: nextBank,
            });
            setAiStatusMsg(
              `🦉 Baykuş AI ${freshItems.length} adet yepyeni soru üretti ve en başa koydu (doğru bildiklerin tekrar gelmeyecek)!`
            );
          } else {
            setAiStatusMsg('🦉 Yeni sorular mevcut havuzla benzeşti; tekrar dene!');
          }
        } else {
          const freshItems = (data.items as QuizQuestion[]).filter(
            (q) => !existingNorm.has(q.question.trim().toLocaleLowerCase('tr-TR'))
          );
          if (freshItems.length > 0) {
            const nextBank = [...freshItems, ...aiQuizBank].slice(0, 45);
            setAiQuizBank(nextBank);
            const solvedSet = new Set(stats.solvedQuizIds || []);
            const remainingCurrent = quizQueue
              .slice(quizRoundDone ? quizQueue.length : quizIndex)
              .filter((q) => !solvedSet.has(q.id));
            setQuizQueue([...freshItems, ...remainingCurrent]);
            setQuizIndex(0);
            setQuizSelected(null);
            setQuizRoundDone(false);
            persistStats({
              ...stats,
              aiGenCount: stats.aiGenCount + 1,
              savedAiQuiz: nextBank,
            });
            setAiStatusMsg(
              `🦉 Baykuş AI ${freshItems.length} adet yepyeni soru üretti ve en başa koydu (doğru bildiklerin tekrar gelmeyecek)!`
            );
          } else {
            setAiStatusMsg('🦉 Yeni sorular mevcut havuzla benzeşti; tekrar dene!');
          }
        }
      } else {
        setShuffleSeed((s) => s + 1);
        setAiStatusMsg('🔀 Kalan çözülmemiş sorular yeniden karıştırıldı!');
      }
    } catch {
      setShuffleSeed((s) => s + 1);
      setAiStatusMsg('🔀 Çevrimdışı modda kalan sorular yeniden karıştırıldı!');
    } finally {
      setAiLoading(false);
    }
  };

  const upsertWrongNote = (notes: WrongNoteRecord[], record: WrongNoteRecord): WrongNoteRecord[] => {
    const filtered = notes.filter((n) => n.id !== record.id);
    return [record, ...filtered].slice(0, 50);
  };

  const handleAnswerTf = (choice: boolean) => {
    if (!currentTf || tfSelected !== null) return;
    setTfSelected(choice);
    const isCorrect = choice === currentTf.isTrue;
    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);
    setTfSessionScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    const nextSolvedTfIds = isCorrect
      ? Array.from(new Set([...(stats.solvedTfIds || []), currentTf.id]))
      : (stats.solvedTfIds || []).filter((id) => id !== currentTf.id);

    const nextWrongIds = isCorrect
      ? stats.wrongTfIds.filter((id) => id !== currentTf.id)
      : Array.from(new Set([...stats.wrongTfIds, currentTf.id]));
    const nextNotes = isCorrect
      ? stats.wrongNotes.filter((n) => n.id !== currentTf.id)
      : upsertWrongNote(stats.wrongNotes, {
          id: currentTf.id,
          kind: 'tf',
          prompt: currentTf.statement,
          userAnswer: choice ? 'DOĞRU' : 'YANLIŞ',
          correctAnswer: currentTf.isTrue ? 'DOĞRU' : 'YANLIŞ',
          explanation: currentTf.explanation,
          sourceRef: currentTf.sourceRef,
          createdAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        });

    persistStats({
      ...stats,
      totalAnswered: stats.totalAnswered + 1,
      totalCorrect: stats.totalCorrect + (isCorrect ? 1 : 0),
      bestStreak: Math.max(stats.bestStreak, nextStreak),
      solvedTfIds: nextSolvedTfIds,
      wrongTfIds: nextWrongIds,
      wrongNotes: nextNotes,
    });
  };

  const handleNextTf = () => {
    setTfSelected(null);
    if (tfIndex + 1 < tfQueue.length) {
      setTfIndex(tfIndex + 1);
    } else {
      // Tur bitti — sonsuza kadar başa sarmak yerine net bitiş özetini göster!
      setTfRoundDone(true);
    }
  };

  const handleAnswerQuiz = (optIdx: number) => {
    if (!currentQuiz || quizSelected !== null) return;
    setQuizSelected(optIdx);
    const isCorrect = optIdx === currentQuiz.correctIndex;
    const nextStreak = isCorrect ? streak + 1 : 0;
    setStreak(nextStreak);
    setQuizSessionScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    const nextSolvedQuizIds = isCorrect
      ? Array.from(new Set([...(stats.solvedQuizIds || []), currentQuiz.id]))
      : (stats.solvedQuizIds || []).filter((id) => id !== currentQuiz.id);

    const nextWrongIds = isCorrect
      ? stats.wrongQuizIds.filter((id) => id !== currentQuiz.id)
      : Array.from(new Set([...stats.wrongQuizIds, currentQuiz.id]));
    const nextNotes = isCorrect
      ? stats.wrongNotes.filter((n) => n.id !== currentQuiz.id)
      : upsertWrongNote(stats.wrongNotes, {
          id: currentQuiz.id,
          kind: 'quiz',
          prompt: currentQuiz.question,
          userAnswer: currentQuiz.options[optIdx],
          correctAnswer: currentQuiz.options[currentQuiz.correctIndex],
          explanation: currentQuiz.explanation,
          sourceRef: currentQuiz.sourceRef,
          createdAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        });

    persistStats({
      ...stats,
      totalAnswered: stats.totalAnswered + 1,
      totalCorrect: stats.totalCorrect + (isCorrect ? 1 : 0),
      bestStreak: Math.max(stats.bestStreak, nextStreak),
      solvedQuizIds: nextSolvedQuizIds,
      wrongQuizIds: nextWrongIds,
      wrongNotes: nextNotes,
    });
  };

  const handleNextQuiz = () => {
    setQuizSelected(null);
    if (quizIndex + 1 < quizQueue.length) {
      setQuizIndex(quizIndex + 1);
    } else {
      // Tur bitti — sonsuza kadar başa sarmak yerine net bitiş özetini göster!
      setQuizRoundDone(true);
    }
  };

  const handleMarkCard = (known: boolean) => {
    if (!currentCard) return;
    const nextMastered = known
      ? Array.from(new Set([...stats.masteredCardIds, currentCard.id]))
      : stats.masteredCardIds.filter((id) => id !== currentCard.id);
    persistStats({ ...stats, masteredCardIds: nextMastered });
    setCardFlipped(false);
    setCardIndex((prev) => (prev + 1 < flashcardPool.length ? prev + 1 : 0));
  };

  // --- TOPLU DENEME SINAVI MOTORU (Doğru/Yanlış & 4 Şıklı alıştırmadan TAMAMEN AYRI özel deneme havuzu!) ---
  const handleStartBulkExam = (exam: BulkExamDefinition) => {
    if (exam.isPro && !isPro) {
      onOpenPaywall(exam.title);
      return;
    }

    const dedicatedExamUnified: UnifiedExamItem[] = BULK_EXAM_QUESTIONS.filter((q) =>
      exam.categories.includes(q.category)
    ).map((q) => ({
      id: q.id,
      kind: 'exam',
      prompt: q.question,
      options: [...q.options],
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      sourceRef: q.sourceRef,
    }));

    let pool: UnifiedExamItem[] = [];

    if (exam.mode === 'mistakes_only') {
      // Hata Defteri sınavı: D/Y, 4 Şıklı Test ve Toplu Sınavların tamamında yanlış yaptığın soruları toplar
      const tfUnified: UnifiedExamItem[] = allTfQuestions.map((q) => ({
        id: q.id,
        kind: 'tf',
        prompt: q.statement,
        options: ['DOĞRU', 'YANLIŞ'],
        correctIndex: q.isTrue ? 0 : 1,
        explanation: q.explanation,
        sourceRef: q.sourceRef,
      }));
      const quizUnified: UnifiedExamItem[] = allQuizQuestions.map((q) => ({
        id: q.id,
        kind: 'quiz',
        prompt: q.question,
        options: [...q.options],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        sourceRef: q.sourceRef,
      }));
      const wrongSet = new Set([
        ...stats.wrongTfIds,
        ...stats.wrongQuizIds,
        ...(stats.wrongExamIds || []),
      ]);
      pool = shuffleArray(
        [...dedicatedExamUnified, ...quizUnified, ...tfUnified].filter((i) => wrongSet.has(i.id))
      ).slice(0, exam.questionCount);
      if (pool.length === 0) {
        pool = shuffleArray(dedicatedExamUnified).slice(0, Math.min(10, dedicatedExamUnified.length));
      }
    } else {
      // Standart Toplu Sınavlar: YALNIZCA özel deneme havuzundan (BULK_EXAM_QUESTIONS) çeker — D/Y ve 4 şıklı alıştırmayla asla çakışmaz!
      const seenSet = new Set(stats.seenExamIds || []);
      const unseen = shuffleArray(dedicatedExamUnified.filter((i) => !seenSet.has(i.id)));
      const seen = shuffleArray(dedicatedExamUnified.filter((i) => seenSet.has(i.id)));
      pool = [...unseen, ...seen].slice(0, Math.min(exam.questionCount, dedicatedExamUnified.length));
    }

    setActiveExam(exam);
    setExamItems(pool);
    setExamCursor(0);
    setExamAnswers({});
    setExamSecondsLeft(exam.durationMinutes * 60);
    setExamFinished(false);
  };

  const handleFinishBulkExam = () => {
    setExamFinished(true);
    let addedCorrect = 0;
    let addedTotal = 0;
    let nextWrongTf = [...stats.wrongTfIds];
    let nextWrongQuiz = [...stats.wrongQuizIds];
    let nextWrongExam = [...(stats.wrongExamIds || [])];
    let nextSeenExam = Array.from(
      new Set([
        ...(stats.seenExamIds || []),
        ...examItems.filter((i) => i.kind === 'exam').map((i) => i.id),
      ])
    );
    // Tüm 32 deneme sorusu görüldüyse döngüyü temizle ki yeni sınavlar taze başlasın
    if (nextSeenExam.length >= BULK_EXAM_QUESTIONS.length) {
      nextSeenExam = [];
    }
    let nextNotes = [...stats.wrongNotes];

    examItems.forEach((item, idx) => {
      const ans = examAnswers[idx];
      if (ans === undefined) return;
      addedTotal += 1;
      if (ans === item.correctIndex) {
        addedCorrect += 1;
        nextWrongTf = nextWrongTf.filter((id) => id !== item.id);
        nextWrongQuiz = nextWrongQuiz.filter((id) => id !== item.id);
        nextWrongExam = nextWrongExam.filter((id) => id !== item.id);
        nextNotes = nextNotes.filter((n) => n.id !== item.id);
      } else {
        if (item.kind === 'tf') nextWrongTf = Array.from(new Set([...nextWrongTf, item.id]));
        else if (item.kind === 'exam') nextWrongExam = Array.from(new Set([...nextWrongExam, item.id]));
        else nextWrongQuiz = Array.from(new Set([...nextWrongQuiz, item.id]));
        nextNotes = upsertWrongNote(nextNotes, {
          id: item.id,
          kind: item.kind === 'tf' ? 'tf' : 'quiz',
          prompt: item.prompt,
          userAnswer: item.options[ans],
          correctAnswer: item.options[item.correctIndex],
          explanation: item.explanation,
          sourceRef: item.sourceRef,
          createdAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        });
      }
    });

    if (addedTotal > 0 || nextSeenExam.length !== (stats.seenExamIds || []).length) {
      persistStats({
        ...stats,
        totalAnswered: stats.totalAnswered + addedTotal,
        totalCorrect: stats.totalCorrect + addedCorrect,
        wrongTfIds: nextWrongTf,
        wrongQuizIds: nextWrongQuiz,
        wrongExamIds: nextWrongExam,
        seenExamIds: nextSeenExam,
        wrongNotes: nextNotes,
      });
    }
  };

  const examReport = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let blank = 0;
    const wrongList: Array<{
      num: number;
      item: UnifiedExamItem;
      userAnswer: string;
      correctAnswer: string;
    }> = [];

    examItems.forEach((item, idx) => {
      const ans = examAnswers[idx];
      if (ans === undefined) {
        blank += 1;
        wrongList.push({
          num: idx + 1,
          item,
          userAnswer: 'Boş Bırakıldı',
          correctAnswer: item.options[item.correctIndex],
        });
      } else if (ans === item.correctIndex) {
        correct += 1;
      } else {
        wrong += 1;
        wrongList.push({
          num: idx + 1,
          item,
          userAnswer: item.options[ans],
          correctAnswer: item.options[item.correctIndex],
        });
      }
    });
    const score = examItems.length > 0 ? Math.round((correct / examItems.length) * 100) : 0;
    return { correct, wrong, blank, score, wrongList };
  }, [examItems, examAnswers]);

  const overallAccuracy =
    stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;
  const exMM = String(Math.floor(examSecondsLeft / 60)).padStart(2, '0');
  const exSS = String(examSecondsLeft % 60).padStart(2, '0');

  return (
    <View style={{ gap: 12 }}>
      {/* Üst Baykuş Mülakat Hazırlık Başlık & Seri Karnesi */}
      <View
        style={[
          styles.heroBanner,
          { backgroundColor: theme.navy, borderColor: 'rgba(245, 183, 0, 0.45)' },
        ]}
      >
        <View style={styles.heroRow}>
          <Image
            source={require('../../assets/owl-mascot.png')}
            style={styles.heroAvatar}
          />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFD966', fontSize: 15.5, fontWeight: '900' }}>
              Kamu Mülakatı Hazırlık
            </Text>
            <Text style={{ color: '#CBD5E1', fontSize: 11.5, marginTop: 2 }}>
              Her seferinde karışan sorular, süreli denemeler ve hata defteri
            </Text>
          </View>
          <Pressable
            onPress={() => onOpenPaywall()}
            style={[
              styles.proPill,
              { backgroundColor: isPro ? '#059669' : '#F5B700' },
            ]}
          >
            <Text style={{ color: isPro ? '#FFFFFF' : '#0B2545', fontSize: 11, fontWeight: '900' }}>
              {isPro ? '👑 PRO' : '👑 Pro Ol'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiPill}>
            <Text style={styles.kpiNum}>{stats.totalAnswered}</Text>
            <Text style={styles.kpiLbl}>Çözülen</Text>
          </View>
          <View style={styles.kpiPill}>
            <Text style={[styles.kpiNum, { color: '#6EE7B7' }]}>%{overallAccuracy}</Text>
            <Text style={styles.kpiLbl}>Başarı</Text>
          </View>
          <View style={styles.kpiPill}>
            <Text style={styles.kpiNum}>🔥 {Math.max(streak, stats.bestStreak)}</Text>
            <Text style={styles.kpiLbl}>En İyi Seri</Text>
          </View>
          <View style={styles.kpiPill}>
            <Text style={[styles.kpiNum, { color: '#FCA5A5' }]}>{stats.wrongNotes.length}</Text>
            <Text style={styles.kpiLbl}>Hata Defteri</Text>
          </View>
        </View>
      </View>

      {/* 5 İnteraktif Mod Seçici */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {(
          [
            ['tf', '✅ Doğru / Yanlış'],
            ['quiz', '📝 4 Şıklı Test'],
            ['exams', '🏆 Toplu Sınavlar'],
            ['mistakes', `🔁 Hata Defteri (${stats.wrongNotes.length})`],
            ['flashcards', '🃏 Bilgi Kartı'],
          ] as Array<[PrepMode, string]>
        ).map(([k, lbl]) => {
          const active = mode === k;
          return (
            <Pressable
              key={k}
              onPress={() => {
                setMode(k);
                setAiStatusMsg(null);
              }}
              style={[
                styles.modeChip,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: active ? '#FFFFFF' : theme.textMuted,
                }}
              >
                {lbl}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Kategori Filtresi + Sürekli Karıştır / AI Soru Üret Barı (D/Y, Quiz ve Kartlar için) */}
      {(mode === 'tf' || mode === 'quiz' || mode === 'flashcards') && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {INTERVIEW_CATEGORIES.map((c) => {
              const active = category === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setCategory(c.key)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? theme.goldSoft : theme.surface,
                      borderColor: active ? theme.gold : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: active ? '800' : '600',
                      color: active ? theme.goldText : theme.textMuted,
                    }}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.refreshRow}>
            <Pressable
              onPress={() => {
                const isDone =
                  (mode === 'tf' && tfQueue.length === 0) ||
                  (mode === 'quiz' && quizQueue.length === 0);
                if (isDone) {
                  setAiStatusMsg(
                    '✅ Bu kategorideki tüm soruları doğru bildin! Aşağıdan yeni 5 soru üretebilir veya turu sıfırlayabilirsin.'
                  );
                  return;
                }
                setShuffleSeed((s) => s + 1);
                setAiStatusMsg('🔀 Kalan çözülmemiş sorular yeni sırayla karıştırıldı!');
              }}
              style={[
                styles.refreshBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Ionicons name="shuffle" size={15} color={theme.primary} />
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.primary }}>
                Soruları Karıştır
              </Text>
            </Pressable>

            {(mode === 'tf' || mode === 'quiz') && (
              <Pressable
                onPress={() => handleGenerateFreshAiQuestions(mode)}
                disabled={aiLoading}
                style={[
                  styles.refreshBtn,
                  {
                    backgroundColor: theme.goldSoft,
                    borderColor: theme.gold,
                    flex: 1,
                  },
                ]}
              >
                {aiLoading ? (
                  <ActivityIndicator size="small" color={theme.goldText} />
                ) : (
                  <Text style={{ fontSize: 11.5, fontWeight: '900', color: theme.goldText }}>
                    🦉 Baykuş AI Yeni 5 Soru Üret {!isPro && stats.aiGenCount >= 1 ? '👑' : ''}
                  </Text>
                )}
              </Pressable>
            )}
          </View>

          {aiStatusMsg && (
            <View style={[styles.aiToast, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.success }}>{aiStatusMsg}</Text>
            </View>
          )}
        </>
      )}

      {/* --- MOD 1: DOĞRU / YANLIŞ SPRINT --- */}
      {mode === 'tf' && currentTf && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.qMetaRow}>
            <View style={[styles.sourcePill, { backgroundColor: theme.primarySoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.primary }}>
                Kalan D/Y • {tfIndex + 1} / {tfQueue.length}
              </Text>
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
              Tamamlanan: {categoryTfSolvedCount}/{categoryTfTotal}
            </Text>
          </View>

          <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(((tfIndex + 1) / Math.max(1, tfQueue.length)) * 100)}%`,
                  backgroundColor: '#F5B700',
                },
              ]}
            />
          </View>

          <View style={[styles.statementBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Text style={[styles.statementText, { color: theme.text }]}>
              “{currentTf.statement}”
            </Text>
          </View>

          <View style={styles.tfBtnsRow}>
            <Pressable
              onPress={() => handleAnswerTf(true)}
              disabled={tfSelected !== null}
              style={[
                styles.tfBtn,
                {
                  backgroundColor:
                    tfSelected === null
                      ? theme.successSoft
                      : currentTf.isTrue
                        ? theme.success
                        : tfSelected === true
                          ? theme.danger
                          : theme.surfaceAlt,
                  borderColor:
                    tfSelected === null
                      ? theme.success
                      : currentTf.isTrue
                        ? theme.success
                        : tfSelected === true
                          ? theme.danger
                          : theme.border,
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={21}
                color={
                  tfSelected === null
                    ? theme.success
                    : currentTf.isTrue || tfSelected === true
                      ? '#FFFFFF'
                      : theme.textMuted
                }
              />
              <Text
                style={{
                  fontSize: 14.5,
                  fontWeight: '900',
                  color:
                    tfSelected === null
                      ? theme.success
                      : currentTf.isTrue || tfSelected === true
                        ? '#FFFFFF'
                        : theme.textMuted,
                }}
              >
                DOĞRU
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleAnswerTf(false)}
              disabled={tfSelected !== null}
              style={[
                styles.tfBtn,
                {
                  backgroundColor:
                    tfSelected === null
                      ? theme.dangerSoft
                      : !currentTf.isTrue
                        ? theme.success
                        : tfSelected === false
                          ? theme.danger
                          : theme.surfaceAlt,
                  borderColor:
                    tfSelected === null
                      ? theme.danger
                      : !currentTf.isTrue
                        ? theme.success
                        : tfSelected === false
                          ? theme.danger
                          : theme.border,
                },
              ]}
            >
              <Ionicons
                name="close-circle"
                size={21}
                color={
                  tfSelected === null
                    ? theme.danger
                    : !currentTf.isTrue || tfSelected === false
                      ? '#FFFFFF'
                      : theme.textMuted
                }
              />
              <Text
                style={{
                  fontSize: 14.5,
                  fontWeight: '900',
                  color:
                    tfSelected === null
                      ? theme.danger
                      : !currentTf.isTrue || tfSelected === false
                        ? '#FFFFFF'
                        : theme.textMuted,
                }}
              >
                YANLIŞ
              </Text>
            </Pressable>
          </View>

          {tfSelected !== null && (
            <View
              style={[
                styles.explainBox,
                {
                  backgroundColor:
                    tfSelected === currentTf.isTrue ? theme.successSoft : theme.dangerSoft,
                  borderColor:
                    tfSelected === currentTf.isTrue ? theme.success : theme.danger,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '900',
                  color: tfSelected === currentTf.isTrue ? theme.success : theme.danger,
                }}
              >
                {tfSelected === currentTf.isTrue
                  ? '✅ Doğru Bildin!'
                  : '❌ Yanlış — Hata Defterine Eklendi'}
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 4, lineHeight: 18 }}>
                {currentTf.explanation}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 4 }}>
                📌 Kaynak: {currentTf.sourceRef}
              </Text>
              <Pressable
                onPress={handleNextTf}
                style={[styles.primaryBtn, { backgroundColor: theme.navy, marginTop: 10 }]}
              >
                <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '800' }}>
                  {tfIndex + 1 < tfQueue.length ? 'Sonraki Soru →' : 'Turu Tamamla & Özeti Gör ✓'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* --- MOD 1 BİTİŞ EKRANI (ASLA SONSUZA KADAR BAŞA SARMAZ!) --- */}
      {mode === 'tf' && !currentTf && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.success, alignItems: 'center', paddingVertical: 22 }]}>
          <Ionicons name="trophy" size={38} color="#D99B00" />
          <Text style={{ fontSize: 17, fontWeight: '900', color: theme.text, textAlign: 'center' }}>
            {categoryTfSolvedCount >= categoryTfTotal
              ? 'Tebrikler! Bu kategorideki tüm D/Y sorularını doğru bildin!'
              : 'Bu D/Y Turu Tamamlandı!'}
          </Text>
          <Text style={{ fontSize: 12.5, color: theme.textMuted, textAlign: 'center', lineHeight: 18 }}>
            Tamamlanan: {categoryTfSolvedCount} / {categoryTfTotal} soru
            {tfSessionScore.total > 0
              ? ` • Bu tur: ${tfSessionScore.correct} Doğru, ${tfSessionScore.total - tfSessionScore.correct} Yanlış`
              : ''}
            . Doğru bildiğin sorular tekrar karşına çıkmayacak.
          </Text>

          <View style={{ width: '100%', gap: 8, marginTop: 6 }}>
            <Pressable
              onPress={() => handleGenerateFreshAiQuestions('tf')}
              disabled={aiLoading}
              style={[styles.primaryBtn, { backgroundColor: theme.navy }]}
            >
              {aiLoading ? (
                <ActivityIndicator size="small" color="#FFD966" />
              ) : (
                <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '900' }}>
                  🦉 Baykuş AI ile 5 Yepyeni Soru Üret {!isPro && stats.aiGenCount >= 1 ? '👑' : ''}
                </Text>
              )}
            </Pressable>

            {stats.wrongTfIds.length > 0 && (
              <Pressable
                onPress={() => handleStartWrongOnlyRound('tf')}
                style={[styles.primaryBtn, { backgroundColor: theme.dangerSoft, borderWidth: 1, borderColor: theme.danger }]}
              >
                <Text style={{ color: theme.danger, fontSize: 13, fontWeight: '800' }}>
                  🔴 Yanlış Yaptıklarımı Tekrar Çöz ({stats.wrongTfIds.length})
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => handleResetCategoryProgress('tf')}
              style={[styles.primaryBtn, { backgroundColor: theme.surfaceAlt, borderWidth: 1, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontSize: 12.5, fontWeight: '800' }}>
                🔁 Bu Kategoriyi Sıfırla ve Baştan Çöz
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* --- MOD 2: 4 ŞIKLI MÜLAKAT TESTİ --- */}
      {mode === 'quiz' && currentQuiz && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.qMetaRow}>
            <View style={[styles.sourcePill, { backgroundColor: theme.goldSoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.goldText }}>
                Kalan Test • {quizIndex + 1} / {quizQueue.length}
              </Text>
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
              Tamamlanan: {categoryQuizSolvedCount}/{categoryQuizTotal}
            </Text>
          </View>

          <Text style={[styles.quizQuestionText, { color: theme.text }]}>
            {currentQuiz.question}
          </Text>

          <View style={{ gap: 8 }}>
            {currentQuiz.options.map((opt, idx) => {
              const isCorrectOpt = idx === currentQuiz.correctIndex;
              const isPicked = quizSelected === idx;
              const answered = quizSelected !== null;
              const letter = ['A', 'B', 'C', 'D'][idx];

              let bg = theme.surfaceAlt;
              let border = theme.border;
              let textColor = theme.text;
              if (answered) {
                if (isCorrectOpt) {
                  bg = theme.successSoft;
                  border = theme.success;
                  textColor = theme.success;
                } else if (isPicked) {
                  bg = theme.dangerSoft;
                  border = theme.danger;
                  textColor = theme.danger;
                }
              }

              return (
                <Pressable
                  key={idx}
                  onPress={() => handleAnswerQuiz(idx)}
                  disabled={answered}
                  style={[styles.optionBtn, { backgroundColor: bg, borderColor: border }]}
                >
                  <View
                    style={[
                      styles.optionLetter,
                      {
                        backgroundColor:
                          answered && isCorrectOpt
                            ? theme.success
                            : answered && isPicked
                              ? theme.danger
                              : theme.primary,
                      },
                    ]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
                      {letter}
                    </Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: textColor }}>
                    {opt}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {quizSelected !== null && (
            <View
              style={[
                styles.explainBox,
                {
                  backgroundColor:
                    quizSelected === currentQuiz.correctIndex ? theme.successSoft : theme.dangerSoft,
                  borderColor:
                    quizSelected === currentQuiz.correctIndex ? theme.success : theme.danger,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '900',
                  color:
                    quizSelected === currentQuiz.correctIndex ? theme.success : theme.danger,
                }}
              >
                {quizSelected === currentQuiz.correctIndex
                  ? '✅ Doğru Cevap!'
                  : `❌ Yanlış (Hata Defterine Eklendi) • Doğrusu: ${['A', 'B', 'C', 'D'][currentQuiz.correctIndex]}`}
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 4, lineHeight: 18 }}>
                {currentQuiz.explanation}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 4 }}>
                📌 {currentQuiz.sourceRef}
              </Text>
              <Pressable
                onPress={handleNextQuiz}
                style={[styles.primaryBtn, { backgroundColor: theme.navy, marginTop: 10 }]}
              >
                <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '800' }}>
                  {quizIndex + 1 < quizQueue.length ? 'Sonraki Soru →' : 'Turu Tamamla & Özeti Gör ✓'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* --- MOD 2 BİTİŞ EKRANI (ASLA SONSUZA KADAR BAŞA SARMAZ!) --- */}
      {mode === 'quiz' && !currentQuiz && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.success, alignItems: 'center', paddingVertical: 22 }]}>
          <Ionicons name="trophy" size={38} color="#D99B00" />
          <Text style={{ fontSize: 17, fontWeight: '900', color: theme.text, textAlign: 'center' }}>
            {categoryQuizSolvedCount >= categoryQuizTotal
              ? 'Tebrikler! Bu kategorideki tüm 4 şıklı test sorularını doğru bildin!'
              : 'Bu Test Turu Tamamlandı!'}
          </Text>
          <Text style={{ fontSize: 12.5, color: theme.textMuted, textAlign: 'center', lineHeight: 18 }}>
            Tamamlanan: {categoryQuizSolvedCount} / {categoryQuizTotal} soru
            {quizSessionScore.total > 0
              ? ` • Bu tur: ${quizSessionScore.correct} Doğru, ${quizSessionScore.total - quizSessionScore.correct} Yanlış`
              : ''}
            . Doğru bildiğin sorular tekrar karşına çıkmayacak.
          </Text>

          <View style={{ width: '100%', gap: 8, marginTop: 6 }}>
            <Pressable
              onPress={() => handleGenerateFreshAiQuestions('quiz')}
              disabled={aiLoading}
              style={[styles.primaryBtn, { backgroundColor: theme.navy }]}
            >
              {aiLoading ? (
                <ActivityIndicator size="small" color="#FFD966" />
              ) : (
                <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '900' }}>
                  🦉 Baykuş AI ile 5 Yepyeni Soru Üret {!isPro && stats.aiGenCount >= 1 ? '👑' : ''}
                </Text>
              )}
            </Pressable>

            {stats.wrongQuizIds.length > 0 && (
              <Pressable
                onPress={() => handleStartWrongOnlyRound('quiz')}
                style={[styles.primaryBtn, { backgroundColor: theme.dangerSoft, borderWidth: 1, borderColor: theme.danger }]}
              >
                <Text style={{ color: theme.danger, fontSize: 13, fontWeight: '800' }}>
                  🔴 Yanlış Yaptıklarımı Tekrar Çöz ({stats.wrongQuizIds.length})
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => handleResetCategoryProgress('quiz')}
              style={[styles.primaryBtn, { backgroundColor: theme.surfaceAlt, borderWidth: 1, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontSize: 12.5, fontWeight: '800' }}>
                🔁 Bu Kategoriyi Sıfırla ve Baştan Çöz
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* --- MOD 3: TOPLU DENEME SINAVLARI (ÜCRETSİZ + BAYKUŞ PRO + AÇIKLAMALI KARNE) --- */}
      {mode === 'exams' && !activeExam && (
        <View style={{ gap: 10 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ fontSize: 15, fontWeight: '900', color: theme.text }}>
              🏆 Süreli Toplu Mülakat Deneme Sınavları
            </Text>
            <Text style={{ fontSize: 12.5, color: theme.textMuted, lineHeight: 18 }}>
              Her sınav açıldığında sorular yeniden karıştırılır. Sınav sonunda 100 üzerinden puanın ve her yanlış sorunun altında ayrıntılı çözümü çıkar.
            </Text>

            {BULK_EXAMS.map((exam) => {
              const locked = exam.isPro && !isPro;
              return (
                <Pressable
                  key={exam.id}
                  onPress={() => handleStartBulkExam(exam)}
                  style={[
                    styles.examCard,
                    {
                      backgroundColor: locked ? theme.surfaceAlt : theme.surface,
                      borderColor: exam.isPro ? '#F5B700' : theme.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <View
                        style={{
                          backgroundColor: exam.isPro ? theme.goldSoft : theme.successSoft,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 999,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '800',
                            color: exam.isPro ? theme.goldText : theme.success,
                          }}
                        >
                          {exam.badge}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>
                        {exam.questionCount} Soru • {exam.durationMinutes} Dk
                      </Text>
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>
                      {exam.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted, lineHeight: 16 }}>
                      {exam.subtitle}
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: locked ? '#0B2545' : theme.primary,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                    }}
                  >
                    <Text style={{ color: locked ? '#FFD966' : '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                      {locked ? '🔒 Pro' : 'Başla →'}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* AKTİF TOPLU SINAV EKRANI & AÇIKLAMALI SONUÇ KARNESİ */}
      {mode === 'exams' && activeExam && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.qMetaRow}>
            <Pressable
              onPress={() => {
                setActiveExam(null);
                setExamFinished(false);
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                ← Sınav Listesi
              </Text>
            </Pressable>
            {!examFinished && (
              <View style={[styles.sourcePill, { backgroundColor: theme.goldSoft }]}>
                <Text style={{ fontSize: 12.5, fontWeight: '900', color: theme.goldText }}>
                  ⏱️ {exMM}:{exSS}
                </Text>
              </View>
            )}
          </View>

          <Text style={{ fontSize: 14.5, fontWeight: '900', color: theme.text }}>
            {activeExam.title}
          </Text>

          {!examFinished && examItems[examCursor] ? (
            <>
              {/* Soru Numarası Atlayıcı */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {examItems.map((_, idx) => {
                  const answered = examAnswers[idx] !== undefined;
                  const active = idx === examCursor;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => setExamCursor(idx)}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 9,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: active
                          ? '#0B2545'
                          : answered
                            ? theme.successSoft
                            : theme.surfaceAlt,
                        borderWidth: 1,
                        borderColor: active ? '#F5B700' : answered ? theme.success : theme.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: active ? '#FFD966' : answered ? theme.success : theme.textMuted,
                        }}
                      >
                        {idx + 1}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={[styles.quizQuestionText, { color: theme.text }]}>
                {examCursor + 1}. {examItems[examCursor].prompt}
              </Text>

              <View style={{ gap: 8 }}>
                {examItems[examCursor].options.map((opt, idx) => {
                  const picked = examAnswers[examCursor] === idx;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() =>
                        setExamAnswers((prev) => ({
                          ...prev,
                          [examCursor]: idx,
                        }))
                      }
                      style={[
                        styles.optionBtn,
                        {
                          backgroundColor: picked ? theme.goldSoft : theme.surfaceAlt,
                          borderColor: picked ? '#F5B700' : theme.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.optionLetter,
                          { backgroundColor: picked ? '#0B2545' : theme.primary },
                        ]}
                      >
                        <Text style={{ color: picked ? '#FFD966' : '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
                          {['A', 'B', 'C', 'D'][idx]}
                        </Text>
                      </View>
                      <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: theme.text }}>
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <Pressable
                  onPress={() => setExamCursor((c) => Math.max(0, c - 1))}
                  disabled={examCursor === 0}
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.surfaceAlt }]}
                >
                  <Text style={{ color: theme.text, fontWeight: '800', fontSize: 12.5 }}>← Önceki</Text>
                </Pressable>
                {examCursor + 1 < examItems.length ? (
                  <Pressable
                    onPress={() => setExamCursor((c) => c + 1)}
                    style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.primary }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 }}>Sonraki →</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={handleFinishBulkExam}
                    style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.success }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12.5 }}>
                      ✓ Sınavı Bitir
                    </Text>
                  </Pressable>
                )}
              </View>

              {examCursor + 1 < examItems.length && (
                <Pressable onPress={handleFinishBulkExam} style={{ alignSelf: 'center', padding: 4 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.danger }}>
                    Sınavı Erken Bitir & Karneyi Gör
                  </Text>
                </Pressable>
              )}
            </>
          ) : (
            /* SINAV KARNESİ + TÜM YANLIŞLARIN ALTINDA AYRINTILI AÇIKLAMA */
            <View style={{ gap: 10 }}>
              <View
                style={[
                  styles.scoreCard,
                  {
                    backgroundColor: examReport.score >= 70 ? theme.successSoft : theme.warningSoft,
                    borderColor: examReport.score >= 70 ? theme.success : theme.warning,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 28,
                    fontWeight: '900',
                    color: examReport.score >= 70 ? theme.success : theme.warning,
                  }}
                >
                  {examReport.score} / 100
                </Text>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                  ✅ {examReport.correct} Doğru • ❌ {examReport.wrong} Yanlış • ⚪ {examReport.blank} Boş
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2 }}>
                  {examReport.score >= 70
                    ? 'Tebrikler! Kamu mülakatı 70 puan barajını rahatça geçtin.'
                    : '70 puan komisyon barajı için aşağıdaki yanlış açıklamalarını inceleyip tekrar dene!'}
                </Text>
              </View>

              {examReport.wrongList.length > 0 && (
                <View style={{ gap: 8 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '900', color: theme.danger }}>
                    🔍 Yanlış & Boş Soruların Açıklamalı Çözümü ({examReport.wrongList.length})
                  </Text>
                  {examReport.wrongList.map((w) => (
                    <View
                      key={w.num}
                      style={[
                        styles.wrongReviewCard,
                        { backgroundColor: theme.surfaceAlt, borderColor: theme.danger },
                      ]}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                        {w.num}. {w.item.prompt}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: theme.danger, fontWeight: '700', marginTop: 4 }}>
                        ❌ Senin Cevabın: {w.userAnswer}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: theme.success, fontWeight: '800', marginTop: 2 }}>
                        ✅ Doğru Cevap: {w.correctAnswer}
                      </Text>
                      <View
                        style={{
                          marginTop: 6,
                          padding: 8,
                          borderRadius: 9,
                          backgroundColor: theme.surface,
                        }}
                      >
                        <Text style={{ fontSize: 12, color: theme.text, lineHeight: 17 }}>
                          💡 Açıklama: {w.item.explanation}
                        </Text>
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textMuted, marginTop: 3 }}>
                          📌 {w.item.sourceRef}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <Pressable
                onPress={() => handleStartBulkExam(activeExam)}
                style={[styles.primaryBtn, { backgroundColor: theme.navy }]}
              >
                <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '800' }}>
                  🔀 Yeni Karışık Sorularla Tekrar Çöz
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* --- MOD 4: HATA DEFTERİ (TÜM YANLIŞLAR & ALTINDA AÇIKLAMALARI) --- */}
      {mode === 'mistakes' && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.qMetaRow}>
            <Text style={{ fontSize: 15, fontWeight: '900', color: theme.text }}>
              🔁 Hata Defterim ({stats.wrongNotes.length})
            </Text>
            {stats.wrongNotes.length > 0 && (
              <Pressable
                onPress={() => {
                  const mistakesExam = BULK_EXAMS.find((e) => e.mode === 'mistakes_only')!;
                  setMode('exams');
                  handleStartBulkExam(mistakesExam);
                }}
                style={{
                  backgroundColor: '#0B2545',
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 9,
                }}
              >
                <Text style={{ color: '#FFD966', fontSize: 11.5, fontWeight: '800' }}>
                  🏆 Yanlışlardan Sınav Kur {isPro ? '' : '👑'}
                </Text>
              </Pressable>
            )}
          </View>

          <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 17 }}>
            D/Y, 4 şıklı test veya toplu sınavlarda yanlış yaptığın her soru otomatik olarak burada doğru cevabı ve mevzuat açıklamasıyla birikir.
          </Text>

          {stats.wrongNotes.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 22, gap: 6 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.success }}>
                🦉 Harika! Şu an hata defterinde bekleyen yanlış soru yok.
              </Text>
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center' }}>
                Doğru/Yanlış veya Toplu Sınav çözdükçe yanlış yaptığın sorular açıklamalarıyla buraya kaydedilir.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 9 }}>
              {stats.wrongNotes.map((w) => (
                <View
                  key={w.id}
                  style={[
                    styles.wrongReviewCard,
                    { backgroundColor: theme.surfaceAlt, borderColor: theme.danger },
                  ]}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.text }}>
                    {w.prompt}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.danger, fontWeight: '700', marginTop: 4 }}>
                    ❌ Verdiğin Cevap: {w.userAnswer}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.success, fontWeight: '800', marginTop: 2 }}>
                    ✅ Doğru Cevap: {w.correctAnswer}
                  </Text>
                  <View
                    style={{
                      marginTop: 6,
                      padding: 9,
                      borderRadius: 9,
                      backgroundColor: theme.surface,
                    }}
                  >
                    <Text style={{ fontSize: 12, color: theme.text, lineHeight: 18 }}>
                      💡 Açıklama: {w.explanation}
                    </Text>
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textMuted, marginTop: 3 }}>
                      📌 {w.sourceRef} • {w.createdAt}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      persistStats({
                        ...stats,
                        wrongTfIds: stats.wrongTfIds.filter((id) => id !== w.id),
                        wrongQuizIds: stats.wrongQuizIds.filter((id) => id !== w.id),
                        wrongNotes: stats.wrongNotes.filter((n) => n.id !== w.id),
                      })
                    }
                    style={{ alignSelf: 'flex-end', marginTop: 6 }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.success }}>
                      ✓ Öğrendim, Listeden Kaldır
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* --- MOD 5: KOMİSYON BİLGİ KARTLARI --- */}
      {mode === 'flashcards' && currentCard && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.qMetaRow}>
            <View style={[styles.sourcePill, { backgroundColor: theme.goldSoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.goldText }}>
                🃏 Bilgi Kartı {cardIndex + 1} / {flashcardPool.length}
              </Text>
            </View>
            {stats.masteredCardIds.includes(currentCard.id) && (
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.success }}>
                ✓ Öğrenildi
              </Text>
            )}
          </View>

          <Pressable
            onPress={() => setCardFlipped((v) => !v)}
            style={[
              styles.flashcard,
              {
                backgroundColor: cardFlipped ? theme.goldSoft : theme.navy,
                borderColor: cardFlipped ? theme.gold : 'rgba(245, 183, 0, 0.5)',
              },
            ]}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: cardFlipped ? theme.goldText : '#FFD966',
                marginBottom: 8,
              }}
            >
              {cardFlipped
                ? '🦉 100 PUANLIK KOMİSYON MODEL CEVABI'
                : '🎯 KOMİSYON SORUSU (Cevap için dokun)'}
            </Text>

            {!cardFlipped ? (
              <Text
                style={{
                  fontSize: 15.5,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  lineHeight: 23,
                  textAlign: 'center',
                }}
              >
                {currentCard.question}
              </Text>
            ) : (
              <View style={{ gap: 8 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.text, lineHeight: 21 }}>
                  {currentCard.modelAnswer}
                </Text>
                <View style={{ backgroundColor: theme.surface, borderRadius: 10, padding: 9 }}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.primary }}>
                    💡 Baykuş Tüyosu: {currentCard.tip}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => handleMarkCard(false)}
              style={[
                styles.primaryBtn,
                {
                  flex: 1,
                  backgroundColor: theme.warningSoft,
                  borderWidth: 1,
                  borderColor: theme.warning,
                },
              ]}
            >
              <Text style={{ color: theme.warning, fontWeight: '800', fontSize: 12.5 }}>
                ↻ Tekrar Et
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleMarkCard(true)}
              style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.success }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 }}>
                ✓ Biliyorum, Geç
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Baykuş AI Açık Uçlu Sözlü Mülakat Simülatörüne Köprü */}
      {onLaunchAiInterviewSim && (
        <Pressable
          onPress={onLaunchAiInterviewSim}
          style={[
            styles.aiBridgeBtn,
            { backgroundColor: theme.navy, borderColor: 'rgba(245, 183, 0, 0.5)' },
          ]}
        >
          <Image
            source={require('../../assets/owl-mascot.png')}
            style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: '#F5B700' }}
          />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFD966', fontSize: 13, fontWeight: '900' }}>
              Sözlü Mülakat Provası (Baykuş AI)
            </Text>
            <Text style={{ color: '#CBD5E1', fontSize: 11.5 }}>
              Soruya kendi cevabını yaz, eksik ve güçlü yanlarını görelim →
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FFD966" />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  heroBanner: { borderRadius: 16, borderWidth: 1.2, padding: 14, gap: 10 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.8, borderColor: '#F5B700' },
  proPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  kpiRow: { flexDirection: 'row', gap: 6 },
  kpiPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  kpiNum: { color: '#FFD966', fontSize: 14.5, fontWeight: '900' },
  kpiLbl: { color: '#CBD5E1', fontSize: 10, fontWeight: '600', marginTop: 1 },
  modeChip: { borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9 },
  catChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  refreshRow: { flexDirection: 'row', gap: 7 },
  refreshBtn: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  aiToast: { borderWidth: 1, borderRadius: 10, padding: 9 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15, gap: 11 },
  qMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sourcePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  progressTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  statementBox: { borderWidth: 1, borderRadius: 14, padding: 15, minHeight: 92, justifyContent: 'center' },
  statementText: { fontSize: 14.5, fontWeight: '800', lineHeight: 22, textAlign: 'center' },
  tfBtnsRow: { flexDirection: 'row', gap: 10 },
  tfBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  explainBox: { borderWidth: 1, borderRadius: 13, padding: 12 },
  quizQuestionText: { fontSize: 14.5, fontWeight: '800', lineHeight: 22 },
  optionBtn: {
    borderWidth: 1.2,
    borderRadius: 12,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionLetter: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  examCard: {
    borderWidth: 1.2,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scoreCard: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  wrongReviewCard: {
    borderWidth: 1,
    borderRadius: 13,
    padding: 12,
  },
  flashcard: {
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 18,
    minHeight: 180,
    justifyContent: 'center',
  },
  primaryBtn: { paddingVertical: 11, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  aiBridgeBtn: {
    borderRadius: 15,
    borderWidth: 1.2,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
