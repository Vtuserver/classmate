"use server";
import { eventFilter, canSeeEvent } from "@/lib/event-access";
import { newReference, cancelOpenOrders } from "@/lib/paymentpoint";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { mongo, requireUser } from "@/lib/server";
import { allow } from "@/lib/limit";

export async function buyTicket(f: FormData) {
  const u = await requireUser(), id = String(f.get("id"));
  if (!ObjectId.isValid(id)) redirect("/events");
  const { db } = await mongo();
  const e = await db.collection("events").findOne({ _id: new ObjectId(id) });
  if (!e || !(await canSeeEvent(e, u as never)) || !e.price || e.end < new Date() || e.attendees.length >= e.capacity || e.attendees.some((x: ObjectId) => String(x) === String(u._id)) || !(await allow(`ticket:${u._id}`, 5, 15)))
    redirect(`/events/${id}`);
  const rate = (await db.collection<{ _id: string; percent: number }>("platform_commissions").findOne({ _id: "events" }))?.percent ?? 10;
  const reference = newReference("ev"), commission = Math.round(e.price * rate) / 100;
  await cancelOpenOrders(u._id);
  await db.collection("event_payments").insertOne({ reference, eventId: e._id, title: e.title, userId: u._id, organiserId: e.organiserId, organiser: e.organiser,
    amount: e.price, commission, status: "pending", paidOut: false, createdAt: new Date() });
  redirect(`/pay/${reference}`);
}
