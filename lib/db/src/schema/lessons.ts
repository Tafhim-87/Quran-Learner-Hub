import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const lessonsTable = pgTable("lessons", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  level: text("level").notNull().default("beginner"),
  category: text("category").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  estimatedMinutes: integer("estimated_minutes").notNull().default(15),
  isPublished: boolean("is_published").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const lessonContentsTable = pgTable("lesson_contents", {
  id: serial("id").primaryKey(),
  lessonId: integer("lesson_id").notNull().references(() => lessonsTable.id, { onDelete: "cascade" }),
  contentType: text("content_type").notNull().default("text"),
  arabic: text("arabic"),
  transliteration: text("transliteration"),
  translation: text("translation"),
  audioUrl: text("audio_url"),
  tajweedColor: text("tajweed_color"),
  orderIndex: integer("order_index").notNull().default(0),
  metadata: text("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertLessonSchema = createInsertSchema(lessonsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLessonContentSchema = createInsertSchema(lessonContentsTable).omit({ id: true, createdAt: true });
export type InsertLesson = z.infer<typeof insertLessonSchema>;
export type InsertLessonContent = z.infer<typeof insertLessonContentSchema>;
export type Lesson = typeof lessonsTable.$inferSelect;
export type LessonContent = typeof lessonContentsTable.$inferSelect;
