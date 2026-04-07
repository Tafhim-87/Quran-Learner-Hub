import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, lessonProgressTable, quizAttemptsTable, userStreaksTable } from "@workspace/db";
import { UpdateMeBody } from "@workspace/api-zod";
import { requireAuth, getUserId, getOrCreateUser } from "../lib/auth";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();

router.get("/users/me", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const auth = getAuth(req);
  const displayName = (auth as any)?.sessionClaims?.name || (auth as any)?.sessionClaims?.firstName || "Student";
  const email = (auth as any)?.sessionClaims?.email || "";

  const user = await getOrCreateUser(userId, displayName as string, email as string);
  res.json(user);
});

router.patch("/users/me", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.userId, userId))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(user);
});

router.get("/users/admin/students", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const [currentUser] = await db.select().from(usersTable).where(eq(usersTable.userId, userId));

  if (!currentUser || currentUser.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));

  const studentsWithProgress = await Promise.all(
    students.map(async (student) => {
      const progresses = await db
        .select()
        .from(lessonProgressTable)
        .where(eq(lessonProgressTable.userId, student.userId));

      const quizAttempts = await db
        .select()
        .from(quizAttemptsTable)
        .where(eq(quizAttemptsTable.userId, student.userId));

      const streakData = await db
        .select()
        .from(userStreaksTable)
        .where(eq(userStreaksTable.userId, student.userId))
        .limit(1);

      const lessonsCompleted = progresses.filter((p) => p.completed).length;
      const averageScore =
        quizAttempts.length > 0
          ? quizAttempts.reduce((sum, a) => sum + a.score, 0) / quizAttempts.length
          : 0;
      const currentStreak = streakData[0]?.currentStreak ?? 0;
      const lastActivityAt = streakData[0]?.lastActivityAt ?? null;

      return {
        userId: student.userId,
        displayName: student.displayName,
        email: student.email,
        lessonsCompleted,
        averageScore: Math.round(averageScore * 10) / 10,
        currentStreak,
        lastActivityAt,
      };
    }),
  );

  res.json(studentsWithProgress);
});

export default router;
