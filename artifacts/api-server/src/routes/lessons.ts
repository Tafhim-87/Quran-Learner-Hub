import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, lessonsTable, lessonContentsTable } from "@workspace/db";
import {
  GetLessonsQueryParams,
  CreateLessonBody,
  GetLessonParams,
  UpdateLessonParams,
  UpdateLessonBody,
  DeleteLessonParams,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/lessons", async (req, res): Promise<void> => {
  const params = GetLessonsQueryParams.safeParse(req.query);
  let query = db.select().from(lessonsTable).$dynamic();

  if (params.success && params.data.level) {
    query = query.where(eq(lessonsTable.level, params.data.level));
  }

  const lessons = await query.orderBy(asc(lessonsTable.orderIndex));
  res.json(lessons);
});

router.post("/lessons", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateLessonBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { contents, ...lessonData } = parsed.data;

  const [lesson] = await db
    .insert(lessonsTable)
    .values({
      ...lessonData,
      isPublished: lessonData.isPublished ?? false,
    })
    .returning();

  if (contents && contents.length > 0) {
    await db.insert(lessonContentsTable).values(
      contents.map((c) => ({ ...c, lessonId: lesson.id })),
    );
  }

  res.status(201).json(lesson);
});

router.get("/lessons/:id", async (req, res): Promise<void> => {
  const params = GetLessonParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [lesson] = await db.select().from(lessonsTable).where(eq(lessonsTable.id, params.data.id));
  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }

  const contents = await db
    .select()
    .from(lessonContentsTable)
    .where(eq(lessonContentsTable.lessonId, lesson.id))
    .orderBy(asc(lessonContentsTable.orderIndex));

  res.json({ ...lesson, contents });
});

router.patch("/lessons/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateLessonParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLessonBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [lesson] = await db
    .update(lessonsTable)
    .set(parsed.data)
    .where(eq(lessonsTable.id, params.data.id))
    .returning();

  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }

  res.json(lesson);
});

router.delete("/lessons/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteLessonParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [lesson] = await db.delete(lessonsTable).where(eq(lessonsTable.id, params.data.id)).returning();
  if (!lesson) {
    res.status(404).json({ error: "Lesson not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
