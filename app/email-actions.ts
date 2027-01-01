"use server";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";

export async function toggleEmail() {
  const u = await requireUser();
  await (await mongo()).db.collection("users").updateOne({ _id: u._id }, { $set: { emailOff: !u.emailOff } });
  revalidatePath("/settings");
}
