import { requireUser, mongo } from "@/lib/server";
import { startRoom } from "./actions";
import { Submit } from "@/app/ui";

export default async function Live({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireUser();
  const { error } = await searchParams;
  const rooms = await (await mongo()).db.collection("live_rooms").find({ ended: false, createdAt: { $gt: new Date(Date.now() - 6 * 3600000) } }).sort({ createdAt: -1 }).limit(30).toArray();
  return <><h1>Live</h1>
    {error && <p className="error" role="alert">{error}</p>}
    <form action={startRoom} className="card"><input name="title" aria-label="Title" placeholder="What is your session about?" required maxLength={100} />
      <select name="kind" aria-label="Type"><option value="video">Video</option><option value="audio">Audio only</option></select>{" "}
      <select name="mode" aria-label="Who speaks"><option value="room">Study room: everyone can speak</option><option value="stream">Live stream: only I broadcast</option></select>{" "}
      <Submit>Go live</Submit></form>
    {!rooms.length && <p className="card">No one is live right now.</p>}
    {rooms.map((r) => <p key={String(r._id)} className="card"><span className="tag">LIVE · {r.kind}</span><br /><b><a href={`/live/${r._id}`}>{r.title}</a></b><br /><small>Hosted by {r.host}</small></p>)}</>;
}
