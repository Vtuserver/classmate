"use server";
import { mongo, requireUser } from "@/lib/server";

export async function savePush(json: string) {
  const u = await requireUser();
  if (json.length > 2000) return false;
  const sub = JSON.parse(json);
  const url = new URL(sub.endpoint);
  // Only real browser push services, so the server cannot be made to call other addresses
  if (url.protocol !== "https:" || !/(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(url.hostname)) return false;
  await (await mongo()).db.collection<{ _id: string }>("push_subscriptions").updateOne({ _id: sub.endpoint }, { $set: { userId: u._id, sub } }, { upsert: true });
  return true;
}
