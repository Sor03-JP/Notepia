import { ActionFunctionArgs, json } from "@remix-run/cloudflare";
import { requireUserId } from "~/session.server";
import {
  addSubscription,
  isDeviceSubscribed,
  removeSubscription,
} from "~/models/subscription.server";

export async function action({ request }: ActionFunctionArgs) {
  const userId = await requireUserId(request);
  const subscriptionData = await request.json() as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const endpoint = subscriptionData.endpoint;
  const p256dh = subscriptionData.keys?.p256dh;
  const auth = subscriptionData.keys?.auth;
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || typeof p256dh !== "string" || typeof auth !== "string") {
    return json({ success: false, error: "Invalid subscription" }, { status: 400 });
  }

  const isSubscribed = await isDeviceSubscribed(endpoint);

  if (isSubscribed) {
    try {
      await removeSubscription(endpoint);
      return json({ success: true, method: "remove" });
    } catch (error) {
      console.error("Subscription 削除エラー:", error);
      return json(
        {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 }
      );
    }
  } else {
    try {
      await addSubscription(endpoint, p256dh, auth, userId);
      return json({ success: true, method: "add" });
    } catch (error) {
      console.error("Subscription 保存エラー:", error);
      return json(
        {
          success: false,
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 }
      );
    }
  }
}
