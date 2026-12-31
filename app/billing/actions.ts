"use server";
import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { mongo, requireUser, paystack } from "@/lib/server";
import { getPlans, activeTier } from "@/lib/plans";

export async function upgrade(f: FormData) {
  const u = await requireUser();
  const plan = (await getPlans()).find((p) => p._id === String(f.get("plan")) && p._id !== "free");
  if (!plan) redirect("/billing?error=Plan not found");
  const current = activeTier(u as never);
  if (current !== "free" && current !== plan._id) redirect("/billing?error=You can renew your current plan now, or choose another after it ends.");
  const reference = `cm_${randomUUID()}`, { db } = await mongo();
  await db.collection("payments").insertOne({ reference, userId: u._id, tier: plan._id, amount: plan.price, months: plan.months, status: "pending", createdAt: new Date() });
  let url: string;
  try {
    url = (await paystack("/transaction/initialize", { email: u.email, amount: plan.price * 100, currency: "NGN", reference, callback_url: `${process.env.APP_URL}/billing` })).authorization_url;
  } catch { redirect("/billing?error=Payment could not start. You have not been charged."); }
  redirect(url);
}
