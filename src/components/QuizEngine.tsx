import React, { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import type { MockQuestion, QuizResultSummary, StudentLead } from '../types/quiz';
import { formatMathHtml } from '../lib/mathFormatter';

interface Props {
  lead: StudentLead;
  questionCount: number;
  onComplete: (result: QuizResultSummary) => void;
}

const SUBJECT_LABELS: Record<string, string> = {
  COMM_12: 'Commerce',
  MATH_12: 'Mathematics',
  PHY_12: 'Physics',
  CHEM_12: 'Chemistry',
  CS_12: 'Computer Science',
};

function renderRichContent(rawText: string): string {
  const codeBlocks: string[] = [];
  const withPlaceholders = rawText.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_match, _lang, code) => {
    const escaped = String(code)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const idx = codeBlocks.length;
    codeBlocks.push(
      `<pre class="mt-3 mb-2 p-3.5 rounded-xl bg-slate-900 text-slate-100 text-xs md:text-sm font-mono overflow-x-auto leading-relaxed"><code>${escaped.trimEnd()}</code></pre>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  const inlineCodes: string[] = [];
  const withInlinePlaceholders = withPlaceholders.replace(/`([^`\n]+)`/g, (_m, inner) => {
    const escaped = String(inner)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const idx = inlineCodes.length;
    inlineCodes.push(
      `<code class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-900 font-mono text-[0.9em] border border-slate-200">${escaped}</code>`
    );
    return `@@INLINECODE_${idx}@@`;
  });

  let html = formatMathHtml(withInlinePlaceholders).replace(/\n/g, '<br />');

  inlineCodes.forEach((snippet, idx) => {
    html = html.replace(`@@INLINECODE_${idx}@@`, snippet);
  });

  codeBlocks.forEach((block, idx) => {
    html = html.replace(new RegExp(`(?:<br \\/>)?@@CODEBLOCK_${idx}@@(?:<br \\/>)?`, 'g'), block);
  });

  return html;
}

export const QuizEngine: React.FC<Props> = ({ lead, questionCount, onComplete }) => {
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedReview, setMarkedReview] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(questionCount * 60);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);
  const latestSubmitRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let active = true;
    submittedRef.current = false;
    setCurrentIndex(0);
    setAnswers({});
    setMarkedReview({});
    setSecondsLeft(questionCount * 60);
    setSubmitting(false);

    async function loadPaper() {
      setLoading(true);
      const { data, error } = await supabase.rpc('get_mock_test_questions', {
        p_stream: lead.stream,
        p_total_questions: questionCount,
      });

      if (!active) return;

      if (error) {
        console.error('Error loading questions:', error);
        setQuestions([]);
      } else if (data) {
        setQuestions(data as MockQuestion[]);
      }
      setLoading(false);
    }

    void loadPaper();
    return () => {
      active = false;
    };
  }, [lead.stream, questionCount]);

  const handleSubmitExam = useCallback(async () => {
    if (submittedRef.current || submitting || questions.length === 0) return;
    submittedRef.current = true;
    setSubmitting(true);

    let totalScore = 0;
    const breakdown: Record<string, { correct: number; total: number }> = {};
    const uniqueSubjectIds = new Set(
      questions
        .map((q) => q.subject_id)
        .filter((sid): sid is string => typeof sid === 'string' && sid.length > 0)
    );
    const resolvedSubjectId = uniqueSubjectIds.size === 1 ? Array.from(uniqueSubjectIds)[0] : null;

    questions.forEach((q) => {
      const subj = SUBJECT_LABELS[q.subject_code] || q.subject_code;
      if (!breakdown[subj]) breakdown[subj] = { correct: 0, total: 0 };
      breakdown[subj].total += 1;

      if (answers[q.id] === q.correct_option) {
        totalScore += 1;
        breakdown[subj].correct += 1;
      }
    });

    const { error } = await supabase.from('quiz_sessions').insert([
      {
        student_id: lead.id || null,
        subject_id: resolvedSubjectId,
        stream: lead.stream,
        test_mode: lead.test_mode,
        score: totalScore,
        total_questions: questions.length,
        subject_breakdown: breakdown,
      },
    ]);

    if (error) {
      console.error('Error saving quiz session:', error);
    }

    onComplete({
      totalQuestions: questions.length,
      score: totalScore,
      subjectBreakdown: breakdown,
      userAnswers: answers,
      questions,
    });
  }, [answers, lead, onComplete, questions, submitting]);

  useEffect(() => {
    latestSubmitRef.current = handleSubmitExam;
  }, [handleSubmitExam]);

  useEffect(() => {
    if (loading || questions.length === 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void latestSubmitRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, questions.length]);

  if (loading) {
    return (
      <div className="max-w-xl mx-auto text-center py-20 bg-white rounded-2xl shadow">
        <div className="animate-spin h-10 w-10 border-4 border-[#0F2537] border-t-[#F2A900] rounded-full mx-auto mb-4" />
        <p className="font-bold text-[#0F2537]">Generating Your Customized Exam Paper...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="max-w-xl mx-auto text-center py-12 bg-white rounded-2xl shadow p-6">
        <p className="text-red-600 font-bold">No questions found for this stream. Please check subject codes in Supabase.</p>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;

  const toggleReview = () => {
    setMarkedReview((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
  };

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
      <div className="lg:col-span-3 bg-white rounded-2xl shadow-lg border border-slate-200 flex flex-col justify-between overflow-hidden">
        <div>
          <div className="bg-[#0F2537] text-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#F2A900] text-[#0F2537] text-xs font-extrabold px-2.5 py-1 rounded">
                {SUBJECT_LABELS[currentQ.subject_code] || currentQ.subject_code}
              </span>
              <span className="text-xs text-slate-300">
                Unit {currentQ.chapter_no}: {currentQ.chapter_name}
              </span>

              {currentQ.source_type === 'PREDICTED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  ★ 2027 AI Expected
                </span>
              )}

              {currentQ.source_type === 'PYQ' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                  🏛️ Board PYQ {currentQ.exam_year ? `(${currentQ.exam_year})` : ''}
                </span>
              )}
            </div>

            <div
              className={`font-mono text-sm font-bold px-3 py-1 rounded ${
                secondsLeft < 180 ? 'bg-red-600 animate-pulse' : 'bg-slate-800 text-amber-300'
              }`}
            >
              ⏱ {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
          </div>

          <div className="p-6 md:p-8">
            <div className="text-xs font-bold text-slate-400 uppercase mb-2">
              Question {currentIndex + 1} of {questions.length}
            </div>

            <div
              className="text-base md:text-lg font-semibold text-slate-900 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: renderRichContent(currentQ.question_text_en) }}
            />
            {currentQ.question_text_ta && (
              <div
                className="text-sm md:text-base text-slate-700 mt-3 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: renderRichContent(currentQ.question_text_ta) }}
              />
            )}

            <div className="mt-6 space-y-3">
              {currentQ.options.map((opt) => {
                const isSelected = answers[currentQ.id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: opt.key }))}
                    className={`w-full text-left p-4 rounded-xl border-2 transition flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-[#0F2537] bg-blue-50/70 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isSelected ? 'bg-[#0F2537] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span
                      className="text-sm md:text-base text-slate-800 pt-0.5"
                      dangerouslySetInnerHTML={{ __html: renderRichContent(opt.text) }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => i - 1)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 disabled:opacity-40 hover:bg-white cursor-pointer"
            >
              ← Previous
            </button>
            <button
              type="button"
              onClick={toggleReview}
              className={`px-4 py-2 rounded-lg text-sm font-semibold border cursor-pointer ${
                markedReview[currentQ.id]
                  ? 'bg-purple-100 border-purple-400 text-purple-800'
                  : 'border-slate-300 text-slate-700 hover:bg-white'
              }`}
            >
              {markedReview[currentQ.id] ? '★ Marked' : '☆ Mark for Review'}
            </button>
          </div>

          <div className="flex gap-2">
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="px-5 py-2 rounded-lg bg-[#0F2537] text-white text-sm font-semibold hover:bg-[#1a3a54] cursor-pointer"
              >
                Save & Next →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmitExam()}
                disabled={submitting}
                className="px-6 py-2 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 shadow cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Final Exam ✓'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-5 flex flex-col justify-between">
        <div>
          <div className="border-b border-slate-200 pb-3 mb-4">
            <div className="text-xs text-slate-500">Candidate</div>
            <div className="font-bold text-sm text-[#0F2537] truncate">{lead.full_name}</div>
            <div className="text-xs text-slate-500 truncate">{lead.school_name}</div>
          </div>

          <div className="text-xs font-bold text-slate-700 uppercase mb-3">Question Palette</div>
          <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
            {questions.map((q, idx) => {
              const answered = Boolean(answers[q.id]);
              const review = Boolean(markedReview[q.id]);
              const active = idx === currentIndex;

              let btnStyle = 'bg-slate-100 text-slate-700 border-slate-300';
              if (review) btnStyle = 'bg-purple-600 text-white border-purple-700';
              else if (answered) btnStyle = 'bg-emerald-600 text-white border-emerald-700';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-9 rounded-lg text-xs font-bold border transition cursor-pointer ${btnStyle} ${
                    active ? 'ring-2 ring-[#F2A900] ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-emerald-600 inline-block" /> Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-purple-600 inline-block" /> Marked for Review
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-300 inline-block" /> Not Answered (
              {questions.length - answeredCount})
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleSubmitExam()}
          disabled={submitting}
          className="mt-6 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow cursor-pointer disabled:opacity-60"
        >
          Finish & Submit Exam
        </button>
      </div>
    </div>
  );
};