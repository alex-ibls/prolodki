import { createHash, randomBytes } from "crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

const TTL_MS = 60 * 60 * 1000;

export function createPasswordResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, digest: digestToken(token), expiresAt: new Date(Date.now() + TTL_MS) };
}

export function digestToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function findResetUser(token: string) {
  if (!token) return null;
  return db.query.users.findFirst({
    where: and(eq(users.passwordResetToken, digestToken(token)), gt(users.passwordResetExpiresAt, new Date())),
  });
}
