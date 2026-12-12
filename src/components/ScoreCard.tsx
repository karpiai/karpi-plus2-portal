import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { analyzeUnitPerformance } from '../lib/performanceAnalyzer';
import { generateUnitAiPerformance, type StudentUnitAiReport } from '../lib/groqUnitCoach';
import type { QuizResultSummary, StudentLead } from '../types/quiz';
import { formatExplanationStepsHtml, formatMathHtml } from '../lib/mathFormatter';

interface Props {
  lead: StudentLead;
  result: QuizResultSummary;
  onRetake: () => void;
}

type FilterMode = 'ALL' | 'MISSED' | 'HIGH_YIELD';

const SUBJECT_LABELS: Record<string, string> = {
  COMM_12: 'Commerce',
  MATH_12: 'Mathematics',
  PHY_12: 'Physics',
  CHEM_12: 'Chemistry',
  CS_12: 'Computer Science',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderRichText(rawText: string, withSteps = false): string {
  const codeBlocks: string[] = [];
  const withBlocks = rawText.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_m, _lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(
      `<pre class="mt-2 mb-2 p-3 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed"><code>${escapeHtml(String(code).trimEnd())}</code></pre>`
    );
    return `@@CODEBLOCK_${idx}@@`;
  });

  const inlineCodes: string[] = [];
  const withInline = withBlocks.replace(/`([^`\n]+)`/g, (_m, inner) => {
    const idx = inlineCodes.length;
    inlineCodes.push(
      `<code class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-900 font-mono text-[0.9em] border border-slate-200">${escapeHtml(inner)}</code>`
    );
    return `@@INLINECODE_${idx}@@`;
  });

  let html = withSteps ? formatExplanationStepsHtml(withInline) : formatMathHtml(withInline);
  if (!withSteps) {
    html = html.replace(/\n/g, '<br />');
  }

  inlineCodes.forEach((snippet, idx) => {
    html = html.replace(`@@INLINECODE_${idx}@@`, snippet);
  });

  codeBlocks.forEach((block, idx) => {
    html = html.replace(new RegExp(`(?:<br \\/>)?@@CODEBLOCK_${idx}@@(?:<br \\/>)?`, 'g'), block);
  });

  return html;
}

