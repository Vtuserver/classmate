import { emailNotice } from "./email";
import webpush from "web-push";
import { ObjectId } from "mongodb";
import { mongo } from "./server";

export async function push(userId: ObjectId, text: string, link: string) {
  await emailNotice(userId, text, link);
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return;
  try {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    const col = (await mongo()).db.collection<{ _id: string; userId: ObjectId; sub: webpush.PushSubscription }>("push_subscriptions");
    await Promise.all((await col.find({ userId }).limit(10).toArray()).map((s) =>
      webpush.sendNotification(s.sub, JSON.stringify({ text, link }), { timeout: 5000 }).catch(async (e) => {
        if (e.statusCode === 404 || e.statusCode === 410) await col.deleteOne({ _id: s._id });
        else console.error("Push failed", e.statusCode);
      })));
  } catch (e) { console.error("Push failed", e); }
}
