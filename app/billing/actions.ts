"use server";
import { newReference, cancelOpenOrders } from "@/lib/paymentpoint";
import { redirect } from "next/navigation";
import { mongo, requireUser } from "@/lib/server";
import { getPlans, activeTier } from "@/lib/plans";

export async function upgrade(f: FormData) {
  const u = await requireUser();
  const plan = (await getPlans()).find((p) => p._id === String(f.get("plan")) && p._id !== "free");
  if (!plan) redirect("/billing?error=Plan not found");
  const current = activeTier(u as never);
  if (current !== "free" && current !== plan._id) redirect("/billing?error=You can renew your current plan now, or choose another after it ends.");
  const reference = newReference("cm"), { db } = await mongo();
  await cancelOpenOrders(u._id);
  await db.collection("payments").insertOne({ reference, userId: u._id, tier: plan._id, amount: plan.price, months: plan.months, status: "pending", createdAt: new Date() });
  redirect(`/pay/${reference}`);
}
