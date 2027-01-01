import { eventFilter, canSeeEvent } from "@/lib/event-access";
import { PictureInput } from "@/app/picture-input";
import { setPicture } from "@/app/picture-actions";
import { buyTicket } from "../pay-actions";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { changeEvent } from "../actions";

export default async function Event({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ reference?: string; error?: string }> }) {
  const { error } = await searchParams;
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo();
  const problem = error ? "Payment could not start. You have not been charged." : "";
  const paid = await db.collection("event_payments").findOne({ eventId: new ObjectId(id), userId: u._id, status: { $in: ["success", "refund_due"] } }, { sort: { createdAt: -1 } });
  const e = await db.collection("events").findOne({ _id: new ObjectId(id) });
  if (!e || !(await canSeeEvent(e, u as never))) notFound();
  const going = e.attendees.some((x: unknown) => String(x) === String(u._id)), owner = String(e.organiserId) === String(u._id) || u.role === "admin";
  const people = owner ? await db.collection("users").find({ _id: { $in: e.attendees } }, { projection: { name: 1 } }).toArray() : [];
  const when = (d: Date) => d.toLocaleString("en-NG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Lagos" });
  const button = (act: string, label: string) => <form action={changeEvent}><input type="hidden" name="id" value={id} /><button name="act" value={act}>{label}</button></form>;
  return <>
    <div className="card hero">{e.picture && <img className="banner" src={e.picture} alt="" />}<h1>{e.title}</h1>{e.category} by {e.organiser}</div>
    <div className="card"><p>{e.description}</p><p><b>Starts:</b> {when(e.start)}<br /><b>Ends:</b> {when(e.end)}<br /><b>Venue:</b> {e.venue || "Not stated"}</p>
      <p>{e.attendees.length} of {e.capacity} places taken</p>
      <p><a className="cta" href={`/events/${id}/meet`}>Join Classmate meeting</a><br /><small>Meeting link: {process.env.APP_URL?.replace(/\/$/, "")}/events/{id}/meet (registered people only)</small></p>
      {e.link && (going || owner ? <p><a href={e.link} target="_blank" rel="noopener noreferrer">Open meeting link</a></p> : <p><small>Register to see the meeting link.</small></p>)}
      {e.end < new Date() ? <p>This event has ended.</p> : going ? (e.price ? <p>You have a ticket. Reference: {paid?.reference}</p> : button("cancel", "Cancel registration")) : e.attendees.length >= e.capacity ? <p>This event is full.</p> : e.price ? <form action={buyTicket}><input type="hidden" name="id" value={id} /><button>Buy ticket: ₦{e.price.toLocaleString("en-NG")}</button><p><small>For refunds, contact the administrator.</small></p></form> : button("register", "Register")}
      {problem && <p className="error">{problem}</p>}{paid?.status === "refund_due" && <p className="error">You paid but got no seat. Contact the administrator for a refund. Reference: {paid.reference}</p>}</div>
    {owner && <div className="card"><details><summary>Registered participants ({people.length})</summary>{people.map((p) => <p key={String(p._id)}><a href={`/profile/${p._id}`}>{p.name}</a></p>)}</details>
      <p><a href={`/events/${id}/edit`}>Edit event</a></p><form action={setPicture}><input type="hidden" name="id" value={id} /><input type="hidden" name="kind" value="event" /><PictureInput /><button>Save picture</button></form><details><summary>Delete event</summary>{button("delete", "Confirm delete")}</details></div>}
  </>;
}
