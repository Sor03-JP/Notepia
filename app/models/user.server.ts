import type { Password, User } from "@prisma/client";
import bcrypt from "bcryptjs";
import { batch, many, one, required, statement } from "~/db.server";
import { hashPassword, verifyPassword } from "~/utils/password.server";
export type { User } from "@prisma/client";

export const getUserById = (id: string) => one<User>('SELECT * FROM "User" WHERE id = ?', id);
export const getUserByEmail = (email: string) => one<User>('SELECT * FROM "User" WHERE email = ?', email);
export const getUserByUuid = (uuid: string) => one<User>('SELECT * FROM "User" WHERE uuid = ?', uuid);

export async function createUser(email: string, password: string, uuid: string) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const hash = await hashPassword(password);
  await batch([
    statement('INSERT INTO "User" (id, email, uuid, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)', id, email, uuid, now, now),
    statement('INSERT INTO "Password" (userId, hash) VALUES (?, ?)', id, hash),
  ]);
  return required<User>('SELECT * FROM "User" WHERE id = ?', id);
}

function updateUser(id: string, field: "avatar" | "name" | "theme" | "bar" | "tutorial" | "map", value: string) {
  return required<User>(`UPDATE "User" SET "${field}" = ?, updatedAt = ? WHERE id = ? RETURNING *`, value, new Date().toISOString(), id);
}
export const updateUserAvatar = (id: string, avatar: string) => updateUser(id, "avatar", avatar);
export const updateUserName = (id: string, username: string) => updateUser(id, "name", username);
export const updateUserTheme = (id: string, theme: string) => updateUser(id, "theme", theme);
export const updateUserBar = (id: string, bar: string) => updateUser(id, "bar", bar);
export const updateUserTutorial = (id: string, tutorial: string) => updateUser(id, "tutorial", tutorial);
export const updateUserMap = (id: string, map: string) => updateUser(id, "map", map);
export const getUserTheme = async (id: string) => (await getUserById(id))?.theme ?? null;
export const getUserBar = async (id: string) => (await getUserById(id))?.bar ?? null;
export const getUserTutorial = async (id: string) => (await getUserById(id))?.tutorial ?? null;
export const getUserMap = async (id: string) => (await getUserById(id))?.map ?? null;
export const deleteUserByEmail = (email: string) => required<User>('DELETE FROM "User" WHERE email = ? RETURNING *', email);

export async function verifyLogin(email: string, password: Password["hash"]) {
  const row = await one<User & { hash: string }>('SELECT u.*, p.hash FROM "User" u JOIN "Password" p ON p.userId = u.id WHERE u.email = ?', email);
  if (!row) return null;
  const { hash, ...user } = row;
  if (hash.startsWith("$2")) {
    if (!await bcrypt.compare(password, hash)) return null;
    await statement('UPDATE "Password" SET hash = ? WHERE userId = ?', await hashPassword(password), user.id).run();
  } else if (!await verifyPassword(password, hash)) return null;
  return user;
}

export function searchUsersByUuid(query: string) {
  return many<User>('SELECT * FROM "User" WHERE instr(lower(uuid), lower(?)) > 0 LIMIT 5', query);
}
