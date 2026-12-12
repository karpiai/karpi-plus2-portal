/* import type { UnitPerformance } from './performanceAnalyzer';

export interface UnitAiEvaluation {
  subject_code: string;
  chapter_no: number;
  chapter_name: string;
  rating_en: string;
  rating_ta: string;
  feedback_en: string;
  feedback_ta: string;
}

export interface StudentUnitAiReport {
  overall_en: string;
  overall_ta: string;
  unit_evaluations: UnitAiEvaluation[];
}

export async function generateUnitAiPerformance(params: {
  studentName: string;
  stream: string;
  score: number;
  totalQuestions: number;
  units: UnitPerformance[];
}): Promise<StudentUnitAiReport | null> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey || params.units.length === 0) {
    return null;
  }

  const unitMarksPayload = params.units.map((u) => ({
    subject_code: u.subjectCode,
    chapter_no: u.chapterNo,
    chapter_name: u.chapterName,
    marks_scored: u.correct,
    total_marks: u.total,
    accuracy_percent: u.accuracy,
    missed_pyq: u.missedPyqCount,
    missed_predicted_2027: u.missedPredictedCount,
  }));

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b", // <-- Back to the smart model!
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are an encouraging Tamil Nadu Class 12 Samacheer Kalvi board exam tutor evaluating a student\'s 1-mark MCQ performance unit by unit. Return strictly valid JSON with keys: "overall_en", "overall_ta", and "unit_evaluations" (an array with one item per unit containing: "subject_code", "chapter_no", "chapter_name", "rating_en" e.g. "Strong" / "Average" / "Needs Focus", "rating_ta" e.g. "சிறப்பு" / "சராசரி" / "கவனம் தேவை", "feedback_en", "feedback_ta"). Base every unit\'s feedback directly on the marks scored in that unit.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            student_name: params.studentName,
            stream: params.stream,
            total_score: `${params.score}/${params.totalQuestions}`,
            units: unitMarksPayload,
          }),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq request failed with status ${response.status}`);
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content;
  if (!rawContent) return null;

  return JSON.parse(rawContent) as StudentUnitAiReport;
} */

  import type { UnitPerformance } from './performanceAnalyzer';

export interface UnitAiEvaluation {
  subject_code: string;
  chapter_no: number;
  chapter_name: string;
  rating_en: string;
  rating_ta: string;
  feedback_en: string;
  feedback_ta: string;
}

export interface StudentUnitAiReport {
  overall_en: string;
  overall_ta: string;
  unit_evaluations: UnitAiEvaluation[];
}

export async function generateUnitAiPerformance(params: {
  studentName: string;
  stream: string;
  score: number;
  totalQuestions: number;
  units: UnitPerformance[];
}): Promise<StudentUnitAiReport | null> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey || params.units.length === 0) {
    return null;
  }

  const unitMarksPayload = params.units.map((u) => ({
    subject_code: u.subjectCode,
    chapter_no: u.chapterNo,
    chapter_name: u.chapterName,
    marks_scored: u.correct,
    total_marks: u.total,
    accuracy_percent: u.accuracy,
    missed_pyq: u.missedPyqCount,
    missed_predicted_2027: u.missedPredictedCount,
  }));

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model:"openai/gpt-oss-120b",
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are an encouraging Tamil Nadu Class 12 Samacheer Kalvi board exam tutor evaluating a student\'s 1-mark MCQ performance unit by unit. Return strictly valid JSON with keys: "overall_en", "overall_ta", and "unit_evaluations" (an array with one item per unit containing: "subject_code", "chapter_no", "chapter_name", "rating_en" e.g. "Strong" / "Average" / "Needs Focus", "rating_ta" e.g. "சிறப்பு" / "சராசரி" / "கவனம் தேவை", "feedback_en", "feedback_ta"). Make "overall_en" and "overall_ta" clear, encouraging full summary sentences (not just 2-word labels) summarizing overall readiness and which units to prioritize. Base every unit\'s feedback directly on the marks scored in that unit.',
        },
        {
          role: 'user',
          content: JSON.stringify({
            student_name: params.studentName,
            stream: params.stream,
            total_score: `${params.score}/${params.totalQuestions}`,
            units: unitMarksPayload,
          }),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq request failed with status ${response.status}`);
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content;
  if (!rawContent) return null;

  return JSON.parse(rawContent) as StudentUnitAiReport;
}