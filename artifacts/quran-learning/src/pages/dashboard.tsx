import { Link } from "wouter";
import { useGetDashboardSummary, useGetStreak } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { BookOpen, Flame, Trophy, ArrowRight, CheckCircle, Clock } from "lucide-react";
import { format } from "date-fns";

function StreakDisplay({ streak }: { streak: number }) {
  return (
    <div className="flex items-center gap-2 text-orange-500">
      <Flame size={20} fill="currentColor" />
      <span className="text-2xl font-bold">{streak}</span>
      <span className="text-sm text-muted-foreground">day streak</span>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, sub }: { label: string; value: string | number; icon: any; sub?: string }) {
  return (
    <div className="bg-card rounded-2xl p-5 border border-border" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
          <Icon size={18} className="text-primary" />
        </div>
      </div>
      <div className="text-2xl font-bold text-foreground">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{label}</div>
      {sub && <div className="text-xs text-muted-foreground/70 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const { data: dashboard, isLoading } = useGetDashboardSummary();
  const { data: streak } = useGetStreak();

  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  const d = dashboard;
  const completionPct = d?.completionPercentage ?? 0;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-serif">Your Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Track your Quran learning progress</p>
        </div>
        {streak && <StreakDisplay streak={streak.currentStreak} />}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Lessons Completed" value={d?.totalLessonsCompleted ?? 0} icon={CheckCircle} sub={`of ${d?.totalLessons ?? 0} total`} />
        <StatCard label="Current Streak" value={`${d?.currentStreak ?? 0}d`} icon={Flame} />
        <StatCard label="Avg Quiz Score" value={d?.averageScore ? `${d.averageScore}%` : "–"} icon={Trophy} />
        <StatCard label="Completion" value={`${Math.round(completionPct)}%`} icon={BookOpen} />
      </div>

      {/* Overall Progress */}
      <div className="bg-card rounded-2xl p-6 border border-border mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-foreground">Overall Progress</h2>
          <span className="text-sm text-muted-foreground">{d?.totalLessonsCompleted}/{d?.totalLessons} lessons</span>
        </div>
        <Progress value={completionPct} className="h-3 mb-4" />

        <div className="grid grid-cols-3 gap-4 mt-4">
          {d?.levelProgress.map((lp) => (
            <div key={lp.level} className="text-center">
              <div className="text-sm font-medium text-foreground capitalize mb-1">{lp.level}</div>
              <div className="text-xs text-muted-foreground">{lp.completed}/{lp.total}</div>
              <Progress value={lp.total > 0 ? (lp.completed / lp.total) * 100 : 0} className="h-1.5 mt-1.5" />
            </div>
          ))}
        </div>
      </div>

      {/* Continue & Recent */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Continue Learning */}
        <div className="bg-card rounded-2xl p-6 border border-border">
          <h2 className="font-semibold text-foreground mb-4">Continue Learning</h2>
          {d?.lastLessonId ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{d.lastLessonTitle}</p>
              <Link href={`/lessons/${d.lastLessonId}`}>
                <Button className="gap-2 w-full" data-testid="button-continue-lesson">
                  Continue Lesson
                  <ArrowRight size={16} />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Start your first lesson to begin your journey</p>
              <Link href="/lessons">
                <Button className="gap-2 w-full" data-testid="button-browse-lessons">
                  Browse Lessons
                  <ArrowRight size={16} />
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-card rounded-2xl p-6 border border-border">
          <h2 className="font-semibold text-foreground mb-4">Recent Activity</h2>
          {d?.recentActivity && d.recentActivity.length > 0 ? (
            <div className="space-y-3">
              {d.recentActivity.slice(0, 4).map((activity) => (
                <Link href={`/lessons/${activity.lessonId}`} key={activity.lessonId}>
                  <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer" data-testid={`activity-item-${activity.lessonId}`}>
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <CheckCircle size={14} className="text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{activity.lessonTitle}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(activity.completedAt), "MMM d")}</p>
                    </div>
                    {activity.score != null && (
                      <span className="text-xs font-medium text-primary">{activity.score}%</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No activity yet. Complete a lesson to see it here.</p>
          )}
        </div>
      </div>
    </div>
  );
}
