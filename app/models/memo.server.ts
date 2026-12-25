import type { Memo } from "@prisma/client";
import { many, one, required } from "~/db.server";

export const getAllMemos = () => many<Memo>('SELECT * FROM "Memo"');
export const getMemosByUser = (id: string) => many<Memo>('SELECT * FROM "Memo" WHERE createdById = ?', id);
export const getUsersMemo = (id: string) => many<Memo>('SELECT * FROM "Memo" WHERE createdById = ? AND groupId IS NULL', id);
export const getNotCompletedUsersMemo = (id: string) => many<Memo>('SELECT * FROM "Memo" WHERE createdById = ? AND groupId IS NULL AND completed = 0', id);
export const getMemosByGroup = (id: string) => many<Memo>('SELECT * FROM "Memo" WHERE groupId = ?', id);
export const getNotCompletedMemosByGroup = (id: string) => many<Memo>('SELECT * FROM "Memo" WHERE groupId = ? AND completed = 0', id);
export const getMemoById = (id: string) => one<Memo>('SELECT * FROM "Memo" WHERE id = ?', id);

export async function createMemo(data: {
  title: string; content: string; place: string; createdById: string; groupId?: string;
  latitude?: number; longitude?: number; color: string;
}): Promise<Memo> {
  const now = new Date().toISOString();
  return required<Memo>(`INSERT INTO "Memo" (id, title, content, place, createdById, groupId, latitude, longitude, color, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, (SELECT id FROM "Group" WHERE id = ?), ?, ?, ?, ?, ?) RETURNING *`,
    crypto.randomUUID(), data.title, data.content, data.place, data.createdById, data.groupId ?? null,
    data.latitude ?? null, data.longitude ?? null, data.color, now, now);
}

export const deleteMemo = (id: string) => required<Memo>('DELETE FROM "Memo" WHERE id = ? RETURNING *', id);

export function updateMemo(id: string, data: { content?: string; completed?: boolean; latitude?: number; longitude?: number }) {
  const fields = Object.entries(data).filter(([, value]) => value !== undefined);
  return required<Memo>(`UPDATE "Memo" SET ${fields.map(([name]) => `"${name}" = ?, `).join("")}updatedAt = ? WHERE id = ? RETURNING *`,
    ...fields.map(([, value]) => value as string | number | boolean), new Date().toISOString(), id);
}

export const getCompletedMemosByUser = (id: string) => many<Memo>('SELECT * FROM "Memo" WHERE createdById = ? AND completed = 1', id);
export const completeMemo = (id: string) => updateMemo(id, { completed: true });
export const uncompleteMemo = (id: string) => updateMemo(id, { completed: false });
