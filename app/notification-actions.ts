"use server";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";

export async function markAllRead() {
  const u = await requireUser();
  await (await mongo()).db.collection("notifications").updateMany({ userId: u._id, read: false }, { $set: { read: true } });
  revalidatePath("/", "layout");
}
