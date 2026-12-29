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
  const posts = await db.collection("posts").find({ communityId: c._id }).sort({ createdAt: -1 }).limit(30).toArray();
  const members = await db.collection("users").find({ _id: { $in: c.members } }, { projection: { name: 1 } }).limit(100).toArray();
  return <>
    <div className="card hero"><h1>{c.name}</h1>{c.description}<br /><small style={{ color: "#fff" }}>{c.members.length} members</small></div>
    {c.rules && <div className="card"><b>Rules</b><p>{c.rules}</p></div>}
    {member ? <form action={createPost} className="card"><input type="hidden" name="communityId" value={id} /><Composer /></form>
      : has(c.banned) ? <p className="card">You were removed from this community.</p>
      : <form action={joinCommunity} className="card"><p>Join to post and comment.</p><input type="hidden" name="id" value={id} /><Submit>Join</Submit></form>}
    {!posts.length && <p className="card">No discussions yet. Ask the first question.</p>}
    {posts.map((p) => <article key={String(p._id)} className="card">
      <b><a href={`/profile/${p.authorId}`}>{p.author}</a></b><p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
      <Like id={String(p._id)} count={p.likes.length} liked={has(p.likes)} action={toggleLike} />
      <Report id={String(p._id)} />
      <details><summary>Comments ({p.comments.length})</summary>
        {p.comments.map((m: { author: string; body: string }, i: number) => <p key={i}><b>{m.author}:</b> {m.body}</p>)}
        {member && <form action={comment}><input type="hidden" name="id" value={String(p._id)} /><input name="body" aria-label="Comment" placeholder="Write a comment" required maxLength={500} /><Submit>Comment</Submit></form>}
      </details>
      {moderator && <details><summary>Delete post</summary><form action={deletePost}><input type="hidden" name="id" value={String(p._id)} /><Submit>Confirm delete</Submit></form></details>}
    </article>)}
    <details className="card"><summary>Members</summary>
      {members.map((m) => <div key={String(m._id)} className="row"><p><a href={`/profile/${m._id}`}>{m.name}</a></p>
        {moderator && String(m._id) !== String(c.ownerId) && <form action={removeMember}><input type="hidden" name="communityId" value={id} /><input type="hidden" name="userId" value={String(m._id)} /><Submit>Remove</Submit></form>}</div>)}
    </details>
  </>;
}
