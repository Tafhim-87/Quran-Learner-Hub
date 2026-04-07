import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useGetLesson, useGetQuizzes, useCompleteLesson, useGetMyProgress, getGetMyProgressQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Volume2, VolumeX, CheckCircle, BookOpen, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const HARAKAT = [
  { symbol: "َ", name: "Fatha", sound: "a", color: "#22c55e" },
  { symbol: "ِ", name: "Kasra", sound: "i", color: "#3b82f6" },
  { symbol: "ُ", name: "Damma", sound: "u", color: "#f97316" },
  { symbol: "ْ", name: "Sukoon", sound: "(no vowel)", color: "#8b5cf6" },
  { symbol: "ّ", name: "Shadda", sound: "(emphasis)", color: "#ec4899" },
];

function LetterCard({ content }: { content: any }) {
  const [playing, setPlaying] = useState(false);
  const [selectedHarakat, setSelectedHarakat] = useState<null | typeof HARAKAT[0]>(null);

  const handlePlay = () => {
    if (!content.audioUrl) return;
    setPlaying(true);
    const audio = new Audio(content.audioUrl);
    audio.play().catch(() => {});
    audio.onended = () => setPlaying(false);
  };

  const combinedSound = selectedHarakat
    ? `${content.transliteration ?? content.arabic}+${selectedHarakat.name} = "${content.transliteration?.charAt(0) ?? ""}${selectedHarakat.sound}"`
    : null;

  return (
    <div
      className="bg-card rounded-2xl p-6 border border-border text-center"
      style={content.tajweedColor ? { borderColor: content.tajweedColor + "60" } : {}}
      data-testid={`letter-card-${content.id}`}
    >
      <div
        className="text-6xl font-arabic mb-3 leading-none"
        style={content.tajweedColor ? { color: content.tajweedColor } : {}}
      >
        {content.arabic}
      </div>

      {content.transliteration && (
        <p className="text-sm font-medium text-muted-foreground mb-1">{content.transliteration}</p>
      )}
      {content.translation && (
        <p className="text-xs text-muted-foreground/70 mb-3">{content.translation}</p>
      )}

      {/* Harakat selector */}
      {content.contentType === "letter" && (
        <div className="mb-4">
          <p className="text-xs text-muted-foreground mb-2">Select a vowel mark:</p>
          <div className="flex justify-center gap-2 flex-wrap">
            {HARAKAT.map((h) => (
              <button
                key={h.name}
                onClick={() => setSelectedHarakat(selectedHarakat?.name === h.name ? null : h)}
                className="px-3 py-1.5 rounded-lg border text-sm font-arabic transition-all"
                style={{
                  borderColor: h.color,
                  backgroundColor: selectedHarakat?.name === h.name ? h.color + "20" : "transparent",
                  color: selectedHarakat?.name === h.name ? h.color : undefined,
                }}
                data-testid={`harakat-${h.name.toLowerCase()}`}
              >
                {content.arabic}{h.symbol}
              </button>
            ))}
          </div>
          {combinedSound && (
            <div className="mt-3 p-3 rounded-xl bg-primary/10 border border-primary/20">
              <p className="text-sm font-medium text-primary">{combinedSound}</p>
            </div>
          )}
        </div>
      )}

      {/* Audio */}
      <button
        onClick={handlePlay}
        disabled={!content.audioUrl || playing}
        className="flex items-center gap-2 mx-auto text-sm px-4 py-2 rounded-lg border border-border hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        title={content.audioUrl ? "Play audio" : "Audio coming soon"}
        data-testid={`audio-button-${content.id}`}
      >
        {content.audioUrl ? <Volume2 size={14} /> : <VolumeX size={14} />}
        {playing ? "Playing..." : content.audioUrl ? "Play" : "No Audio"}
      </button>
    </div>
  );
}

function TajweedCard({ content }: { content: any }) {
  return (
    <div
      className="bg-card rounded-2xl p-6 border-l-4"
      style={{ borderLeftColor: content.tajweedColor ?? "#22c55e" }}
      data-testid={`tajweed-card-${content.id}`}
    >
      <div className="flex items-start gap-4">
        <div
          className="text-4xl font-arabic flex-shrink-0"
          style={content.tajweedColor ? { color: content.tajweedColor } : {}}
        >
          {content.arabic}
        </div>
        <div>
          <h4 className="font-semibold text-foreground">{content.transliteration}</h4>
          <p className="text-sm text-muted-foreground mt-1">{content.translation}</p>
        </div>
      </div>
    </div>
  );
}

