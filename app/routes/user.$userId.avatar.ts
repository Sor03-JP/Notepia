import type { LoaderFunction } from "@remix-run/cloudflare";
import { env } from "cloudflare:workers";

export const loader: LoaderFunction = async ({ params }) => {
  const image = await env.AVATARS.get(`${params.userId}.webp`);
  if (!image) return new Response("404 Not Found", { status: 404 });
  return new Response(image.body, { headers: {
    "Content-Type": "image/webp",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache",
  } });
};
