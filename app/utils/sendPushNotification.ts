import { sendNotification } from "~/utils/web-push.server";
import { getSubscriptions } from "~/models/subscription.server";


export async function sendPushNotification() {
  const subscriptions = await getSubscriptions();

  const payload = JSON.stringify({
    title: "新規メモ",
    body: "新しいメモが追加されました。",
    icon: "/favicon.ico",
  });

  const notifications = subscriptions.map((sub) =>
    sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        payload
      )
      .catch((error) => {
        console.error("通知送信エラー:", error);
      })
  );

  await Promise.all(notifications);
}
