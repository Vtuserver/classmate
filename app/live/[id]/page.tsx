import { planFor, useJoin } from "@/lib/plans";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { AccessToken, RoomServiceClient, TrackSource } from "livekit-server-sdk";
import { requireUser, mongo } from "@/lib/server";
import { manageRoom } from "../actions";
import { Stage } from "./stage";

export default async function Room({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params, me = String(u._id);
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const room = await (await mongo()).db.collection("live_rooms").findOne({ _id: new ObjectId(id) });
  if (!room) notFound();
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  if (!url || !key || !secret) return <p className="card">Live rooms are not set up yet.</p>;
  if (room.ended || Date.now() - room.createdAt.getTime() > 6 * 3600000) return <p className="card">This session has ended.</p>;
  if (room.banned.includes(me)) return <p className="card">The host removed you from this session.</p>;
  const host = String(room.hostId) === me, manager = host || u.role === "admin";
  if (!manager && !(await useJoin(u._id, id, (await planFor(u as never)).join)))
    return <p className="card">You have joined all the live sessions your plan allows this month. <a href="/billing">See paid plans</a></p>;
  const at = new AccessToken(key, secret, { identity: me, name: u.name, ttl: "2h" });
  at.addGrant({ roomJoin: true, room: id, canSubscribe: true, canPublishData: true, canPublish: host || !room.stream,
    ...(room.kind === "audio" && { canPublishSources: [TrackSource.MICROPHONE] }) });
  const people = manager ? await new RoomServiceClient(url.replace(/^ws/, "http"), key, secret).listParticipants(id).catch(() => []) : [];
  return <><h1>{room.title}</h1><p><small>Hosted by {room.host}{room.stream && " · only the host broadcasts"}</small></p>
    <Stage token={await at.toJwt()} url={url} video={room.kind === "video"} hostId={String(room.hostId)} isHost={host} canShare={room.kind === "video" && (host || !room.stream)} />
    {manager && <div className="card"><details><summary>Manage (refresh to update the list)</summary>
      {people.filter((p) => p.identity !== me).map((p) => <form key={p.identity} action={manageRoom} className="row"><p>{p.name}</p><input type="hidden" name="id" value={id} /><input type="hidden" name="person" value={p.identity} /><button>Remove</button></form>)}</details>
      <form action={manageRoom}><input type="hidden" name="id" value={id} /><button>End session for everyone</button></form></div>}</>;
}
