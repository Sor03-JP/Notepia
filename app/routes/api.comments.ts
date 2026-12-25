import type { LoaderFunction, ActionFunction } from "@remix-run/cloudflare";
import { json } from "@remix-run/cloudflare";
import { requireUserId } from "~/session.server";
import { createComment, getCommentsByMemo, deleteComment, getCommentById } from "~/models/comment.server";
import { getMemoById } from "~/models/memo.server";
import { getUserRole } from "~/models/group.server";

async function canAccessMemo(memoId: string, userId: string) {
  const memo = await getMemoById(memoId);
  if (!memo) return false;
  return memo.createdById === userId || Boolean(memo.groupId && await getUserRole(memo.groupId, userId));
}

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const memoId = new URL(request.url).searchParams.get("memoId");
  if (!memoId) return json({ comments: [] });
  if (!await canAccessMemo(memoId, userId)) return json({ error: "Forbidden" }, { status: 403 });
  return json({ comments: await getCommentsByMemo(memoId) });
};

export const action: ActionFunction = async ({ request }) => {
  const authorId = await requireUserId(request);
  const payload = await request.json() as { commentId?: unknown; memoId?: unknown; content?: unknown };
  if (request.method === "DELETE") {
    const { commentId } = payload;
    if (typeof commentId !== "string") return json({ error: "Invalid payload" }, { status: 400 });
    const comment = await getCommentById(commentId);
    if (!comment || comment.authorId !== authorId) return json({ error: "Forbidden" }, { status: 403 });
    await deleteComment(commentId);
    return json({ success: true });
  }
  const { memoId, content } = payload;
  if (typeof memoId !== "string" || typeof content !== "string") return json({ error: "Invalid payload" }, { status: 400 });
  if (!await canAccessMemo(memoId, authorId)) return json({ error: "Forbidden" }, { status: 403 });
  const comment = await createComment(memoId, authorId, content);
  return json({ comment });
};
