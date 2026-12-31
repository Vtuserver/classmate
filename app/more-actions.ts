"use server";
import { readMedia } from "@/lib/media";
import { after } from "next/server";
import { push } from "@/lib/push";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mongo, requireUser, requireAdmin, signIn } from "@/lib/server";
import { allow } from "@/lib/limit";

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const oid = (s: string) => (/^[a-f0-9]{24}$/.test(s) ? new ObjectId(s) : redirect("/"));
const refresh = () => revalidatePath("/", "layout");

export async function sendMessage(f: FormData) {
  const u = await requireUser(), to = oid(text(f, "to", 24)), body = text(f, "body", 2000);
  const media = readMedia(f, u._id);
  if ((!body && !media.length) || String(to) === String(u._id) || !(await allow(`msg:${u._id}`, 30, 1))) return;
  const { db } = await mongo();
  if (!(await db.collection("users").findOne({ _id: to, suspended: { $ne: true } }))) return;
  if (await db.collection("user_blocks").findOne({ $or: [{ by: u._id, target: to }, { by: to, target: u._id }] })) return;
  await db.collection("messages").insertOne({ from: u._id, to, body, media, createdAt: new Date() });
  await db.collection("notifications").updateOne({ userId: to, key: `msg:${u._id}` },
    { $set: { text: `${u.name} sent you a message`, link: `/messages/${u._id}`, read: false, createdAt: new Date() } }, { upsert: true });
  after(() => push(to, `${u.name} sent you a message`, `/messages/${u._id}`));
  refresh();
}
export async function toggleBlock(f: FormData) {
  const u = await requireUser(), key = { by: u._id, target: oid(text(f, "to", 24)) };
  const col = (await mongo()).db.collection("user_blocks");
  if (!(await col.deleteOne(key)).deletedCount) await col.insertOne({ ...key });
  refresh();
}
export async function addResource(f: FormData) {
  const u = await requireUser(), title = text(f, "title", 150), link = text(f, "link", 500);
  if (!title || !/^https:\/\//i.test(link) || !f.get("rights") || !(await allow(`resource:${u._id}`, 10, 60))) redirect("/resources?error=Check the title and https link, and confirm you may share it.");
  await (await mongo()).db.collection("resources").insertOne({ title, link, subject: text(f, "subject", 60), category: text(f, "category", 40), authorId: u._id, author: u.name, createdAt: new Date() });
  refresh();
}
export async function deleteResource(f: FormData) {
  const u = await requireUser(), _id = oid(text(f, "id", 24));
  await (await mongo()).db.collection("resources").deleteOne(u.role === "admin" ? { _id } : { _id, authorId: u._id });
  refresh();
}
export async function announce(f: FormData) {
  const admin = await requireAdmin(), media = readMedia(f, admin._id);
  const col = (await mongo()).db.collection("platform_announcements"), id = text(f, "id", 24), body = text(f, "body", 500);
  if (id) await col.deleteOne({ _id: oid(id) });
  else if (body || media.length) await col.insertOne({ body, media, createdAt: new Date() });
  refresh();
}
export async function changePassword(f: FormData) {
  const u = await requireUser(), next = String(f.get("next"));
  const col = (await mongo()).db.collection("users");
  const full = await col.findOne({ _id: u._id });
  if (!(await allow(`pw:${u._id}`, 5, 15)) || next.length < 8 || next.length > 72 || !(await bcrypt.compare(String(f.get("current")), full!.password)))
    redirect("/settings?message=Not changed. Check your current password (5 tries per 15 minutes).");
  await col.updateOne({ _id: u._id }, { $set: { password: await bcrypt.hash(next, 12), passwordChangedAt: new Date() } });
  await signIn(String(u._id));
  redirect("/settings?message=Password changed.");
}
