"use server";
import { redirect } from "next/navigation";
import { allow } from "@/lib/limit";
import { cleanUsername, uniqueUsernames } from "@/lib/username";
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

export async function setUsername(f: FormData) {
  const u = await requireUser(), username = cleanUsername(f.get("username"));
  const back = (m: string) => redirect(`/profile/${u._id}?message=${m}`);
  if (!username) return back("Use 3 to 20 letters, numbers or _.");
  if (!(await allow(`username:${u._id}`, 5, 1440))) return back("Too many changes today. Try tomorrow.");
  await uniqueUsernames();
  try { await (await mongo()).db.collection("users").updateOne({ _id: u._id }, { $set: { username } }); }
  catch (e) { if ((e as { code?: number }).code !== 11000) throw e; return back("That username is taken."); }
  revalidatePath("/", "layout");
  back("Username saved.");
}
