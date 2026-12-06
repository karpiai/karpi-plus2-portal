import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import type { Student } from '../types';

interface Props {
  student: Student;
  score: number;
  total: number;
  onReset: () => void;
}

export const ScoreCard: React.FC<Props> = ({ student, score, total, onReset }) => {
  const percentage = Math.round((score / total) * 100);

  useEffect(() => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.6 },
    });
  }, []);

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-2xl border border-slate-100 mt-8 text-center space-y-6 shadow-lg">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-slate-800">Assessment Complete!</h2>
        <p className="text-xs text-slate-400">Great effort, {student.full_name}</p>
      </div>

      <div className="py-6 bg-slate-50 rounded-xl border border-slate-100">
        <span className="text-5xl font-extrabold text-blue-600">{score}</span>
        <span className="text-xl text-slate-400 font-semibold"> / {total}</span>
        <div className="text-sm font-semibold text-slate-600 mt-2">{percentage}% Score</div>
      </div>

      <div className="text-xs text-slate-500 border-t pt-4 leading-relaxed">
        Interested in <strong className="text-slate-800">{student.target_degree}</strong>? Visit our outreach desk or counseling coordinators to collect your free course guide and scholarship details.
      </div>

      <button
        onClick={onReset}
        className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-medium transition cursor-pointer"
      >
        Take Another Assessment
      </button>
    </div>
  );
};