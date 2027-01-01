"use server";
import { eventFilter, canSeeEvent } from "@/lib/event-access";
import { canCharge } from "@/lib/paid";
import { savePicture } from "@/lib/picture";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mongo, requireUser } from "@/lib/server";
import { notify } from "@/lib/notify";

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const lagos = (s: string) => new Date(s + "+01:00");

export async function createEvent(f: FormData) {
  const u = await requireUser();
  const title = text(f, "title", 120), start = lagos(text(f, "start", 16)), end = lagos(text(f, "end", 16));
  const link = text(f, "link", 300), capacity = Number(f.get("capacity"));
  if (!title || !(start.getTime() > Date.now()) || !(end > start) || (link && !/^https?:\/\//i.test(link)) || !Number.isInteger(capacity) || capacity < 1 || capacity > 10000)
    redirect("/events?error=Check the details: a future start, a later end, and links beginning with https://");
  const price = Number(f.get("price") || 0);
  if (!Number.isInteger(price) || price < 0 || price > 1_000_000 || (price > 0 && price < 100)) redirect("/events?error=Price must be 0, or from 100 to 1,000,000");
  if (price > 0 && !u.verified && !canCharge(u as never)) redirect("/events?error=Only verified users can sell tickets. Ask an admin to verify you.");
  const group = text(f, "communityId", 24);
  if (group && (!ObjectId.isValid(group) || !canCharge(u as never) || !(await (await mongo()).db.collection("communities").findOne({ _id: new ObjectId(group), ownerId: u._id }))))
    redirect("/events?error=Only a Professional or Principal community creator can make members-only events.");
  const picture = await savePicture(f.get("picture"), "events", u._id);
  const r = await (await mongo()).db.collection("events").insertOne({ communityId: group ? new ObjectId(group) : null, picture, price, title, description: text(f, "description", 1000), category: text(f, "category", 40),
    venue: text(f, "venue", 150), link, start, end, capacity, organiserId: u._id, organiser: u.name, attendees: [] });
  redirect(`/events/${r.insertedId}`);
}
export async function changeEvent(f: FormData) {
  const u = await requireUser(), id = text(f, "id", 24), act = text(f, "act", 10);
  if (!ObjectId.isValid(id)) return;
  const col = (await mongo()).db.collection("events"), _id = new ObjectId(id);
  if (act === "register") {
    const target = await col.findOne({ _id });
    if (!target || !(await canSeeEvent(target, u as never))) return;
    // One atomic update, so the last seat cannot be taken twice
    const r = await col.updateOne({ _id, price: { $not: { $gt: 0 } }, end: { $gt: new Date() }, attendees: { $ne: u._id }, $expr: { $lt: [{ $size: "$attendees" }, "$capacity"] } }, { $addToSet: { attendees: u._id } });
    const e = r.modifiedCount ? await col.findOne({ _id }) : null;
    if (e) await notify(e.organiserId, u as never, `registered for ${e.title}`, `/events/${id}`, `event:${id}:${u._id}`);
  }
  if (act === "cancel") await col.updateOne({ _id, price: { $not: { $gt: 0 } } }, { $pull: { attendees: u._id } as never });
  // An event with sold tickets cannot be deleted
  if (act === "delete" && !(await (await mongo()).db.collection("event_payments").findOne({ eventId: _id, status: "success" }))) {
    const r = await col.deleteOne(u.role === "admin" ? { _id } : { _id, organiserId: u._id });
    if (r.deletedCount) redirect("/events");
  }
  revalidatePath("/", "layout");
}
