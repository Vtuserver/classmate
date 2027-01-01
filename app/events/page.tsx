import { eventFilter, canSeeEvent } from "@/lib/event-access";
import { canCharge } from "@/lib/paid";
import { PictureInput } from "@/app/picture-input";
import { requireUser, mongo } from "@/lib/server";
import { createEvent } from "./actions";
import { Submit } from "@/app/ui";

export default async function Events({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await requireUser();
  const owned = canCharge(u as never) ? await (await mongo()).db.collection("communities").find({ ownerId: u._id }, { projection: { name: 1 } }).toArray() : [];
  const { error } = await searchParams;
  const events = await (await mongo()).db.collection("events").find({ end: { $gt: new Date() }, ...(await eventFilter(u as never)) }).sort({ start: 1 }).limit(50).toArray();
  return <>
    <h1>Events</h1>
    {error && <p className="error" role="alert">{error}</p>}
    <details className="card"><summary>Create an event</summary><form action={createEvent}>
      <input name="title" aria-label="Title" placeholder="Event title" required maxLength={120} />
      <textarea name="description" aria-label="Description" placeholder="Description" maxLength={1000} />
      <select name="category" aria-label="Category">{["Webinar", "Conference", "Workshop", "Seminar", "Study session", "Competition", "University event"].map((c) => <option key={c}>{c}</option>)}</select>
      <label>Starts (Nigeria time)<input name="start" type="datetime-local" required /></label>
      <label>Ends<input name="end" type="datetime-local" required /></label>
      <input name="venue" aria-label="Venue" placeholder="Venue, or Online" maxLength={150} />
      <input name="link" type="url" aria-label="Meeting link" placeholder="Meeting link (optional)" maxLength={300} />
      <label>Maximum participants<input name="capacity" type="number" min={1} max={10000} defaultValue={100} required /></label>
      <label>Ticket price in ₦ (0 for free; verified, Professional or Principal users)<input name="price" type="number" min={0} max={1000000} defaultValue={0} /></label>
      {owned.length > 0 && <label>Who can attend<select name="communityId"><option value="">Everyone</option>{owned.map((c) => <option key={String(c._id)} value={String(c._id)}>Members of {c.name} only</option>)}</select></label>}
      <PictureInput /><Submit>Create event</Submit></form></details>
    {!events.length && <p className="card">No upcoming events.</p>}
    {events.map((e) => <div key={String(e._id)} className="card row start"><div className="date"><b>{e.start.toLocaleDateString("en-NG", { day: "numeric", timeZone: "Africa/Lagos" })}</b>{e.start.toLocaleDateString("en-NG", { month: "short", timeZone: "Africa/Lagos" })}</div>
      {e.picture && <img className="thumb" src={e.picture} alt="" loading="lazy" />}<div><b><a href={`/events/${e._id}`}>{e.title}</a></b><br /><span className="tag">{e.category}</span> <span className="tag">{e.price ? `₦${e.price.toLocaleString("en-NG")}` : "Free"}</span><br />
      <small>{e.start.toLocaleTimeString("en-NG", { timeStyle: "short", timeZone: "Africa/Lagos" })} · {e.attendees.length} registered</small></div></div>)}
  </>;
}
