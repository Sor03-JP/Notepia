import type { ActionFunction } from "@remix-run/cloudflare";
import { json } from "@remix-run/cloudflare";
import { requireUserId } from "~/session.server";
import { updateUserRoleInGroup, removeUserFromGroup, getUserRole } from "~/models/group.server";
import { addUserToGroup } from "~/models/group.server";

export const action: ActionFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const body = await request.json();
  const { groupId, targetUserId, newRole, intent } = body as {
    groupId: string;
    targetUserId: string;
    newRole?: string;
    intent?: "updateRole" | "kick" | "add";
  };

  if (
    typeof groupId !== "string" ||
    typeof targetUserId !== "string" ||
    (intent !== "kick" && intent !== "updateRole" && intent !== "add" && intent !== undefined)
  ) {
    return json({ error: "Invalid payload" }, { status: 400 });
  }

  if (intent === "updateRole" || intent === undefined) {
    if (typeof newRole !== "string") {
      return json({ error: "newRole is required for update" }, { status: 400 });
    }
  }

  try {
    if (intent === "kick" || intent === "add") {
      const actorRole = await getUserRole(groupId, userId);
      if (actorRole !== "OWNER" && actorRole !== "ADMIN") return json({ error: "Forbidden" }, { status: 403 });
      if (intent === "kick") {
        const targetRole = await getUserRole(groupId, targetUserId);
        if (targetRole === "OWNER" || (actorRole === "ADMIN" && targetRole === "ADMIN")) return json({ error: "Forbidden" }, { status: 403 });
      }
    }
    if (intent === "kick") {
      await removeUserFromGroup(groupId, targetUserId);
    } else if (intent === "add") {
      await addUserToGroup(groupId, targetUserId);
    } else {
      await updateUserRoleInGroup(groupId, userId, targetUserId, newRole as any);
    }
    return json({ success: true });
  } catch (error: any) {
    return json({ error: error.message }, { status: 403 });
  }
};