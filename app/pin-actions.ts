"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";

export async function togglePin(f: FormData) {
  const u = await requireUser(), id = String(f.get("id"));
  if (!ObjectId.isValid(id)) return;
  const { db } = await mongo();
  const post = await db.collection("posts").findOne({ _id: new ObjectId(id) });
  if (!post?.communityId) return;
  const c = await db.collection("communities").findOne({ _id: post.communityId });
  if (c && (u.role === "admin" || String(c.ownerId) === String(u._id))) await db.collection("posts").updateOne({ _id: post._id }, { $set: { pinned: !post.pinned } });
  revalidatePath("/", "layout");
}