export default function LessonShowPage() {
  const [, params] = useRoute("/lessons/:id");
  const id = Number(params?.id);
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: lesson, isLoading } = useGetLesson(id, { query: { enabled: !!id, queryKey: ["getLesson", id] } });
  const { data: quizzes } = useGetQuizzes({ lessonId: id }, { query: { enabled: !!id, queryKey: ["getQuizzes", id] } });
  const { data: progress } = useGetMyProgress({ query: { queryKey: getGetMyProgressQueryKey() } });
  const completeLesson = useCompleteLesson();

  const isCompleted = progress?.lessonProgresses.some((p) => p.lessonId === id && p.completed) ?? false;
  const quiz = quizzes?.[0];

  const handleComplete = () => {
    completeLesson.mutate({ lessonId: id, data: {} }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetMyProgressQueryKey() });
        qc.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        toast({ title: "Lesson completed!", description: "Great work! Keep it up." });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 rounded-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!lesson) return <div className="p-6 text-muted-foreground">Lesson not found.</div>;

  const letters = lesson.contents?.filter((c) => c.contentType === "letter") ?? [];
  const harakat = lesson.contents?.filter((c) => c.contentType === "harakat") ?? [];
  const tajweed = lesson.contents?.filter((c) => c.contentType === "tajweed") ?? [];
  const text = lesson.contents?.filter((c) => c.contentType === "text" || c.contentType === "pronunciation") ?? [];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Back */}
      <Link href="/lessons">
        <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors" data-testid="button-back-lessons">
          <ArrowLeft size={16} />
          Back to Lessons
        </button>
      </Link>

      {/* Header */}
      <div className="bg-card rounded-2xl p-6 border border-border mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize mb-2 inline-block ${
              lesson.level === "beginner" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300" :
              lesson.level === "intermediate" ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300" :
              "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300"
            }`}>{lesson.level}</span>
            <h1 className="text-2xl font-bold text-foreground font-serif">{lesson.title}</h1>
            <p className="text-muted-foreground mt-2">{lesson.description}</p>
          </div>
          <div className="flex items-center gap-3">
            {isCompleted ? (
              <div className="flex items-center gap-2 text-primary text-sm font-medium" data-testid="lesson-completed-badge">
                <CheckCircle size={18} />
                Completed
              </div>
            ) : (
              <Button onClick={handleComplete} disabled={completeLesson.isPending} data-testid="button-mark-complete">
                {completeLesson.isPending ? "Saving..." : "Mark Complete"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Letters Section */}
      {letters.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <BookOpen size={18} className="text-primary" />
            Arabic Letters
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {letters.map((c) => <LetterCard key={c.id} content={c} />)}
          </div>
        </div>
      )}

      {/* Harakat Section */}
      {harakat.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Vowel Marks (Harakat)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {harakat.map((c) => <LetterCard key={c.id} content={c} />)}
          </div>
        </div>
      )}

      {/* Tajweed Section */}
      {tajweed.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Tajweed Rules</h2>
          <div className="space-y-3">
            {tajweed.map((c) => <TajweedCard key={c.id} content={c} />)}
          </div>
        </div>
      )}

      {/* Text/Notes */}
      {text.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-4">Notes</h2>
          <div className="space-y-3">
            {text.map((c) => (
              <div key={c.id} className="bg-muted/50 rounded-xl p-4 text-sm text-muted-foreground">
                {c.arabic && <span className="font-arabic text-lg text-foreground mr-3">{c.arabic}</span>}
                {c.translation}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quiz CTA */}
      {quiz && (
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 mt-4">
          <h3 className="font-semibold text-foreground mb-2">Ready to test yourself?</h3>
          <p className="text-sm text-muted-foreground mb-4">Take the quiz for this lesson to reinforce what you learned.</p>
          <Link href={`/quiz/${quiz.id}`}>
            <Button className="gap-2" data-testid="button-take-quiz">
              Take Quiz
              <ChevronRight size={16} />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
