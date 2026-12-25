import type { ActionFunction } from "@remix-run/cloudflare";
import { json } from "@remix-run/cloudflare";
import { completeMemo, deleteMemo, uncompleteMemo, getMemoById } from "~/models/memo.server"; // サーバー専用OK

import { requireUserId } from "~/session.server";
import { getUserRole } from "~/models/group.server";

export const action: ActionFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const memoId = formData.get("memoId") as string;

  if (!memoId) {
    throw new Response("memoId is required", { status: 400 });
  }

  const memo = await getMemoById(memoId);
  if (!memo) throw new Response("Not Found", { status: 404 });
  const role = memo.groupId ? await getUserRole(memo.groupId, userId) : null;
  if (memo.createdById !== userId && !["OWNER", "ADMIN", "EDITOR"].includes(role ?? "")) {
    throw new Response("Forbidden", { status: 403 });
  }

  if (intent === "complete") {
    await completeMemo(memoId);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return json({ success: true, completed: true });
  }

  if (intent === "uncomplete") {
    await uncompleteMemo(memoId);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return json({ success: true, uncompleted: true });
  }

  if (intent === "delete") {
    await deleteMemo(memoId);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return json({ success: true, deletedMemoId: memoId });
  }

  return json({});
};

export default function DetailActionRoute() {
  return null;
}