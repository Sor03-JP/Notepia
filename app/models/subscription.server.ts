import type { Subscription, User } from "@prisma/client";
import { many, one, required } from "~/db.server";

export function addSubscription(endpoint: string, p256dh: string, auth: string, userId: string) {
  return required<Subscription>(`INSERT INTO "Subscription" (endpoint, p256dh, auth, userId, createdAt) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, userId = excluded.userId RETURNING *`,
    endpoint, p256dh, auth, userId, new Date().toISOString());
}
export const removeSubscription = (endpoint: string) => required<Subscription>('DELETE FROM "Subscription" WHERE endpoint = ? RETURNING *', endpoint);
export const getSubscriptions = () => many<Subscription>('SELECT * FROM "Subscription"');
export const getSubscriptionByUserId = (id: User["id"]) => many<Subscription>('SELECT * FROM "Subscription" WHERE userId = ?', id);
export const isDeviceSubscribed = async (endpoint: string) => Boolean(await one('SELECT id FROM "Subscription" WHERE endpoint = ?', endpoint));
