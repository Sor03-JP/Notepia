import type { Role, Group, User, GroupMember } from "@prisma/client";
import { batch, many, one, required, statement } from "~/db.server";

const roles = { OWNER: "OWNER", ADMIN: "ADMIN", EDITOR: "EDITOR", VIEWER: "VIEWER" } as const;

export function getUserGroups(userId: string) {
  return many<Group & { role: Role }>('SELECT g.*, m.role FROM "Group" g JOIN "GroupMember" m ON m.groupId = g.id WHERE m.userId = ?', userId);
}

export function getUsersByGroup(groupId: string) {
  return many<User & { role: Role }>('SELECT u.*, m.role FROM "User" u JOIN "GroupMember" m ON m.userId = u.id WHERE m.groupId = ?', groupId);
}

export async function createGroup(name: string, creatorId: string, userIds?: string[]): Promise<Group> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const participants = [...new Set([creatorId, ...(userIds ?? [])])];
  await batch([
    statement('INSERT INTO "Group" (id, name, ownerId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)', id, name, creatorId, now, now),
    ...participants.map(userId => statement('INSERT INTO "GroupMember" (id, groupId, userId, role, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)',
      crypto.randomUUID(), id, userId, userId === creatorId ? roles.OWNER : roles.VIEWER, now, now)),
  ]);
  return required<Group>('SELECT * FROM "Group" WHERE id = ?', id);
}

export async function addUserToGroup(groupId: string, userId: string): Promise<GroupMember> {
  const now = new Date().toISOString();
  const member = await one<GroupMember>(`INSERT INTO "GroupMember" (id, groupId, userId, role, createdAt, updatedAt)
    SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT count(*) FROM "GroupMember" WHERE userId = ?) < 5 RETURNING *`,
    crypto.randomUUID(), groupId, userId, roles.VIEWER, now, now, userId);
  if (!member) throw new Error("最大グループ参加可能数を超えています");
  return member;
}

export async function removeUserFromGroup(groupId: string, userId: string) {
  await batch([
    statement('DELETE FROM "Group" WHERE id = ? AND ownerId = ?', groupId, userId),
    statement('DELETE FROM "GroupMember" WHERE groupId = ? AND userId = ?', groupId, userId),
  ]);
}
export const deleteGroup = (id: string) => required<Group>('DELETE FROM "Group" WHERE id = ? RETURNING *', id);
export const updateGroupName = (id: string, name: string) => required<Group>('UPDATE "Group" SET name = ?, updatedAt = ? WHERE id = ? RETURNING *', name, new Date().toISOString(), id);
const getMembership = (groupId: string, userId: string) => one<GroupMember>('SELECT * FROM "GroupMember" WHERE groupId = ? AND userId = ?', groupId, userId);
export const getUserRole = async (groupId: string, userId: string) => (await getMembership(groupId, userId))?.role ?? null;

// グループ内のユーザー権限を変更する関数
// 呼び出し元ユーザー（actorId）が OWNER または ADMIN でない場合はエラー
export async function updateUserRoleInGroup(
  groupId: string,
  actorId: string,
  targetUserId: string,
  newRole: Role
): Promise<GroupMember> {
  const actorMembership = await getMembership(groupId, actorId);
  if (!actorMembership) {
    throw new Error("許可がありません: グループに参加していません");
  }
  if (
    actorMembership.role !== roles.OWNER &&
    actorMembership.role !== roles.ADMIN
  ) {
    throw new Error(
      "許可がありません: 権限変更は Owner または Admin のみ可能です"
    );
  }

  const targetMembership = await getMembership(groupId, targetUserId);
  if (!targetMembership) {
    throw new Error("指定したユーザーはこのグループに参加していません");
  }

  if (actorMembership.role === roles.ADMIN) {
    if (
      targetMembership.role === roles.OWNER ||
      targetMembership.role === roles.ADMIN
    ) {
      throw new Error(
        "許可がありません: Adminは他のAdminまたはOwnerの権限を変更できません"
      );
    }
    if (newRole !== roles.EDITOR && newRole !== roles.VIEWER) {
      throw new Error(
        "許可がありません: AdminはEditorまたはViewerへの変更のみ可能です"
      );
    }
  }

  return required<GroupMember>('UPDATE "GroupMember" SET role = ?, updatedAt = ? WHERE groupId = ? AND userId = ? RETURNING *', newRole, new Date().toISOString(), groupId, targetUserId);
}

export const getGroupName = async (groupId: string) => (await one<Group>('SELECT * FROM "Group" WHERE id = ?', groupId))?.name ?? null;
export const checkIsInGroup = async (userId: string, groupId: string) => Boolean(await getMembership(groupId, userId));

export type GroupWithMembershipsAndUsers = Group & { memberships: (GroupMember & { user: User })[] };

export async function getGroupsAndMemberShips(userId: string): Promise<GroupWithMembershipsAndUsers[]> {
  const groups = await many<Group>('SELECT g.* FROM "Group" g JOIN "GroupMember" m ON m.groupId = g.id WHERE m.userId = ?', userId);
  const members = await many<GroupMember>('SELECT m.* FROM "GroupMember" m JOIN "GroupMember" own ON own.groupId = m.groupId WHERE own.userId = ?', userId);
  const users = await many<User>('SELECT DISTINCT u.* FROM "User" u JOIN "GroupMember" m ON m.userId = u.id JOIN "GroupMember" own ON own.groupId = m.groupId WHERE own.userId = ?', userId);
  const byId = new Map(users.map(user => [user.id, user]));
  return groups.map(group => ({ ...group, memberships: members.filter(member => member.groupId === group.id).map(member => ({ ...member, user: byId.get(member.userId)! })) }));
}

export const getUserGroupCount = async (userId: string) => (await required<{ count: number }>('SELECT count(*) AS count FROM "GroupMember" WHERE userId = ?', userId)).count;
