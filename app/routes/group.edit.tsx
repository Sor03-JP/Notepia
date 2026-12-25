import { json } from "@remix-run/cloudflare";
import type { ActionFunction } from "@remix-run/cloudflare";
import { addUserToGroup, updateGroupName, getUserRole } from "~/models/group.server";

import { requireUserId } from "~/session.server";

export const action: ActionFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const groupId = formData.get("groupId") as string;

  if (!groupId) {
    return json({ error: "groupId is required" }, { status: 400 });
  }

  const role = await getUserRole(groupId, userId);
  if (role !== "OWNER" && role !== "ADMIN") return json({ error: "Forbidden" }, { status: 403 });

  if (intent === "rename") {
    const newName = formData.get("newName") as string;
    if (!newName) {
      return json({ error: "グループ名が必要です" }, { status: 400 });
    }
    await updateGroupName(groupId, newName);
    return json({ success: true });
  }

  
  if (intent === "addUsers") {
    const userIds = JSON.parse(formData.get("userIds") as string) as string[];

    for (const userId of userIds) {
      await addUserToGroup(groupId, userId);
    }

    return json({ success: true });
  }

  if (intent === "updateGroup") {
    const newName = formData.get("newName") as string;
    const userIds = JSON.parse(formData.get("userIds") as string) as string[];
  
    if (!newName) {
      return json({ error: "グループ名が必要です" }, { status: 400 });
    }
  
    await updateGroupName(groupId, newName);
  
    for (const userId of userIds) {
      await addUserToGroup(groupId, userId);
    }
  
    return json({ success: true });
  }

  return json({ error: "Invalid intent" }, { status: 400 });
};