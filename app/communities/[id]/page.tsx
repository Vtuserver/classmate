import { setMembershipFee, joinPaid } from "@/app/pro-actions";
import { canCharge } from "@/lib/paid";
import { PictureInput } from "@/app/picture-input";
import { setPicture } from "@/app/picture-actions";
import { leaveCommunity, editCommunity } from "@/app/extra-actions";
import { PostCard } from "@/app/post";
import { Report } from "@/app/report";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { Submit, Composer, Like } from "@/app/ui";
import { createPost, comment, toggleLike, joinCommunity, deletePost, removeMember } from "@/app/actions";

export default async function Community({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo();
  const c = await db.collection("communities").findOne({ _id: new ObjectId(id) });
  if (!c) notFound();
  const me = String(u._id), has = (list: unknown[] = []) => list.some((x) => String(x) === me);
  const member = has(c.members), moderator = u.role === "admin" || String(c.ownerId) === me;
  const locked = c.price > 0 && !member && !moderator;
  const posts = locked ? [] : await db.collection("posts").find({ communityId: c._id }).sort({ pinned: -1, createdAt: -1 }).limit(30).toArray();
  const events = locked ? [] : await db.collection("events").find({ communityId: c._id, end: { $gt: new Date() } }).sort({ start: 1 }).limit(10).toArray();
  const paid = await db.collection<{ _id: string; expiresAt: Date }>("paid_members").findOne({ _id: `${id}:${me}` });
  const members = await db.collection("users").find({ _id: { $in: c.members } }, { projection: { name: 1 } }).limit(100).toArray();
  return <>
    <div className="card hero">{c.picture && <img className="logo" src={c.picture} alt="" />}<h1>{c.name}</h1>{c.description}<br /><small style={{ color: "#fff" }}>{c.members.length} members</small></div>
    {c.rules && <div className="card"><b>Rules</b><p>{c.rules}</p></div>}
    {member ? <form action={createPost} className="card"><input type="hidden" name="communityId" value={id} /><Composer userId={me} /></form>
      : has(c.banned) ? <p className="card">You were removed from this community.</p>
      : c.price > 0 ? <form action={joinPaid} className="card"><p>Paid community: ₦{c.price.toLocaleString("en-NG")} for {c.days} days. Join to see and write posts.</p><input type="hidden" name="id" value={id} /><Submit>Pay and join</Submit></form>
      : <form action={joinCommunity} className="card"><p>Join to post and comment.</p><input type="hidden" name="id" value={id} /><Submit>Join</Submit></form>}
    {member && c.price > 0 && paid && <form action={joinPaid} className="card"><p>Your membership ends {paid.expiresAt.toDateString()}.</p><input type="hidden" name="id" value={id} /><Submit>Renew: ₦{c.price.toLocaleString("en-NG")}</Submit></form>}
    {String(c.ownerId) === me && canCharge(u as never) && <details className="card"><summary>Membership fee</summary><form action={setMembershipFee}><input type="hidden" name="id" value={id} />
      <label>Fee in ₦ (0 for free)<input name="price" type="number" min={0} defaultValue={c.price ?? 0} required /></label><label>Lasts (days)<input name="days" type="number" min={1} max={730} defaultValue={c.days ?? 30} required /></label><Submit>Save fee</Submit></form></details>}
    {events.length > 0 && <div className="card"><b>Members’ events</b>{events.map((e) => <p key={String(e._id)}><a href={`/events/${e._id}`}>{e.title}</a> · {e.start.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })}</p>)}</div>}
    {String(c.ownerId) === me && canCharge(u as never) && <p><a href="/events">Create a members-only event</a></p>}
    {!locked && !posts.length && <p className="card">No discussions yet. Ask the first question.</p>}
    {posts.map((p) => <PostCard key={String(p._id)} post={p} userId={me} canWrite={member} moderator={moderator} />)}
    {moderator && <details className="card"><summary>Change picture</summary><form action={setPicture}><input type="hidden" name="id" value={id} /><PictureInput /><Submit>Save picture</Submit></form></details>}
    {moderator && <details className="card"><summary>Edit community</summary><form action={editCommunity}><input type="hidden" name="id" value={id} />
      <textarea name="description" aria-label="Description" maxLength={300} defaultValue={c.description} /><textarea name="rules" aria-label="Rules" maxLength={500} defaultValue={c.rules} /><Submit>Save</Submit></form></details>}
    {member && String(c.ownerId) !== me && <form action={leaveCommunity} style={{ marginBottom: 12 }}><input type="hidden" name="id" value={id} /><Submit>Leave community</Submit></form>}
    <details className="card" hidden={locked}><summary>Members</summary>
      {members.map((m) => <div key={String(m._id)} className="row"><p><a href={`/profile/${m._id}`}>{m.name}</a></p>
        {moderator && String(m._id) !== String(c.ownerId) && <form action={removeMember}><input type="hidden" name="communityId" value={id} /><input type="hidden" name="userId" value={String(m._id)} /><Submit>Remove</Submit></form>}</div>)}
    </details>
  </>;
}
