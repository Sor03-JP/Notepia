import type { LoaderFunction } from "@remix-run/cloudflare";
import { getProfileImage } from "~/models/user.server";

export const loader: LoaderFunction = async ({ params }) => {
  const image = await getProfileImage(params.userId!);
  if (!image) return new Response("404 Not Found", { status: 404 });
  return new Response(new Uint8Array(image), { headers: {
    "Content-Type": "image/webp",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache",
  } });
};
