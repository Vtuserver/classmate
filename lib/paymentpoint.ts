import { alertUser } from "./alert";
import { accountSettings } from "./paid";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { ObjectId } from "mongodb";
import { mongo } from "./server";
import { paymentKeys } from "./keys";

import { findAccounts, type Account } from "./accounts";
export type { Account };
export async function createAccount(user: { name: string; email: string }, phone: string): Promise<Account[]> {
  const { PAYMENTPOINT_API_SECRET: secret, PAYMENTPOINT_API_KEY: apiKey, PAYMENTPOINT_BUSINESS_ID: businessId } = await paymentKeys(), codes = process.env.PAYMENTPOINT_BANK_CODES;
  if (!secret || !apiKey || !businessId) throw new Error("PaymentPoint keys are not set");
  const res = await fetch("https://api.paymentpoint.co/api/v1/createVirtualAccount", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(20000),
    headers: { Authorization: `Bearer ${secret}`, "api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: user.email, name: user.name, phoneNumber: phone, bankCode: (codes || "20946").split(",").map((c) => c.trim()), businessId }) });
  const json = await res.json().catch(() => ({}));
  const accounts = findAccounts(json);
  if (!res.ok || !accounts.length) throw new Error(`${res.status}: ${json.message ?? "no account was returned"} | Reason: ${[json.errors ?? []].flat().map((e) => typeof e === "string" ? e : JSON.stringify(e)).join("; ") || "none given"}`);
  return accounts;
}
export const newReference = (prefix: "cm" | "ev") => prefix + randomBytes(12).toString("hex");
// One open order per user, so a transfer can only be meant for one thing.
export async function cancelOpenOrders(userId: ObjectId) {
  const { db } = await mongo();
  await Promise.all(["payments", "event_payments", "sales"].map((c) => db.collection(c).updateMany({ userId, status: "pending" }, { $set: { status: "cancelled" } })));
}
export async function validSignature(raw: string, given: string) {
  const key = (await paymentKeys()).PAYMENTPOINT_SECURITY_KEY;
  if (!key) return false;
  const a = Buffer.from(createHmac("sha256", key).update(raw).digest("hex")), b = Buffer.from(given.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
// Records the transaction and activates the order together, so it happens exactly once.
export async function receive(n: { transaction_id: string; amount_paid: number; receiver?: { account_number?: string }; customer?: { email?: string } }) {
  const { client, db } = await mongo();
  const account = String(n.receiver?.account_number ?? ""), amount = Number(n.amount_paid);
  const owner = await db.collection<{ _id: string; userId: ObjectId }>("pay_accounts").findOne({ "accounts.number": account });
  const log = db.collection<{ _id: string } & Record<string, unknown>>("payment_webhooks");
  await log.createIndex({ matched: 1 });
  const settings = await accountSettings();
  let done: { text: string; link: string } | null = null;
  try {
    await client.withSession((session) => session.withTransaction(async () => {
      const id = String(n.transaction_id);
      await log.insertOne({ _id: id, amount, account, email: n.customer?.email, matched: null, createdAt: new Date() }, { session });
      if (!owner) return;
      const query = { userId: owner.userId, amount, status: "pending", createdAt: { $gt: new Date(Date.now() - 48 * 3600000) } };
      const plan = await db.collection("payments").findOne(query, { session });
      const ticket = plan ? null : await db.collection("event_payments").findOne(query, { session });
      const sale = plan || ticket ? null : await db.collection("sales").findOne(query, { session });
      const order = plan ?? ticket ?? sale;
      if (!order) return;
      let status = "success";
      let commission = 0;
      // Credits a seller's wallet with the sale, less commission
      const credit = (sellerId: ObjectId, net: number) => db.collection("users").updateOne({ _id: sellerId }, { $inc: { balance: net } }, { session });
      if (sale?.kind === "account") {
        await db.collection("users").updateOne({ _id: owner.userId, accountType: { $ne: "principal" } }, { $set: { accountType: sale.type } }, { session });
      } else if (sale) {
        const joined = await db.collection("communities").updateOne({ _id: sale.communityId, banned: { $ne: owner.userId } }, { $addToSet: { members: owner.userId } }, { session });
        if (!joined.matchedCount) status = "refund_due";
        else {
          const seller = await db.collection("users").findOne({ _id: sale.sellerId }, { session });
          const rate = seller?.accountType === "principal" ? settings.principalCommission : settings.professionalCommission;
          commission = Math.round(sale.amount * rate) / 100;
          await db.collection<{ _id: string }>("paid_members").updateOne({ _id: `${sale.communityId}:${owner.userId}` }, [{ $set: { communityId: sale.communityId, userId: owner.userId, active: true,
            expiresAt: { $dateAdd: { startDate: { $max: ["$$NOW", "$expiresAt"] }, unit: "day", amount: sale.days } } } }], { upsert: true, session });
          await credit(sale.sellerId, sale.amount - commission);
        }
      } else if (plan) {
        const tier = plan.tier ?? "bronze";
        await db.collection("users").updateOne({ _id: owner.userId }, [{ $set: { plusTier: tier, plusUntil: { $dateAdd: { unit: "month", amount: plan.months,
          startDate: { $cond: [{ $eq: [{ $ifNull: ["$plusTier", "bronze"] }, tier] }, { $max: ["$$NOW", "$plusUntil"] }, "$$NOW"] } } } } }], { session });
      } else {
        const seat = await db.collection("events").updateOne({ _id: order.eventId, attendees: { $ne: owner.userId }, $expr: { $lt: [{ $size: "$attendees" }, "$capacity"] } },
          { $addToSet: { attendees: owner.userId } }, { session });
        if (!seat.modifiedCount) status = "refund_due";
        else await credit(order.organiserId, order.amount - order.commission);
      }
      await db.collection(plan ? "payments" : ticket ? "event_payments" : "sales").updateOne({ _id: order._id }, { $set: { status, paidAt: new Date(), transactionId: id, ...(ticket && { paidOut: status === "success" }), ...(sale && { commission }) } }, { session });
      await log.updateOne({ _id: id }, { $set: { matched: order.reference } }, { session });
      done = { text: status === "success" ? `Payment of ₦${amount} received` : `Payment of ₦${amount} received, but a refund is needed`, link: `/pay/${order.reference}` };
    }));
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e; // already processed
    done = null;
  }
  const note = done as { text: string; link: string } | null;
  if (owner && note) await alertUser(owner.userId, note.text, note.link);
}
