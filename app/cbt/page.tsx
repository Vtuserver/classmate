import { requireUser, mongo } from "@/lib/server";
import { canCharge } from "@/lib/paid";
import { CreateCbt } from "./create";

export default async function Cbts() {
  const u = await requireUser(), { db } = await mongo(), maker = canCharge(u as never);
  const rooms = await db.collection("communities").find({ $or: [{ members: u._id }, { ownerId: u._id }] }, { projection: { name: 1, ownerId: 1 } }).toArray();
  const list = await db.collection("cbts").find({ $or: [{ ownerId: u._id }, { communityId: { $in: rooms.map((r) => r._id) } }] }, { projection: { title: 1, owner: 1, ownerId: 1, duration: 1 } }).sort({ createdAt: -1 }).limit(60).toArray();
  return <><h1>CBT</h1>
    {maker ? <CreateCbt classrooms={rooms.filter((r) => String(r.ownerId) === String(u._id)).map((r) => ({ id: String(r._id), name: r.name }))} />
      : <p className="card">To set a CBT, <a href="/account">upgrade to Professional or Principal</a>.</p>}
    {!list.length && <p className="card">No CBT for you yet.</p>}
    {list.map((c) => <p key={String(c._id)} className="card"><b><a href={`/cbt/${c._id}`}>📝 {c.title}</a></b><br /><small>Set by {c.owner} · {c.duration ? `${c.duration} minutes` : "untimed"}</small>
      {String(c.ownerId) === String(u._id) && <><br /><a href={`/cbt/${c._id}/results`}>Results and marking</a></>}</p>)}</>;
}
