import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useCreateQuiz, useGetLessons, getGetLessonsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const emptyQuestion = () => ({
  question: "",
  arabic: "",
  options: ["", "", "", ""],
  correctAnswerIndex: 0,
  orderIndex: 0,
});

export default function AdminQuizFormPage() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: lessons } = useGetLessons({});
  const createQuiz = useCreateQuiz();

  const [form, setForm] = useState({
    lessonId: 0,
    title: "",
    timeLimit: "",
  });

  const [questions, setQuestions] = useState([emptyQuestion()]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.lessonId) { toast({ title: "Please select a lesson", variant: "destructive" }); return; }

    createQuiz.mutate({
      data: {
        lessonId: form.lessonId,
        title: form.title,
        timeLimit: form.timeLimit ? Number(form.timeLimit) : null,
        questions: questions.map((q, i) => ({
          question: q.question,
          arabic: q.arabic || null,
          options: q.options.filter((o) => o.trim()),
          correctAnswerIndex: q.correctAnswerIndex,
          orderIndex: i + 1,
        })),
      },
    }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: ["getQuizzes"] });
        toast({ title: "Quiz created!" });
        setLocation("/admin");
      },
    });
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <Link href="/admin">
        <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors" data-testid="button-back-admin-quiz">
          <ArrowLeft size={16} /> Back to Admin
        </button>
      </Link>

      <h1 className="text-2xl font-bold text-foreground font-serif mb-6">New Quiz</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Quiz Details</h2>

          <div className="space-y-2">
            <Label>Lesson</Label>
            <Select value={String(form.lessonId)} onValueChange={(v) => setForm({ ...form, lessonId: Number(v) })}>
              <SelectTrigger data-testid="select-quiz-lesson"><SelectValue placeholder="Select a lesson..." /></SelectTrigger>
              <SelectContent>
                {lessons?.map((l) => <SelectItem key={l.id} value={String(l.id)}>{l.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quiz-title">Quiz Title</Label>
            <Input id="quiz-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required data-testid="input-quiz-title" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="time-limit">Time Limit (seconds, optional)</Label>
            <Input id="time-limit" type="number" value={form.timeLimit} onChange={(e) => setForm({ ...form, timeLimit: e.target.value })} placeholder="e.g. 120" data-testid="input-quiz-timelimit" />
          </div>
        </div>

        {/* Questions */}
        <div className="bg-card rounded-2xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Questions</h2>
            <Button type="button" size="sm" variant="outline" onClick={() => setQuestions([...questions, emptyQuestion()])} className="gap-2" data-testid="button-add-question">
              <Plus size={14} /> Add Question
            </Button>
          </div>

          <div className="space-y-6">
            {questions.map((q, qi) => (
              <div key={qi} className="bg-muted/30 rounded-xl p-5 space-y-4" data-testid={`question-form-${qi}`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Question {qi + 1}</span>
                  {questions.length > 1 && (
                    <button type="button" onClick={() => setQuestions(questions.filter((_, j) => j !== qi))} className="text-muted-foreground hover:text-destructive" data-testid={`button-remove-q-${qi}`}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Question Text</Label>
                  <Input value={q.question} onChange={(e) => { const nq = [...questions]; nq[qi] = { ...nq[qi], question: e.target.value }; setQuestions(nq); }} required data-testid={`input-question-text-${qi}`} />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Arabic (optional)</Label>
                  <Input className="font-arabic text-xl" value={q.arabic} onChange={(e) => { const nq = [...questions]; nq[qi] = { ...nq[qi], arabic: e.target.value }; setQuestions(nq); }} placeholder="Arabic text" data-testid={`input-question-arabic-${qi}`} />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Options (mark the correct answer)</Label>
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`correct-${qi}`}
                        checked={q.correctAnswerIndex === oi}
                        onChange={() => { const nq = [...questions]; nq[qi] = { ...nq[qi], correctAnswerIndex: oi }; setQuestions(nq); }}
                        className="w-4 h-4 text-primary"
                        data-testid={`radio-correct-${qi}-${oi}`}
                      />
                      <Input
                        value={opt}
                        onChange={(e) => { const nq = [...questions]; nq[qi].options[oi] = e.target.value; setQuestions([...nq]); }}
                        placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                        className={q.correctAnswerIndex === oi ? "border-primary" : ""}
                        data-testid={`input-option-${qi}-${oi}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit" disabled={createQuiz.isPending} data-testid="button-save-quiz">
            {createQuiz.isPending ? "Saving..." : "Create Quiz"}
          </Button>
          <Link href="/admin">
            <Button type="button" variant="outline" data-testid="button-cancel-quiz">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
