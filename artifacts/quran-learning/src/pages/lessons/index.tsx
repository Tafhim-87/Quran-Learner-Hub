import { useState } from "react";
import { Link } from "wouter";
import { useGetLessons, useGetMyProgress, useToggleBookmark, getGetMyProgressQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Bookmark, BookmarkCheck, Clock, CheckCircle, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const levelColors: Record<string, string> = {
  beginner: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300",
  intermediate: "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300",
  advanced: "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300",
};

const levels = ["all", "beginner", "intermediate", "advanced"];

export default function LessonsPage() {
  const [activeLevel, setActiveLevel] = useState("all");
  const qc = useQueryClient();

  const { data: lessons, isLoading } = useGetLessons(
    activeLevel !== "all" ? { level: activeLevel as any } : {},
    {
      query: {
        queryKey: ["getLessons", activeLevel],
      },
    },
  );

  const { data: progress } = useGetMyProgress({ query: { queryKey: getGetMyProgressQueryKey() } });
  const toggleBookmark = useToggleBookmark();

  const completedIds = new Set(progress?.lessonProgresses.filter((p) => p.completed).map((p) => p.lessonId) ?? []);
  const bookmarkedIds = new Set(progress?.bookmarkedLessonIds ?? []);

  const handleBookmark = (lessonId: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark.mutate({ lessonId }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getGetMyProgressQueryKey() }),
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="flex gap-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-9 w-24 rounded-full" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground font-serif">Lessons</h1>
        <p className="text-muted-foreground text-sm mt-1">Your structured Quran learning curriculum</p>
      </div>

      {/* Level Filter */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {levels.map((level) => (
          <button
            key={level}
            onClick={() => setActiveLevel(level)}
            data-testid={`filter-${level}`}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all capitalize ${
              activeLevel === level
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {level === "all" ? "All Levels" : level}
          </button>
        ))}
      </div>

      {/* Lessons Grid */}
      {!lessons || lessons.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <BookOpen size={40} className="mx-auto mb-3 opacity-40" />
          <p>No lessons found for this level.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lessons.map((lesson) => {
            const isCompleted = completedIds.has(lesson.id);
            const isBookmarked = bookmarkedIds.has(lesson.id);

            return (
              <Link href={`/lessons/${lesson.id}`} key={lesson.id}>
                <div
                  className="bg-card rounded-2xl p-5 border border-border hover:border-primary/30 hover:shadow-md transition-all cursor-pointer group"
                  data-testid={`lesson-card-${lesson.id}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${levelColors[lesson.level]}`}>
                      {lesson.level}
                    </span>
                    <div className="flex items-center gap-2">
                      {isCompleted && <CheckCircle size={16} className="text-primary" />}
                      <button
                        onClick={(e) => handleBookmark(lesson.id, e)}
                        className="text-muted-foreground hover:text-primary transition-colors"
                        data-testid={`bookmark-${lesson.id}`}
                        aria-label={isBookmarked ? "Remove bookmark" : "Add bookmark"}
                      >
                        {isBookmarked ? <BookmarkCheck size={16} className="text-primary" /> : <Bookmark size={16} />}
                      </button>
                    </div>
                  </div>

                  <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">{lesson.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{lesson.description}</p>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock size={12} />
                      {lesson.estimatedMinutes} min
                    </div>
                    <ChevronRight size={14} className="group-hover:text-primary transition-colors" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
