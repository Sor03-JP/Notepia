import webPush from "web-push";

export async function sendNotification(subscription: webPush.PushSubscription, payload: string) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return;
  const details = webPush.generateRequestDetails(subscription, payload, {
    vapidDetails: {
      subject: "https://notepia.sora-bebe.com",
      publicKey,
      privateKey,
    },
  });
  const headers = new Headers();
  for (const [name, value] of Object.entries(details.headers)) headers.set(name, String(value));
  const response = await fetch(details.endpoint, {
    method: details.method,
    headers,
    body: details.body ? new Uint8Array(details.body) : undefined,
  });
  if (!response.ok) throw new Error(`Push delivery failed (${response.status})`);
}
