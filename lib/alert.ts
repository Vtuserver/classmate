import { ObjectId } from "mongodb";
import { mongo } from "./server";
import { push } from "./push";

// A notice from Classmate itself, such as a payment or payout update.
export async function alertUser(userId: ObjectId, text: string, link: string) {
  try {
    await (await mongo()).db.collection("notifications").insertOne({ userId, key: String(new ObjectId()), text, link, read: false, createdAt: new Date() });
    await push(userId, text, link);
  } catch (e) { console.error("Alert failed", e); }
}
