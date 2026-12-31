"use server";
import { del } from "@vercel/blob";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";
import { savePicture } from "@/lib/picture";

export async function setPicture(f: FormData) {
  const u = await requireUser(), id = String(f.get("id")), isEvent = f.get("kind") === "event";
  if (!ObjectId.isValid(id)) return;
  const col = (await mongo()).db.collection(isEvent ? "events" : "communities"), _id = new ObjectId(id);
  // Only the creator or an admin can change the picture
  const item = await col.findOne(u.role === "admin" ? { _id } : { _id, [isEvent ? "organiserId" : "ownerId"]: u._id });
  if (!item) return;
  const picture = await savePicture(f.get("picture"), isEvent ? "events" : "communities", u._id);
  if (!picture) return;
  await col.updateOne({ _id }, { $set: { picture } });
  if (item.picture) await del(item.picture).catch(() => {});
  revalidatePath("/", "layout");
}
