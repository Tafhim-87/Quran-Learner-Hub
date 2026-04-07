import { getAuth } from "@clerk/express";
import { type Request, type Response, type NextFunction } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).userId = userId;
  next();
}

export function getUserId(req: Request): string {
  return (req as any).userId as string;
}

export async function getOrCreateUser(userId: string, displayName: string, email: string) {
  const existing = await db.select().from(usersTable).where(eq(usersTable.userId, userId)).limit(1);
  if (existing.length > 0) {
    return existing[0];
  }
  const [user] = await db.insert(usersTable).values({ userId, displayName, email, role: "student" }).returning();
  return user;
}
