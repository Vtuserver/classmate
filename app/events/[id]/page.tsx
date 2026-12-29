import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { changeEvent } from "../actions";

export default async function Event({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo();
  const e = await db.collection("events").findOne({ _id: new ObjectId(id) });
  if (!e) notFound();
  const going = e.attendees.some((x: unknown) => String(x) === String(u._id)), owner = String(e.organiserId) === String(u._id) || u.role === "admin";
  const people = owner ? await db.collection("users").find({ _id: { $in: e.attendees } }, { projection: { name: 1 } }).toArray() : [];
  const when = (d: Date) => d.toLocaleString("en-NG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Lagos" });
  const button = (act: string, label: string) => <form action={changeEvent}><input type="hidden" name="id" value={id} /><button name="act" value={act}>{label}</button></form>;
  return <>
    <div className="card hero"><h1>{e.title}</h1>{e.category} by {e.organiser}</div>
    <div className="card"><p>{e.description}</p><p><b>Starts:</b> {when(e.start)}<br /><b>Ends:</b> {when(e.end)}<br /><b>Venue:</b> {e.venue || "Not stated"}</p>
      <p>{e.attendees.length} of {e.capacity} places taken</p>
      {e.link && (going || owner ? <p><a href={e.link} target="_blank" rel="noopener noreferrer">Open meeting link</a></p> : <p><small>Register to see the meeting link.</small></p>)}
      {e.end < new Date() ? <p>This event has ended.</p> : going ? button("cancel", "Cancel registration") : e.attendees.length >= e.capacity ? <p>This event is full.</p> : button("register", "Register")}</div>
    {owner && <div className="card"><details><summary>Registered participants ({people.length})</summary>{people.map((p) => <p key={String(p._id)}><a href={`/profile/${p._id}`}>{p.name}</a></p>)}</details>
      <details><summary>Delete event</summary>{button("delete", "Confirm delete")}</details></div>}
  </>;
}
