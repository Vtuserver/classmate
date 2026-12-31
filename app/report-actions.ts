"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireUser, requireAdmin } from "@/lib/server";
import { allow } from "@/lib/limit";

const reasons = ["Spam", "Abuse or harassment", "False or harmful information", "Copyright", "Other"];

export async function reportPost(_: string, f: FormData) {
  const u = await requireUser(), id = String(f.get("id")), reason = String(f.get("reason"));
  if (!ObjectId.isValid(id) || !reasons.includes(reason)) return "Could not send the report.";
  if (!(await allow(`report:${u._id}`, 10, 60))) return "Too many reports. Try again in an hour.";
  const { db } = await mongo();
  const post = await db.collection("posts").findOne({ _id: new ObjectId(id) });
  if (!post) return "That post no longer exists.";
  await db.collection("reports").updateOne({ postId: post._id, reporterId: u._id },
    { $setOnInsert: { reason, author: post.author, body: post.body, media: post.media, status: "open", createdAt: new Date() } }, { upsert: true });
  return "Report sent. An admin will review it.";
}
export async function resolveReport(f: FormData) {
  const admin = await requireAdmin(), { db } = await mongo();
  const report = await db.collection("reports").findOne({ _id: new ObjectId(String(f.get("id"))) });
  if (!report) return;
  const remove = f.get("decision") === "remove";
  if (remove) await db.collection("posts").deleteOne({ _id: report.postId });
  await db.collection("reports").updateMany(remove ? { postId: report.postId } : { _id: report._id },
    { $set: { status: remove ? "removed" : "dismissed" } });
  await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, reportId: report._id, remove, createdAt: new Date() });
  revalidatePath("/", "layout");
}
