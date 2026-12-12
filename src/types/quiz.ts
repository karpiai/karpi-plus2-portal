export type StudentStream = 'COMMERCE' | 'SCIENCE_MATHS';
export type TestMode = 'CAMPUS_LAB' | 'QR_REMOTE';

export interface StudentLead {
  id?: string;
  full_name: string;
  whatsapp_number: string;
  school_name: string;
  district?: string;
  district_or_town: string;
  stream: StudentStream;
  preferred_course: string;
  test_mode: TestMode;
  adhaar_number?: string;
}

export interface QuestionOption {
  key: string;
  text: string;
}

export interface MockQuestion {
  id: string;
  subject_id?: string | null;
  subject_code: string;
  subject_name_en?: string;
  subject_name_ta?: string | null;
  chapter_no: number;
  chapter_name: string;
  source_type?: 'TEXTBOOK' | 'PYQ' | 'PREDICTED' | string | null;
  exam_year?: string | null;
  pattern_note?: string | null;
  question_text_en: string;
  question_text_ta?: string | null;
  options: QuestionOption[];
  correct_option: string;
  explanation_en?: string | null;
  explanation_ta?: string | null;
}

export interface QuizResultSummary {
  totalQuestions: number;
  score: number;
  subjectBreakdown: Record<string, { correct: number; total: number }>;
  userAnswers: Record<string, string>; // questionId -> selectedKey
  questions: MockQuestion[];
}