export const ScoreCard: React.FC<Props> = ({ lead, result, onRetake }) => {
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [aiReport, setAiReport] = useState<StudentUnitAiReport | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');

  const percentage =
    result.totalQuestions > 0 ? Math.round((result.score / result.totalQuestions) * 100) : 0;

  const { allUnits } = useMemo(() => analyzeUnitPerformance(result), [result]);

  const sortedUnits = useMemo(
    () => [...allUnits].sort((a, b) => a.accuracy - b.accuracy || a.chapterNo - b.chapterNo),
    [allUnits]
  );

  const runAiEvaluation = useCallback(async () => {
    if (sortedUnits.length === 0) return;
    setAiLoading(true);
    setAiError('');
    try {
      const report = await generateUnitAiPerformance({
        studentName: lead.full_name,
        stream: lead.stream,
        score: result.score,
        totalQuestions: result.totalQuestions,
        units: sortedUnits,
      });
      if (report) {
        setAiReport(report);
      } else {
        setAiError('Add VITE_GROQ_API_KEY in .env to enable live AI unit-by-unit evaluation.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch AI unit evaluation.');
    } finally {
      setAiLoading(false);
    }
  }, [lead.full_name, lead.stream, result.score, result.totalQuestions, sortedUnits]);

  useEffect(() => {
    void runAiEvaluation();
  }, [runAiEvaluation]);

  const filteredQuestions = useMemo(() => {
    return result.questions.map((q, originalIdx) => ({ q, originalIdx })).filter(({ q }) => {
      const userAns = result.userAnswers[q.id];
      const isCorrect = userAns === q.correct_option;

      if (filterMode === 'MISSED') {
        return !isCorrect;
      }
      if (filterMode === 'HIGH_YIELD') {
        return q.source_type === 'PYQ' || q.source_type === 'PREDICTED';
      }
      return true;
    });
  }, [filterMode, result.questions, result.userAnswers]);

  const whatsappMessage = encodeURIComponent(
    `Hello Brilliant College Admissions Desk! I am ${lead.full_name} (${lead.school_name}, ${lead.district_or_town}). I just completed the Class 12 Mock Test (Score: ${result.score}/${result.totalQuestions}) and would like details about ${lead.preferred_course} and the 1st Semester Free Scheme.`
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Score Hero Card */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-[#0F2537] text-white p-6 md:p-8 text-center">
          <div className="text-xs uppercase tracking-widest text-amber-400 font-bold mb-1">
            Official Mock Test Scorecard
          </div>
          <h2 className="text-2xl font-extrabold">{lead.full_name}</h2>
          <p className="text-slate-300 text-sm">{lead.school_name}</p>

          <div className="mt-6 inline-flex items-baseline gap-2 bg-slate-800/80 px-8 py-4 rounded-2xl border border-slate-700">
            <span className="text-4xl md:text-5xl font-black text-[#F2A900]">{result.score}</span>
            <span className="text-xl text-slate-300 font-bold">/ {result.totalQuestions}</span>
            <span className="ml-3 text-sm font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full">
              {percentage}%
            </span>
          </div>
        </div>

        {/* Subject-wise Breakdown */}
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-xs font-bold uppercase text-slate-500 mb-3">Subject-Wise Performance</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(result.subjectBreakdown).map(([subject, stats]) => (
              <div key={subject} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="text-xs font-bold text-slate-600">{subject}</div>
                <div className="text-lg font-extrabold text-[#0F2537] mt-1">
                  {stats.correct} <span className="text-xs font-normal text-slate-500">/ {stats.total}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Unit-Wise Performance Evaluation */}
        <div className="p-6 border-b border-slate-200 bg-slate-50/70 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase text-slate-600">
              AI Unit-Wise Mark Analysis & Study Advice (பாட வாரியான AI மதிப்பீடு)
            </h3>
            <div className="flex items-center gap-2">
              {aiLoading && (
                <span className="text-[11px] font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  Evaluating unit marks with AI...
                </span>
              )}
              <button
                type="button"
                onClick={() => void runAiEvaluation()}
                disabled={aiLoading}
                className="text-[11px] font-bold text-[#0F2537] bg-white border border-slate-300 hover:bg-slate-100 px-2.5 py-1 rounded-lg cursor-pointer disabled:opacity-50"
              >
                {aiLoading ? 'Analyzing...' : 'Re-run AI Evaluation'}
              </button>
            </div>
          </div>

          {aiReport?.overall_en && (
            <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 text-xs space-y-1">
              <div className="font-semibold text-slate-900">{aiReport.overall_en}</div>
              {aiReport.overall_ta && <div className="text-slate-700">{aiReport.overall_ta}</div>}
            </div>
          )}

          {aiError && !aiReport && (
            <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
              {aiError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sortedUnits.map((unit) => {
              const matchedEval = aiReport?.unit_evaluations?.find(
                (item) =>
                  Number(item.chapter_no) === Number(unit.chapterNo) &&
                  (!item.subject_code || item.subject_code === unit.subjectCode)
              );

              const subjectLabel = SUBJECT_LABELS[unit.subjectCode] || unit.subjectCode;
              const isStrong = unit.accuracy >= 80;
              const isWeak = unit.accuracy < 50;

              return (
                <div
                  key={unit.key}
                  className={`bg-white p-4 rounded-xl border space-y-2 ${
                    isWeak
                      ? 'border-red-200'
                      : isStrong
                      ? 'border-emerald-200'
                      : 'border-amber-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {subjectLabel}
                      </div>
                      <div className="text-sm font-bold text-[#0F2537]">
                        Unit {unit.chapterNo}: {unit.chapterName}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          isWeak
                            ? 'bg-red-100 text-red-800'
                            : isStrong
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {unit.correct}/{unit.total} ({unit.accuracy}%)
                      </span>
                      {(matchedEval?.rating_en || matchedEval?.rating_ta) && (
                        <div className="text-[11px] font-semibold text-slate-600 mt-1">
                          {[matchedEval?.rating_en, matchedEval?.rating_ta].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 leading-relaxed">
                    {matchedEval?.feedback_en ||
                      (unit.accuracy === 100
                        ? `Scored full marks (${unit.correct}/${unit.total}) in ${subjectLabel} Unit ${unit.chapterNo}: ${unit.chapterName}. Maintain speed and accuracy for board exam 1-marks.`
                        : `Scored ${unit.correct}/${unit.total} in ${subjectLabel} Unit ${unit.chapterNo}: ${unit.chapterName}. Focus on revising core concepts, definitions, and missed questions in this unit.`)}
                  </p>

                  {matchedEval?.feedback_ta && (
                    <p className="text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-lg leading-relaxed">
                      {matchedEval.feedback_ta}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Brilliant College Admission Conversion Banner */}
        <div className="p-6 bg-amber-50/80 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase text-amber-800 bg-amber-200/80 px-2.5 py-0.5 rounded">
              2026–2027 Admissions Open
            </span>
            <h4 className="font-extrabold text-[#0F2537] text-lg mt-1">
              Claim Your 1st Semester Free Tuition Scheme & Govt. Scholarships!
            </h4>
            <p className="text-xs text-slate-700 mt-0.5">
              Brilliant College of Arts & Science, Thiruthuraipoondi • B.Com, B.Sc CS, B.Sc AI & ML, B.Sc Maths, B.A.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <a
              href={`https://wa.me/918489030407?text=${whatsappMessage}`}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow transition"
            >
              Chat on WhatsApp ↗
            </a>
            <button
              type="button"
              onClick={onRetake}
              className="px-4 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm rounded-xl cursor-pointer"
            >
              Take Another Test
            </button>
          </div>
        </div>
      </div>

      {/* Step-by-Step Solution Review */}
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#F2A900] pb-3 mb-6">
          <h3 className="text-lg font-extrabold text-[#0F2537]">
            Detailed Answer Key & Step-by-Step Rationales (விடைகளும் விளக்கங்களும்)
          </h3>

          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {(
              [
                ['ALL', `All (${result.questions.length})`],
                ['MISSED', 'Wrong / Unanswered'],
                ['HIGH_YIELD', 'PYQs & 2027'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilterMode(mode)}
                className={`px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                  filterMode === mode
                    ? 'bg-[#0F2537] text-white border-[#0F2537]'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {filteredQuestions.map(({ q, originalIdx }) => {
            const userAns = result.userAnswers[q.id];
            const isCorrect = userAns === q.correct_option;

            return (
              <div key={q.id} className="pb-6 border-b border-slate-200 last:border-none">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-slate-500">
                    {SUBJECT_LABELS[q.subject_code] || q.subject_code} • Unit {q.chapter_no}: {q.chapter_name}
                  </span>

                  {q.source_type === 'PREDICTED' && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      ★ 2027 AI Expected
                    </span>
                  )}

                  {q.source_type === 'PYQ' && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      🏛️ Public Exam {q.exam_year || 'PYQ'}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="font-bold text-sm text-slate-900">
                    <span className="text-[#0F2537] mr-1.5">Q{originalIdx + 1}.</span>
                    <span dangerouslySetInnerHTML={{ __html: renderRichText(q.question_text_en, false) }} />
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      isCorrect
                        ? 'bg-emerald-100 text-emerald-800'
                        : userAns
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isCorrect ? '✓ Correct' : userAns ? `✗ Your Ans: ${userAns}` : 'Unanswered'}
                  </span>
                </div>

                {q.question_text_ta && (
                  <div
                    className="text-xs text-slate-600 mt-1"
                    dangerouslySetInnerHTML={{ __html: renderRichText(q.question_text_ta, false) }}
                  />
                )}

                <div className="mt-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="font-bold text-emerald-800">
                    Correct Option: [{q.correct_option}] —{' '}
                    <span
                      dangerouslySetInnerHTML={{
                        __html: renderRichText(
                          q.options.find((o) => o.key === q.correct_option)?.text || '',
                          false
                        ),
                      }}
                    />
                  </div>
                  {q.explanation_en && (
                    <div
                      className="text-slate-700 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: renderRichText(q.explanation_en, true) }}
                    />
                  )}
                  {q.explanation_ta && (
                    <div
                      className="text-slate-600 border-t border-dashed border-slate-300 pt-2 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: renderRichText(q.explanation_ta, true) }}
                    />
                  )}
                  {q.source_type === 'PREDICTED' && q.pattern_note && (
                    <div className="mt-2 p-2.5 rounded-lg bg-amber-50/90 border border-amber-200 text-amber-900">
                      <span className="font-bold">AI Exam Pattern Insight: </span>
                      <span dangerouslySetInnerHTML={{ __html: renderRichText(q.pattern_note, false) }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};