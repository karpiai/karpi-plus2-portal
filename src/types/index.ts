export interface School {
  id: string;
  name: string;
  district: string;
  taluk?: string;
}

export interface Student {
  id: string;
  full_name: string;
  phone_number: string;
  school_id: string | null;
  stream: string;
  target_degree: string;
}

export interface QuestionOption {
  key: string;
  text: string;
}

export interface Question {
  id: string;
  subject_id: string;
  chapter_no: number;
  chapter_name: string;
  question_text_en: string;
  question_text_ta: string | null;
  options: QuestionOption[];
  correct_option?: string;         // <-- Mark optional with ?
  explanation_en?: string | null;  // <-- Mark optional with ?
  explanation_ta?: string | null;
}