import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { AccessToken } from "livekit-server-sdk";
import { requireUser, mongo } from "@/lib/server";
import { canSeeEvent } from "@/lib/event-access";
import { Stage } from "@/app/live/[id]/stage";

export default async function Meet({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params, me = String(u._id);
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const e = await (await mongo()).db.collection("events").findOne({ _id: new ObjectId(id) });
  if (!e || !(await canSeeEvent(e, u as never))) notFound();
  const host = String(e.organiserId) === me, allowed = host || u.role === "admin" || e.attendees.some((x: unknown) => String(x) === me);
  const note = (text: string) => <div className="card"><h1>{e.title}</h1><p>{text}</p><a href={`/events/${id}`}>Back to the event</a></div>;
  if (!allowed) return note("Register for this event to join the meeting.");
  const closes = e.end.getTime() + 30 * 60000;
  if (Date.now() < e.start.getTime() - 15 * 60000) return note(`The meeting opens 15 minutes before it starts: ${e.start.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })}.`);
  if (Date.now() > closes) return note("This meeting has ended.");
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  if (!url || !key || !secret) return note("Meetings are not set up yet.");
  const at = new AccessToken(key, secret, { identity: me, name: u.name, ttl: Math.ceil((closes - Date.now()) / 1000) });
  at.addGrant({ roomJoin: true, room: `event-${id}`, canSubscribe: true, canPublish: true, canPublishData: true });
  return <><h1>{e.title}</h1><Stage token={await at.toJwt()} url={url} video hostId={String(e.organiserId)} isHost={host} canShare /></>;
}
