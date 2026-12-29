"use server";
import { randomUUID } from "crypto";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { mongo, requireUser, paystack } from "@/lib/server";
import { allow } from "@/lib/limit";

export async function buyTicket(f: FormData) {
  const u = await requireUser(), id = String(f.get("id"));
  if (!ObjectId.isValid(id)) redirect("/events");
  const { db } = await mongo();
  const e = await db.collection("events").findOne({ _id: new ObjectId(id) });
  if (!e || !e.price || e.end < new Date() || e.attendees.length >= e.capacity || e.attendees.some((x: ObjectId) => String(x) === String(u._id)) || !(await allow(`ticket:${u._id}`, 5, 15)))
    redirect(`/events/${id}`);
  const rate = (await db.collection<{ _id: string; percent: number }>("platform_commissions").findOne({ _id: "events" }))?.percent ?? 10;
  const reference = `ev_${randomUUID()}`, commission = Math.round(e.price * rate) / 100;
  await db.collection("event_payments").insertOne({ reference, eventId: e._id, title: e.title, userId: u._id, organiserId: e.organiserId, organiser: e.organiser,
    amount: e.price, commission, status: "pending", paidOut: false, createdAt: new Date() });
  let url: string;
  try {
    url = (await paystack("/transaction/initialize", { email: u.email, amount: e.price * 100, currency: "NGN", reference, callback_url: `${process.env.APP_URL}/events/${id}` })).authorization_url;
  } catch { redirect(`/events/${id}?error=1`); }
  redirect(url);
}
