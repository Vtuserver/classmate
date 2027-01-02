import { ObjectId } from "mongodb";
import { currentUser, mongo } from "@/lib/server";

// Cancels a strict attempt when the participant leaves the screen.
export async function POST(req: Request) {
  const u = await currentUser(), id = await req.text();
  if (!u || !/^[a-f0-9]{24}$/.test(id)) return new Response(null, { status: 400 });
  const { db } = await mongo(), attempts = db.collection("cbt_attempts");
  const a = await attempts.findOne({ _id: new ObjectId(id), userId: u._id, status: "open" });
  if (a && (await db.collection("cbts").findOne({ _id: a.cbtId, strict: true }))) await attempts.updateOne({ _id: a._id, status: "open" }, { $set: { status: "cancelled", submittedAt: new Date() } });
  return new Response(null, { status: 204 });
}
