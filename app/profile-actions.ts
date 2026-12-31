"use server";
import { planFor } from "@/lib/plans";
import { notify } from "@/lib/notify";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";

export async function saveProfile(f: FormData) {
  const u = await requireUser();
  const get = (k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
  await (await mongo()).db.collection("users").updateOne({ _id: u._id }, { $set: {
    bio: get("bio", 300), university: get("university", 120), discipline: get("discipline", 100), level: get("level", 50) } });
  revalidatePath("/", "layout");
}
export async function toggleFollow(f: FormData) {
  const u = await requireUser(), id = String(f.get("id"));
  if (!ObjectId.isValid(id) || id === String(u._id)) return;
  const { db } = await mongo(), followingId = new ObjectId(id);
  const target = await db.collection("users").findOne({ _id: followingId });
  if (!target) return;
  const cap = (await planFor(target as never)).followers;
  const key = { _id: `${u._id}:${id}` };
  const follows = db.collection<{ _id: string; followerId: ObjectId; followingId: ObjectId }>("follows");
  if (!(await follows.deleteOne(key)).deletedCount && (await follows.countDocuments({ followingId })) < cap)
    await follows.updateOne(key, { $setOnInsert: { followerId: u._id, followingId } }, { upsert: true }).then(() => notify(followingId, u as never, "started following you", `/profile/${u._id}`, `follow:${u._id}`));
  revalidatePath("/", "layout");
}
