import { Router, type IRouter } from "express";
import { eq, and, desc, count, avg, sql } from "drizzle-orm";
import {
  db,
  lessonProgressTable,
  bookmarksTable,
  userStreaksTable,
  lessonsTable,
  quizAttemptsTable,
} from "@workspace/db";
import {
  CompleteLessonParams,
  CompleteLessonBody,
  ToggleBookmarkParams,
} from "@workspace/api-zod";
import { requireAuth, getUserId, getOrCreateUser } from "../lib/auth";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();

async function ensureUserExists(userId: string, req: any) {
  const auth = getAuth(req);
  const displayName = (auth as any)?.sessionClaims?.name || (auth as any)?.sessionClaims?.firstName || "Student";
  const email = (auth as any)?.sessionClaims?.email || "";
  await getOrCreateUser(userId, displayName as string, email as string);
}

async function updateStreak(userId: string) {
  const existing = await db.select().from(userStreaksTable).where(eq(userStreaksTable.userId, userId)).limit(1);
  const now = new Date();

  if (existing.length === 0) {
    await db.insert(userStreaksTable).values({
      userId,
      currentStreak: 1,
      longestStreak: 1,
      lastActivityAt: now,
    });
    return;
  }

  const streak = existing[0];
  const lastActivity = streak.lastActivityAt;
  let newCurrent = streak.currentStreak;

  if (lastActivity) {
    const diffMs = now.getTime() - lastActivity.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    if (diffDays < 1) {
      return;
    } else if (diffDays < 2) {
      newCurrent = streak.currentStreak + 1;
    } else {
      newCurrent = 1;
    }
  } else {
    newCurrent = 1;
  }

  await db
    .update(userStreaksTable)
    .set({
      currentStreak: newCurrent,
      longestStreak: Math.max(newCurrent, streak.longestStreak),
      lastActivityAt: now,
    })
    .where(eq(userStreaksTable.userId, userId));
}

router.get("/progress", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  await ensureUserExists(userId, req);

  const progresses = await db
    .select()
    .from(lessonProgressTable)
    .where(eq(lessonProgressTable.userId, userId));

  const bookmarks = await db
    .select()
    .from(bookmarksTable)
    .where(eq(bookmarksTable.userId, userId));

  const streakData = await db
    .select()
    .from(userStreaksTable)
    .where(eq(userStreaksTable.userId, userId))
    .limit(1);

  const quizAttempts = await db
    .select()
    .from(quizAttemptsTable)
    .where(eq(quizAttemptsTable.userId, userId));

  const totalLessonsCompleted = progresses.filter((p) => p.completed).length;
  const totalQuizzesTaken = quizAttempts.length;
  const averageScore =
    quizAttempts.length > 0
      ? quizAttempts.reduce((sum, a) => sum + a.score, 0) / quizAttempts.length
      : 0;

  const streak = streakData[0];

  res.json({
    userId,
    totalLessonsCompleted,
    totalQuizzesTaken,
    averageScore: Math.round(averageScore * 10) / 10,
    currentStreak: streak?.currentStreak ?? 0,
    longestStreak: streak?.longestStreak ?? 0,
    lastActivityAt: streak?.lastActivityAt ?? null,
    lessonProgresses: progresses,
    bookmarkedLessonIds: bookmarks.map((b) => b.lessonId),
  });
});

router.post("/progress/lesson/:lessonId", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  await ensureUserExists(userId, req);

  const params = CompleteLessonParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CompleteLessonBody.safeParse(req.body);
  const score = parsed.success ? parsed.data.score : null;

  const existing = await db
    .select()
    .from(lessonProgressTable)
    .where(
      and(
        eq(lessonProgressTable.userId, userId),
        eq(lessonProgressTable.lessonId, params.data.lessonId),
      ),
    )
    .limit(1);

  let progress;
  if (existing.length > 0) {
    const [updated] = await db
      .update(lessonProgressTable)
      .set({
        completed: true,
        score: score ?? existing[0].score,
        completedAt: new Date(),
      })
      .where(eq(lessonProgressTable.id, existing[0].id))
      .returning();
    progress = updated;
  } else {
    const [inserted] = await db
      .insert(lessonProgressTable)
      .values({
        userId,
        lessonId: params.data.lessonId,
        completed: true,
        score: score ?? null,
        completedAt: new Date(),
      })
      .returning();
    progress = inserted;
  }

  await updateStreak(userId);

  res.json(progress);
});

