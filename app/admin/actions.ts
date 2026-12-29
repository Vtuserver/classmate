"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mongo, requireAdmin } from "@/lib/server";

async function save(collection: string, id: string, values: Record<string, number>) {
  const admin = await requireAdmin();
  const { db } = await mongo();
  await db.collection<{ _id: string }>(collection).updateOne({ _id: id }, { $set: values }, { upsert: collection === "platform_commissions" });
  await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, collection, id, values, createdAt: new Date() });
  revalidatePath("/admin/revenue");
}
export async function setPrice(f: FormData) {
  const id = String(f.get("id")), price = Number(f.get("price"));
  if (!["monthly", "annual"].includes(id) || !Number.isInteger(price) || price < 100 || price > 1_000_000) redirect("/admin/revenue?error=Enter a whole price from 100 to 1,000,000");
  await save("subscription_plans", id, { price });
}
export async function setCommission(f: FormData) {
  const percent = Number(f.get("percent"));
  if (!f.get("percent") || !(percent >= 0 && percent <= 100)) redirect("/admin/revenue?error=Commission must be from 0 to 100");
  await save("platform_commissions", "events", { percent });
}
