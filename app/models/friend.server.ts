import type { Friend } from "@prisma/client";
import { batch, many, one, required, statement } from "~/db.server";

export async function sendFriendRequest(fromId: string, toId: string): Promise<Friend> {
  const reverse = await one<Friend>('SELECT * FROM "Friend" WHERE fromId = ? AND toId = ?', toId, fromId);
  if (reverse) return acceptFriendRequestById(toId, fromId);
  return required<Friend>('INSERT INTO "Friend" (id, fromId, toId, status, createdAt) VALUES (?, ?, ?, ?, ?) RETURNING *',
    crypto.randomUUID(), fromId, toId, "PENDING", new Date().toISOString());
}

export async function acceptFriendRequestById(fromId: string, toId: string): Promise<Friend> {
  // Batch keeps the two reciprocal records consistent if either statement fails.
  await batch([
    statement('UPDATE "Friend" SET status = ? WHERE fromId = ? AND toId = ?', "ACCEPTED", fromId, toId),
    statement(`INSERT INTO "Friend" (id, fromId, toId, status, createdAt)
      SELECT ?, ?, ?, 'ACCEPTED', ? WHERE EXISTS (SELECT 1 FROM "Friend" WHERE fromId = ? AND toId = ? AND status = 'ACCEPTED')
      ON CONFLICT(fromId, toId) DO UPDATE SET status = 'ACCEPTED'`, crypto.randomUUID(), toId, fromId, new Date().toISOString(), fromId, toId),
  ]);
  return required<Friend>('SELECT * FROM "Friend" WHERE fromId = ? AND toId = ?', fromId, toId);
}
export const rejectFriendRequestById = (fromId: string, toId: string) => required<Friend>('DELETE FROM "Friend" WHERE fromId = ? AND toId = ? RETURNING *', fromId, toId);
export async function removeFriend(fromId: string, toId: string) {
  const result = await statement('DELETE FROM "Friend" WHERE (fromId = ? AND toId = ?) OR (fromId = ? AND toId = ?)', fromId, toId, toId, fromId).run();
  if (!result.meta.changes) throw new Error("フレンドが存在しません");
}
export const getAllFriend = (id: string) => many<Friend>('SELECT * FROM "Friend" WHERE fromId = ? AND status = ?', id, "ACCEPTED");
export const getAllFriendWithPend = (id: string) => many<Friend>('SELECT * FROM "Friend" WHERE fromId = ?', id);
export const getAllFriendRequests = (id: string) => many<Friend>('SELECT * FROM "Friend" WHERE toId = ? AND status = ?', id, "PENDING");
export const isFriend = async (userId: string, otherId: string) => Boolean(await one('SELECT id FROM "Friend" WHERE status = ? AND ((fromId = ? AND toId = ?) OR (fromId = ? AND toId = ?))', "ACCEPTED", userId, otherId, otherId, userId));