router.post("/progress/bookmark/:lessonId", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  await ensureUserExists(userId, req);

  const params = ToggleBookmarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const lessonId = params.data.lessonId;
  const existing = await db
    .select()
    .from(bookmarksTable)
    .where(and(eq(bookmarksTable.userId, userId), eq(bookmarksTable.lessonId, lessonId)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(bookmarksTable).where(eq(bookmarksTable.id, existing[0].id));
    res.json({ bookmarked: false, lessonId });
  } else {
    await db.insert(bookmarksTable).values({ userId, lessonId });
    res.json({ bookmarked: true, lessonId });
  }
});

router.get("/progress/streak", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const streakData = await db
    .select()
    .from(userStreaksTable)
    .where(eq(userStreaksTable.userId, userId))
    .limit(1);

  const streak = streakData[0];
  const now = new Date();
  let todayCompleted = false;

  if (streak?.lastActivityAt) {
    const diffMs = now.getTime() - streak.lastActivityAt.getTime();
    todayCompleted = diffMs < 1000 * 60 * 60 * 24;
  }

  res.json({
    currentStreak: streak?.currentStreak ?? 0,
    longestStreak: streak?.longestStreak ?? 0,
    lastActivityAt: streak?.lastActivityAt ?? null,
    todayCompleted,
  });
});

router.get("/progress/dashboard", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  await ensureUserExists(userId, req);

  const [allLessons, progresses, streakData, quizAttempts] = await Promise.all([
    db.select().from(lessonsTable).where(eq(lessonsTable.isPublished, true)),
    db.select().from(lessonProgressTable).where(eq(lessonProgressTable.userId, userId)),
    db.select().from(userStreaksTable).where(eq(userStreaksTable.userId, userId)).limit(1),
    db.select().from(quizAttemptsTable).where(eq(quizAttemptsTable.userId, userId)),
  ]);

  const completedLessonIds = new Set(progresses.filter((p) => p.completed).map((p) => p.lessonId));
  const totalLessonsCompleted = completedLessonIds.size;
  const totalLessons = allLessons.length;
  const completionPercentage = totalLessons > 0 ? (totalLessonsCompleted / totalLessons) * 100 : 0;
  const currentStreak = streakData[0]?.currentStreak ?? 0;
  const averageScore =
    quizAttempts.length > 0
      ? quizAttempts.reduce((sum, a) => sum + a.score, 0) / quizAttempts.length
      : 0;

  const completedProgresses = progresses
    .filter((p) => p.completed && p.completedAt)
    .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime());

  const lastProgress = completedProgresses[0];
  const lastLesson = lastProgress ? allLessons.find((l) => l.id === lastProgress.lessonId) : null;

  const recentActivity = completedProgresses.slice(0, 5).map((p) => {
    const lesson = allLessons.find((l) => l.id === p.lessonId);
    return {
      lessonId: p.lessonId,
      lessonTitle: lesson?.title ?? "Unknown Lesson",
      completedAt: p.completedAt!,
      score: p.score,
    };
  });

  const levels = ["beginner", "intermediate", "advanced"];
  const levelProgress = levels.map((level) => {
    const levelLessons = allLessons.filter((l) => l.level === level);
    const completedInLevel = levelLessons.filter((l) => completedLessonIds.has(l.id)).length;
    return { level, completed: completedInLevel, total: levelLessons.length };
  });

  res.json({
    totalLessonsCompleted,
    totalLessons,
    completionPercentage: Math.round(completionPercentage * 10) / 10,
    currentStreak,
    averageScore: Math.round(averageScore * 10) / 10,
    lastLessonId: lastLesson?.id ?? null,
    lastLessonTitle: lastLesson?.title ?? null,
    recentActivity,
    levelProgress,
  });
});

export default router;
