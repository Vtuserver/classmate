"use server";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { mongo, requireAdmin } from "@/lib/server";

export async function manageUser(f: FormData) {
  const admin = await requireAdmin(), id = String(f.get("id")), act = String(f.get("act"));
  const changes: Record<string, object> = { suspend: { suspended: true }, reactivate: { suspended: false }, verify: { verified: true }, unverify: { verified: false } };
  if (!ObjectId.isValid(id) || !changes[act]) return;
  const { db } = await mongo(), _id = new ObjectId(id);
  // Admin accounts (including your own) cannot be changed here
  const r = await db.collection("users").updateOne({ _id, role: { $ne: "admin" } }, { $set: changes[act] });
  if (r.matchedCount) await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, userId: _id, act, createdAt: new Date() });
  revalidatePath("/", "layout");
}
