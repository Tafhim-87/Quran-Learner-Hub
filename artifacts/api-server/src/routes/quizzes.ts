import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, quizzesTable, quizQuestionsTable, quizAttemptsTable, lessonProgressTable } from "@workspace/db";
import {
  GetQuizzesQueryParams,
  CreateQuizBody,
  GetQuizParams,
  DeleteQuizParams,
  SubmitQuizParams,
  SubmitQuizBody,
} from "@workspace/api-zod";
import { requireAuth, getUserId, getOrCreateUser } from "../lib/auth";
import { getAuth } from "@clerk/express";

const router: IRouter = Router();

router.get("/quizzes", async (req, res): Promise<void> => {
  const params = GetQuizzesQueryParams.safeParse(req.query);
  let quizzes;

  if (params.success && params.data.lessonId) {
    quizzes = await db.select().from(quizzesTable).where(eq(quizzesTable.lessonId, params.data.lessonId));
  } else {
    quizzes = await db.select().from(quizzesTable);
  }

  const quizzesWithCount = await Promise.all(
    quizzes.map(async (quiz) => {
      const questions = await db
        .select()
        .from(quizQuestionsTable)
        .where(eq(quizQuestionsTable.quizId, quiz.id));
      return { ...quiz, questionCount: questions.length };
    }),
  );

  res.json(quizzesWithCount);
});

router.post("/quizzes", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateQuizBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { questions, ...quizData } = parsed.data;

  const [quiz] = await db.insert(quizzesTable).values(quizData).returning();

  if (questions && questions.length > 0) {
    await db.insert(quizQuestionsTable).values(
      questions.map((q) => ({ ...q, quizId: quiz.id })),
    );
  }

  res.status(201).json({ ...quiz, questionCount: questions?.length ?? 0 });
});

router.get("/quizzes/:id", async (req, res): Promise<void> => {
  const params = GetQuizParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.id, params.data.id));
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }

  const questions = await db
    .select({
      id: quizQuestionsTable.id,
      quizId: quizQuestionsTable.quizId,
      question: quizQuestionsTable.question,
      arabic: quizQuestionsTable.arabic,
      options: quizQuestionsTable.options,
      orderIndex: quizQuestionsTable.orderIndex,
    })
    .from(quizQuestionsTable)
    .where(eq(quizQuestionsTable.quizId, quiz.id))
    .orderBy(asc(quizQuestionsTable.orderIndex));

  res.json({ ...quiz, questionCount: questions.length, questions });
});

router.delete("/quizzes/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteQuizParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [quiz] = await db.delete(quizzesTable).where(eq(quizzesTable.id, params.data.id)).returning();
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/quizzes/:id/submit", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const auth = getAuth(req);
  const displayName = (auth as any)?.sessionClaims?.name || (auth as any)?.sessionClaims?.firstName || "Student";
  const email = (auth as any)?.sessionClaims?.email || "";
  await getOrCreateUser(userId, displayName as string, email as string);

  const params = SubmitQuizParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = SubmitQuizBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [quiz] = await db.select().from(quizzesTable).where(eq(quizzesTable.id, params.data.id));
  if (!quiz) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }

  const questions = await db
    .select()
    .from(quizQuestionsTable)
    .where(eq(quizQuestionsTable.quizId, quiz.id))
    .orderBy(asc(quizQuestionsTable.orderIndex));

  const answers = parsed.data.answers;
  const questionResults = questions.map((q, i) => {
    const selectedAnswerIndex = answers[i] ?? -1;
    const isCorrect = selectedAnswerIndex === q.correctAnswerIndex;
    return {
      questionId: q.id,
      selectedAnswerIndex,
      correctAnswerIndex: q.correctAnswerIndex,
      isCorrect,
    };
  });

  const correctAnswers = questionResults.filter((r) => r.isCorrect).length;
  const totalQuestions = questions.length;
  const percentage = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
  const score = Math.round(percentage);
  const passed = percentage >= 60;

  await db.insert(quizAttemptsTable).values({
    userId,
    quizId: quiz.id,
    score,
    totalQuestions,
    correctAnswers,
    passed,
    completedAt: new Date(),
  });

  res.json({ score, totalQuestions, correctAnswers, percentage, passed, questionResults });
});

export default router;
