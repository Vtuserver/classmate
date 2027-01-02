"use server";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mongo, requireAdmin, requireUser } from "@/lib/server";
import { isSuper } from "@/lib/roles";
import { allow } from "@/lib/limit";

export async function setRole(f: FormData) {
  const admin = await requireAdmin(), id = String(f.get("id")), act = String(f.get("act"));
  const back = (m: string) => redirect(`/admin/users?message=${m}`);
  const { db } = await mongo(), users = db.collection("users");
  const full = await users.findOne({ _id: admin._id });
  if (!ObjectId.isValid(id) || !(await allow(`role:${admin._id}`, 5, 15)) || !(await bcrypt.compare(String(f.get("password")), full!.password))) back("Wrong password, or too many tries.");
  const _id = new ObjectId(id);
  let r;
  if (act === "make") r = await users.updateOne({ _id, role: { $ne: "admin" }, suspended: { $ne: true } }, { $set: { role: "admin", madeBy: admin._id } });
  // Only the main admin can remove admins, and the main admin cannot be removed here
  else if (act === "remove" && isSuper(admin as never)) r = await users.updateOne({ _id, madeBy: { $exists: true } }, { $unset: { role: "", madeBy: "" } });
  if (!r?.modifiedCount) back("Nothing changed.");
  await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, userId: _id, act: `${act}-admin`, createdAt: new Date() });
  revalidatePath("/", "layout");
  back(act === "make" ? "Admin added." : "Admin removed.");
}
export async function savePopup(f: FormData) {
  await requireAdmin();
  const title = String(f.get("title") ?? "").trim().slice(0, 100), body = String(f.get("body") ?? "").trim().slice(0, 1000);
  await (await mongo()).db.collection<{ _id: string }>("site_content").updateOne({ _id: "popup" }, { $set: { title, body, active: f.get("act") === "show" && !!(title || body), version: Date.now() } }, { upsert: true });
  revalidatePath("/", "layout");
}
export async function closePopup(f: FormData) {
  const u = await requireUser();
  await (await mongo()).db.collection("users").updateOne({ _id: u._id }, { $set: { popupSeen: Number(f.get("version")) } });
  revalidatePath("/", "layout");
}
