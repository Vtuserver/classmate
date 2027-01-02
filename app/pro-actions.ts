"use server";
import { alertUser } from "@/lib/alert";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mongo, requireUser, requireAdmin } from "@/lib/server";
import { allow } from "@/lib/limit";
import { newReference, cancelOpenOrders } from "@/lib/paymentpoint";
import { accountSettings, canCharge, type Settings } from "@/lib/paid";

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim().slice(0, 100);
async function order(userId: ObjectId, fields: object) {
  await cancelOpenOrders(userId);
  const reference = newReference("cm");
  await (await mongo()).db.collection("sales").insertOne({ ...fields, reference, userId, status: "pending", createdAt: new Date() });
  redirect(`/pay/${reference}`);
}
export async function upgradeAccount(f: FormData) {
  const u = await requireUser(), type = text(f, "type");
  if ((type !== "professional" && type !== "principal") || u.accountType === "principal" || u.accountType === type) redirect("/account");
  const s = await accountSettings();
  await order(u._id, { kind: "account", type, amount: s[`${type}Fee`] });
}
export async function setMembershipFee(f: FormData) {
  const u = await requireUser(), id = text(f, "id"), price = Number(f.get("price")), days = Number(f.get("days"));
  if (!ObjectId.isValid(id) || !canCharge(u as never) || !Number.isInteger(price) || (price !== 0 && (price < 100 || price > 1_000_000)) || !Number.isInteger(days) || days < 1 || days > 730) redirect(`/communities/${id}`);
  await (await mongo()).db.collection("communities").updateOne({ _id: new ObjectId(id), ownerId: u._id }, { $set: { price, days } });
  revalidatePath("/", "layout");
}
export async function joinPaid(f: FormData) {
  const u = await requireUser(), id = text(f, "id");
  if (!ObjectId.isValid(id)) redirect("/communities");
  const { db } = await mongo();
  const c = await db.collection("communities").findOne({ _id: new ObjectId(id), banned: { $ne: u._id } });
  if (!c || !(c.price > 0)) redirect(`/communities/${id}`);
  const current = await db.collection<{ _id: string; expiresAt: Date }>("paid_members").findOne({ _id: `${id}:${u._id}` });
  const inside = c.members.some((x: ObjectId) => String(x) === String(u._id));
  // Someone who left with time remaining rejoins without paying again
  if (!inside && current && current.expiresAt > new Date()) {
    await db.collection("communities").updateOne({ _id: c._id }, { $addToSet: { members: u._id } });
    redirect(`/communities/${id}`);
  }
  await order(u._id, { kind: "community", communityId: c._id, sellerId: c.ownerId, title: c.name, amount: c.price, days: c.days });
}
export async function withdraw(f: FormData) {
  const u = await requireUser(), amount = Number(f.get("amount")), bank = text(f, "bank"), number = text(f, "number"), name = text(f, "name");
  const back = (m: string) => redirect(`/account?message=${m}`);
  const { client, db } = await mongo();
  const full = await db.collection("users").findOne({ _id: u._id });
  if (!(await allow(`withdraw:${u._id}`, 5, 60)) || !(await bcrypt.compare(String(f.get("password")), full!.password))) back("Wrong password, or too many tries.");
  if (!Number.isInteger(amount) || amount < 1000 || !bank || !name || !/^\d{10}$/.test(number)) back("Enter at least 1000, your bank, account name and a 10-digit account number.");
  let ok = false;
  await client.withSession((session) => session.withTransaction(async () => {
    ok = (await db.collection("users").updateOne({ _id: u._id, balance: { $gte: amount } }, { $inc: { balance: -amount } }, { session })).modifiedCount > 0;
    if (ok) await db.collection("withdrawals").insertOne({ userId: u._id, user: u.name, email: u.email, amount, bank, number, name, status: "pending", createdAt: new Date() }, { session });
  }));
  back(ok ? "Request sent. The administrator will pay you." : "That is more than your balance.");
}
export async function decide(f: FormData) {
  await requireAdmin();
  const id = text(f, "id"), status = f.get("act") === "paid" ? "paid" : "rejected";
  const { client, db } = await mongo();
  let seller: ObjectId | null = null;
  await client.withSession((session) => session.withTransaction(async () => {
    const w = await db.collection("withdrawals").findOneAndUpdate({ _id: new ObjectId(id), status: "pending" }, { $set: { status, decidedAt: new Date() } }, { session });
    if (w && status === "rejected") await db.collection("users").updateOne({ _id: w.userId }, { $inc: { balance: w.amount } }, { session });
    seller = w?.userId ?? null;
  }));
  if (seller) await alertUser(seller, status === "paid" ? "Your withdrawal has been paid" : "Your withdrawal was rejected and returned to your balance", "/account");
  revalidatePath("/admin/accounts");
}
export async function saveAccountSettings(f: FormData) {
  await requireAdmin();
  const keys = ["professionalFee", "principalFee", "professionalCommission", "principalCommission"] as const;
  const values = Object.fromEntries(keys.map((k) => [k, Number(f.get(k))]));
  if (keys.some((k) => !(values[k] >= (k.endsWith("Fee") ? 100 : 0) && values[k] <= (k.endsWith("Fee") ? 1_000_000 : 100)) || (k.endsWith("Fee") && !Number.isInteger(values[k])))) redirect("/admin/accounts?error=1");
  await (await mongo()).db.collection<Settings>("account_settings").updateOne({ _id: "main" }, { $set: values }, { upsert: true });
  revalidatePath("/", "layout");
}

export async function setAccountType(f: FormData) {
  const admin = await requireAdmin(), id = text(f, "id"), type = text(f, "type");
  if (!ObjectId.isValid(id) || !["normal", "professional", "principal"].includes(type)) return;
  const { db } = await mongo();
  // Appointed admins cannot change the main admin
  await db.collection("users").updateOne({ _id: new ObjectId(id), ...(admin.madeBy && { $or: [{ role: { $ne: "admin" } }, { madeBy: { $exists: true } }] }) }, { $set: { accountType: type } });
  await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, userId: new ObjectId(id), accountType: type, createdAt: new Date() });
  revalidatePath("/", "layout");
}
