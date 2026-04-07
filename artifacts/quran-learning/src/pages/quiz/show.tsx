import { useState, useEffect, useRef } from "react";
import { useRoute, Link } from "wouter";
import { useGetQuiz, useSubmitQuiz, getGetMyProgressQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, XCircle, ArrowLeft, ArrowRight, Trophy, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function QuizShowPage() {
  const [, params] = useRoute("/quiz/:id");
  const id = Number(params?.id);
  const qc = useQueryClient();

  const { data: quiz, isLoading } = useGetQuiz(id, { query: { enabled: !!id, queryKey: ["getQuiz", id] } });
  const submitQuiz = useSubmitQuiz();

  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (quiz?.timeLimit && !result) {
      setTimeLeft(quiz.timeLimit);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(timerRef.current!);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [quiz?.timeLimit, result]);

  if (isLoading) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (!quiz) return <div className="p-6 text-muted-foreground">Quiz not found.</div>;

  const questions = quiz.questions ?? [];
  const totalQ = questions.length;
  const q = questions[currentQ];

  const handleSelect = (idx: number) => {
    if (showFeedback || result) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentQ]: idx }));
    setShowFeedback(true);
  };

  const handleNext = () => {
    setShowFeedback(false);
    if (currentQ < totalQ - 1) {
      setCurrentQ(currentQ + 1);
    }
  };

  const handleSubmit = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    const answers = questions.map((_, i) => selectedAnswers[i] ?? -1);
    submitQuiz.mutate({ id, data: { answers } }, {
      onSuccess: (data) => {
        setResult(data);
        qc.invalidateQueries({ queryKey: getGetMyProgressQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
    });
  };

  const isLastQuestion = currentQ === totalQ - 1;
  const allAnswered = Object.keys(selectedAnswers).length === totalQ;
  const selectedIdx = selectedAnswers[currentQ];

  // Result screen
  if (result) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-card rounded-2xl border border-border p-8 text-center">
          <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${result.passed ? "bg-primary/10" : "bg-destructive/10"}`}>
            <Trophy size={36} className={result.passed ? "text-primary" : "text-destructive"} />
          </div>
          <h2 className="text-2xl font-bold text-foreground font-serif mb-2" data-testid="quiz-result-title">
            {result.passed ? "Well Done!" : "Keep Practicing"}
          </h2>
          <p className="text-muted-foreground mb-6">
            You scored {result.correctAnswers} out of {result.totalQuestions} questions correctly
          </p>
          <div className="text-5xl font-bold mb-2" style={{ color: result.passed ? "hsl(var(--primary))" : "hsl(var(--destructive))" }} data-testid="quiz-score">
            {result.score}%
          </div>
          <Progress value={result.percentage} className="h-3 mb-8" />

          {/* Question breakdown */}
          <div className="space-y-2 mb-8 text-left">
            {result.questionResults.map((qr: any, i: number) => (
              <div key={qr.questionId} className={`flex items-center gap-3 p-3 rounded-lg ${qr.isCorrect ? "bg-primary/5" : "bg-destructive/5"}`} data-testid={`result-question-${i}`}>
                {qr.isCorrect ? <CheckCircle size={16} className="text-primary flex-shrink-0" /> : <XCircle size={16} className="text-destructive flex-shrink-0" />}
                <span className="text-sm text-muted-foreground">Question {i + 1}</span>
                {!qr.isCorrect && (
                  <span className="text-xs text-muted-foreground ml-auto">Correct: {questions[i]?.options?.[qr.correctAnswerIndex]}</span>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3 justify-center">
            <Link href="/lessons">
              <Button variant="outline" className="gap-2" data-testid="button-back-lessons-quiz">
                <ArrowLeft size={16} /> Back to Lessons
              </Button>
            </Link>
            <Button onClick={() => { setResult(null); setCurrentQ(0); setSelectedAnswers({}); setShowFeedback(false); }} data-testid="button-retry-quiz">
              Retry Quiz
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link href="/lessons">
        <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors" data-testid="button-back-lessons-quiz-top">
          <ArrowLeft size={16} /> Back to Lessons
        </button>
      </Link>

      {/* Quiz Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold text-foreground font-serif">{quiz.title}</h1>
          {timeLeft !== null && (
            <div className={`flex items-center gap-1.5 text-sm font-medium ${timeLeft < 30 ? "text-destructive" : "text-muted-foreground"}`} data-testid="quiz-timer">
              <Clock size={14} />
              {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Question {currentQ + 1} of {totalQ}</span>
          <Progress value={((currentQ + 1) / totalQ) * 100} className="flex-1 h-2" />
        </div>
      </div>

      {/* Question */}
      {q && (
        <div className="bg-card rounded-2xl border border-border p-6 mb-4" data-testid={`question-${currentQ}`}>
          {q.arabic && (
            <div className="text-4xl font-arabic text-foreground text-center mb-4 leading-relaxed">{q.arabic}</div>
          )}
          <h2 className="text-lg font-medium text-foreground mb-6">{q.question}</h2>

          <div className="space-y-3">
            {q.options.map((option, idx) => {
              let className = "w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all ";
              if (!showFeedback) {
                className += "border-border hover:border-primary hover:bg-primary/5 cursor-pointer";
              } else if (idx === selectedIdx) {
                const isCorrect = idx === (q as any).correctAnswerIndex;
                className += isCorrect ? "border-primary bg-primary/10 text-primary" : "border-destructive bg-destructive/10 text-destructive";
              } else if (showFeedback && idx === (q as any).correctAnswerIndex) {
                className += "border-primary/50 bg-primary/5 text-primary";
              } else {
                className += "border-border opacity-50 cursor-not-allowed";
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelect(idx)}
                  className={className}
                  disabled={showFeedback}
                  data-testid={`option-${currentQ}-${idx}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs flex-shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    {option}
                    {showFeedback && idx === selectedIdx && (
                      idx === (q as any).correctAnswerIndex
                        ? <CheckCircle size={16} className="ml-auto text-primary" />
                        : <XCircle size={16} className="ml-auto text-destructive" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {showFeedback && (
            <div className={`mt-4 p-3 rounded-lg text-sm ${selectedIdx === (q as any).correctAnswerIndex ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`} data-testid="feedback-message">
              {selectedIdx === (q as any).correctAnswerIndex ? "Correct!" : `Incorrect. The correct answer is: ${q.options[(q as any).correctAnswerIndex]}`}
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <Button variant="outline" onClick={() => { setShowFeedback(false); setCurrentQ(Math.max(0, currentQ - 1)); }} disabled={currentQ === 0} className="gap-2" data-testid="button-prev-question">
          <ArrowLeft size={16} /> Previous
        </Button>

        {isLastQuestion ? (
          <Button onClick={handleSubmit} disabled={submitQuiz.isPending || !allAnswered} className="gap-2" data-testid="button-submit-quiz">
            {submitQuiz.isPending ? "Submitting..." : "Submit Quiz"}
            <Trophy size={16} />
          </Button>
        ) : (
          <Button onClick={handleNext} disabled={!showFeedback} className="gap-2" data-testid="button-next-question">
            Next <ArrowRight size={16} />
          </Button>
        )}
      </div>
    </div>
  );
}
