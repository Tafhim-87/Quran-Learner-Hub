import { useState } from "react";
import { useUser } from "@clerk/react";
import { useGetMe, useUpdateMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useGetMyProgress, useGetStreak } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Flame, CheckCircle, Trophy, User, BookOpen } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ProfilePage() {
  const { user } = useUser();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: me, isLoading: meLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const { data: progress } = useGetMyProgress();
  const { data: streak } = useGetStreak();
  const updateMe = useUpdateMe();

  const [editName, setEditName] = useState(false);
  const [displayName, setDisplayName] = useState("");

  const handleEditName = () => {
    setDisplayName(me?.displayName ?? "");
    setEditName(true);
  };

  const handleSaveName = () => {
    updateMe.mutate({ data: { displayName } }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setEditName(false);
        toast({ title: "Profile updated!" });
      },
    });
  };

  if (meLoading) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 rounded-2xl" />
        <div className="grid grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground font-serif mb-6">My Profile</h1>

      {/* Profile Card */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold flex-shrink-0">
            {user?.firstName?.[0] ?? "S"}
          </div>
          <div className="flex-1 min-w-0">
            {editName ? (
              <div className="space-y-2">
                <Label htmlFor="display-name">Display Name</Label>
                <Input
                  id="display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="max-w-xs"
                  data-testid="input-display-name"
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSaveName} disabled={updateMe.isPending} data-testid="button-save-name">Save</Button>
                  <Button size="sm" variant="outline" onClick={() => setEditName(false)} data-testid="button-cancel-name">Cancel</Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-foreground" data-testid="text-display-name">{me?.displayName}</h2>
                  <Button size="sm" variant="ghost" onClick={handleEditName} data-testid="button-edit-name">Edit</Button>
                </div>
                <p className="text-sm text-muted-foreground" data-testid="text-email">{me?.email}</p>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full mt-1 inline-block ${me?.role === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                  {me?.role}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card rounded-2xl border border-border p-5" data-testid="stat-streak">
          <div className="flex items-center gap-2 mb-2">
            <Flame size={20} className="text-orange-500" fill="currentColor" />
            <span className="text-sm text-muted-foreground">Current Streak</span>
          </div>
          <div className="text-3xl font-bold text-foreground">{streak?.currentStreak ?? 0}</div>
          <div className="text-xs text-muted-foreground mt-1">Longest: {streak?.longestStreak ?? 0} days</div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5" data-testid="stat-completed">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle size={20} className="text-primary" />
            <span className="text-sm text-muted-foreground">Lessons Completed</span>
          </div>
          <div className="text-3xl font-bold text-foreground">{progress?.totalLessonsCompleted ?? 0}</div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5" data-testid="stat-quizzes">
          <div className="flex items-center gap-2 mb-2">
            <Trophy size={20} className="text-amber-500" />
            <span className="text-sm text-muted-foreground">Quizzes Taken</span>
          </div>
          <div className="text-3xl font-bold text-foreground">{progress?.totalQuizzesTaken ?? 0}</div>
          <div className="text-xs text-muted-foreground mt-1">Avg score: {progress?.averageScore ?? 0}%</div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5" data-testid="stat-bookmarks">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen size={20} className="text-blue-500" />
            <span className="text-sm text-muted-foreground">Bookmarked</span>
          </div>
          <div className="text-3xl font-bold text-foreground">{progress?.bookmarkedLessonIds?.length ?? 0}</div>
          <div className="text-xs text-muted-foreground mt-1">lessons saved</div>
        </div>
      </div>

      {/* Member since */}
      {me?.createdAt && (
        <p className="text-xs text-muted-foreground text-center mt-6">
          Member since {new Date(me.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </p>
      )}
    </div>
  );
}
