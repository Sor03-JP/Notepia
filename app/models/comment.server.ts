import type { Comment, User } from "@prisma/client";
import { many, one, required } from "~/db.server";
import { getUserById } from "./user.server";

export const getCommentById = (id: string) => one<Comment>('SELECT * FROM "Comment" WHERE id = ?', id);

export async function createComment(memoId: string, authorId: string, content: string): Promise<Comment & { author: User }> {
  const colors = ["#ffffff", "#ffcccc", "#ffe8cc", "#ffffcc", "#ccffcc", "#ccffff", "#ccccff", "#f3f3f3"];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const comment = await required<Comment>('INSERT INTO "Comment" (id, memoId, authorId, content, color, createdAt) VALUES (?, ?, ?, ?, ?, ?) RETURNING *',
    crypto.randomUUID(), memoId, authorId, content, color, new Date().toISOString());
  const author = await getUserById(authorId);
  if (!author) throw new Error("Author not found");
  return { ...comment, author };
}

export async function getCommentsByMemo(memoId: string): Promise<(Comment & { author: User })[]> {
  const comments = await many<Comment>('SELECT * FROM "Comment" WHERE memoId = ? ORDER BY createdAt ASC', memoId);
  const authors = await many<User>('SELECT DISTINCT u.* FROM "User" u JOIN "Comment" c ON c.authorId = u.id WHERE c.memoId = ?', memoId);
  const byId = new Map(authors.map(author => [author.id, author]));
  return comments.map(comment => ({ ...comment, author: byId.get(comment.authorId)! }));
}

export const updateComment = (id: string, content: string) => required<Comment>('UPDATE "Comment" SET content = ? WHERE id = ? RETURNING *', content, id);
export const deleteComment = (id: string) => required<Comment>('DELETE FROM "Comment" WHERE id = ? RETURNING *', id);
