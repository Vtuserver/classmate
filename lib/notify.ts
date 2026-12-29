import { ObjectId } from "mongodb";
import { mongo } from "./server";

// `key` stops repeat alerts, for example from liking, unliking and liking again.
export async function notify(userId: ObjectId, actor: { _id: ObjectId; name?: string }, text: string, link: string, key?: string) {
  if (!userId || String(userId) === String(actor._id)) return;
  try {
    await (await mongo()).db.collection("notifications").updateOne({ userId, key: key ?? String(new ObjectId()) },
      { $setOnInsert: { text: `${actor.name} ${text}`, link, read: false, createdAt: new Date() } }, { upsert: true });
  } catch (e) {
    console.error("Notification failed", e); // never block the like or comment itself
  }
}
