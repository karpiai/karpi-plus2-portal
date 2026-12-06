import type { QuizResultSummary } from '../types/quiz';

export interface UnitPerformance {
  key: string;
  subjectCode: string;
  chapterNo: number;
  chapterName: string;
  correct: number;
  total: number;
  accuracy: number;
  missedPyqCount: number;
  missedPredictedCount: number;
  missedQuestions: {
    questionEn: string;
    sourceType?: string | null;
    examYear?: string | null;
  }[];
}

export function analyzeUnitPerformance(result: QuizResultSummary): {
  weakUnits: UnitPerformance[];
  strongUnits: UnitPerformance[];
  allUnits: UnitPerformance[];
} {
  const unitMap = new Map<string, UnitPerformance>();

  for (const q of result.questions) {
    const key = `${q.subject_code}_U${q.chapter_no}`;
    if (!unitMap.has(key)) {
      unitMap.set(key, {
        key,
        subjectCode: q.subject_code,
        chapterNo: q.chapter_no,
        chapterName: q.chapter_name,
        correct: 0,
        total: 0,
        accuracy: 0,
        missedPyqCount: 0,
        missedPredictedCount: 0,
        missedQuestions: [],
      });
    }

    const entry = unitMap.get(key)!;
    entry.total += 1;

    const isCorrect = result.userAnswers[q.id] === q.correct_option;
    if (isCorrect) {
      entry.correct += 1;
    } else {
      if (q.source_type === 'PYQ') entry.missedPyqCount += 1;
      if (q.source_type === 'PREDICTED') entry.missedPredictedCount += 1;
      entry.missedQuestions.push({
        questionEn: q.question_text_en,
        sourceType: q.source_type,
        examYear: q.exam_year,
      });
    }
  }

  const allUnits = Array.from(unitMap.values()).map((u) => ({
    ...u,
    accuracy: u.total > 0 ? Math.round((u.correct / u.total) * 100) : 0,
  }));

  // Sort weakest first, prioritizing units with missed PYQ/Predicted questions
  const weakUnits = allUnits
    .filter((u) => u.correct < u.total)
    .sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      const aHighYield = a.missedPyqCount + a.missedPredictedCount;
      const bHighYield = b.missedPyqCount + b.missedPredictedCount;
      return bHighYield - aHighYield;
    });

  const strongUnits = allUnits.filter((u) => u.correct === u.total && u.total > 0);

  return { weakUnits, strongUnits, allUnits };
}