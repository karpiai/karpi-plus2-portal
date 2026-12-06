import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import type { Question, Student } from "../types";

interface Props {
  student: Student;
  onFinish: (result: { score: number; total: number }) => void;
}

export const QuizEngine: React.FC<Props> = ({ student, onFinish }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lang, setLang] = useState<"en" | "ta">("en");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchQuestions() {
      const { data, error } = await supabase
        .from("questions")
        .select(
          "id, subject_id, chapter_no, chapter_name, question_text_en, question_text_ta, options",
        )
        .eq("is_active", true)
        .limit(10);

      if (!error && data) {
        setQuestions(data as Question[]);
      }
      setLoading(false);
    }
    fetchQuestions();
  }, []);

  const handleSelectOption = (key: string) => {
    setAnswers({ ...answers, [questions[currentIndex].id]: key });
  };

  // NEW IMPLEMENTATION (Secure Database RPC)
  const handleSubmitExam = async () => {
    setSubmitting(true);

    // Format student responses into the JSON array expected by the SQL RPC
    const formattedAnswers = questions.map((q) => ({
      q_id: q.id,
      selected: answers[q.id] || null,
    }));

    const { data, error } = await supabase.rpc("submit_quiz_attempt", {
      p_student_id: student.id,
      p_subject_id: questions[0]?.subject_id,
      p_answers: formattedAnswers,
    });

    setSubmitting(false);

    if (error) {
      alert("Failed to submit exam: " + error.message);
      return;
    }

    // data returned from the Postgres function: { session_id, score, total }
    onFinish({ score: data.score, total: data.total });
  };

  if (loading) {
    return (
      <div className="text-center py-20 text-slate-500 text-sm">
        Preparing question paper...
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-20 text-slate-500 text-sm">
        No active questions found in the database. Please verify your questions
        table.
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded-2xl shadow-lg border border-slate-100 mt-6 space-y-6">
      <div className="flex justify-between items-center border-b pb-3">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Question {currentIndex + 1} of {questions.length}
        </span>
        <button
          onClick={() => setLang(lang === "en" ? "ta" : "en")}
          className="text-xs font-semibold px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md border cursor-pointer"
        >
          Switch to: {lang === "en" ? "தமிழ்" : "English"}
        </button>
      </div>

      <div className="text-base font-semibold text-slate-800 leading-relaxed">
        {lang === "en"
          ? currentQ.question_text_en
          : currentQ.question_text_ta || currentQ.question_text_en}
      </div>

      <div className="space-y-2.5">
        {currentQ.options.map((opt) => {
          const isSelected = answers[currentQ.id] === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => handleSelectOption(opt.key)}
              className={`w-full text-left p-3.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                isSelected
                  ? "bg-blue-50 border-blue-600 text-blue-900 shadow-sm"
                  : "hover:bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <span className="font-bold mr-2 text-slate-400">{opt.key}.</span>{" "}
              {opt.text}
            </button>
          );
        })}
      </div>

      <div className="flex justify-between items-center pt-4 border-t">
        <button
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex(currentIndex - 1)}
          className="px-4 py-2 border rounded-lg text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>
        {currentIndex < questions.length - 1 ? (
          <button
            onClick={() => setCurrentIndex(currentIndex + 1)}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 cursor-pointer"
          >
            Next
          </button>
        ) : (
          <button
            onClick={handleSubmitExam}
            disabled={submitting}
            className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Submitting..." : "Complete Exam"}
          </button>
        )}
      </div>
    </div>
  );
};
