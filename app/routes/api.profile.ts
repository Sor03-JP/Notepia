import { ActionFunction, json } from "@remix-run/cloudflare";
import { env } from "cloudflare:workers";
import { getUserById, updateUserAvatar, updateUserName } from "~/models/user.server";
import { requireUserId } from "~/session.server";

export const action: ActionFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const user = await getUserById(userId);
  if (!user) return json({ error: "ユーザーが見つかりません。" }, { status: 404 });
  const formData = await request.formData();
  const file = formData.get("file");
  const username = formData.get("username");
  try {
    if (file instanceof File && file.size) {
      if (file.type !== "image/webp" || file.size > 2 * 1024 * 1024) {
        return json({ error: "画像形式またはサイズが無効です。" }, { status: 400 });
      }
      const bytes = await file.arrayBuffer();
      const header = new TextDecoder().decode(bytes.slice(0, 12));
      if (!header.startsWith("RIFF") || header.slice(8) !== "WEBP") {
        return json({ error: "画像形式が無効です。" }, { status: 400 });
      }
      await env.AVATARS.put(`${user.uuid}.webp`, bytes, {
        httpMetadata: { contentType: "image/webp" },
      });
      await updateUserAvatar(userId, `/user/${user.uuid}/avatar`);
    }
    if (typeof username === "string" && username) await updateUserName(userId, username);
    return json({ message: "更新しました。", updatedAvatar: file instanceof File && file.size > 0 });
  } catch (error) {
    console.error(error);
    return json({ error: "エラーが発生しました。" }, { status: 500 });
  }
};
