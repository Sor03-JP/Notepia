import { json, type LoaderFunctionArgs } from "@remix-run/cloudflare";
import { requireUserId } from "~/session.server";
import { searchUsersByUuid } from "~/models/user.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await requireUserId(request);
  const url = new URL(request.url);
  const uuid = url.searchParams.get("uuid") || "";

  const users = await searchUsersByUuid(uuid);
  return json({ users });
};