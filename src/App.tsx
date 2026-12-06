import { useState } from 'react';
import { RegistrationForm } from './components/RegistrationForm';
import { QuizEngine } from './components/QuizEngine';
import { ScoreCard } from './components/ScoreCard';
import type { QuizResultSummary, StudentLead } from './types/quiz';

export function App() {
  const [step, setStep] = useState<'REGISTER' | 'EXAM' | 'RESULT'>('REGISTER');
  const [lead, setLead] = useState<StudentLead | null>(null);
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [result, setResult] = useState<QuizResultSummary | null>(null);

  const handleStartQuiz = (studentLead: StudentLead, count: number) => {
    setLead(studentLead);
    setQuestionCount(count);
    setStep('EXAM');
  };

  const handleCompleteQuiz = (summary: QuizResultSummary) => {
    setResult(summary);
    setStep('RESULT');
  };

  const handleRetake = () => {
    setResult(null);
    setStep('REGISTER');
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      {step === 'REGISTER' && <RegistrationForm onStartQuiz={handleStartQuiz} />}
      {step === 'EXAM' && lead && (
        <QuizEngine lead={lead} questionCount={questionCount} onComplete={handleCompleteQuiz} />
      )}
      {step === 'RESULT' && lead && result && (
        <ScoreCard lead={lead} result={result} onRetake={handleRetake} />
      )}
    </div>
  );
}

export default App;