"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";

export async function addTask(f: FormData) {
  const u = await requireUser(), get = (k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
  const title = get("title", 150), due = get("due", 10);
  if (title) await (await mongo()).db.collection("study_tasks").insertOne({ userId: u._id, title, subject: get("subject", 60), due: /^\d{4}-\d\d-\d\d$/.test(due) ? due : "", done: false });
  revalidatePath("/study-plan");
}
export async function changeTask(f: FormData) {
  const u = await requireUser(), id = String(f.get("id")), act = f.get("act");
  if (!ObjectId.isValid(id)) return;
  const col = (await mongo()).db.collection("study_tasks"), mine = { _id: new ObjectId(id), userId: u._id };
  if (act === "delete") await col.deleteOne(mine);
  else await col.updateOne(mine, { $set: { done: act === "done", completedAt: act === "done" ? new Date() : null } });
  revalidatePath("/study-plan");
}
