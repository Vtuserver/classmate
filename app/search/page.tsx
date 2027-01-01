import { hiddenCommunities } from "@/lib/paid";
import { requireUser, mongo } from "@/lib/server";
import { PostCard } from "@/app/post";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const u = await requireUser(), sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 50), type = String(sp.type ?? "all");
  // Escape the text so it is matched literally, never run as a pattern
  const match = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const { db } = await mongo();
  const want = (t: string) => q.length >= 2 && (type === "all" || type === t);
  const [people, communities, posts] = await Promise.all([
    want("people") ? db.collection("users").find({ $or: [{ name: match }, { username: match }, { university: match }, { discipline: match }] },
      { projection: { name: 1, username: 1, university: 1, discipline: 1 } }).limit(10).toArray() : [],
    want("communities") ? db.collection("communities").find({ $or: [{ name: match }, { description: match }] }).limit(10).toArray() : [],
    want("posts") ? db.collection("posts").find({ body: match, communityId: { $nin: await hiddenCommunities(u as never) } }).sort({ createdAt: -1 }).limit(10).toArray() : [],
  ]);
  return <>
    <h1>Search</h1>
    <form className="card" role="search">
      <input name="q" type="search" aria-label="Search" placeholder="Name, institution, course or topic" defaultValue={q} minLength={2} maxLength={50} required />
      <select name="type" aria-label="Show" defaultValue={type}><option value="all">Everything</option><option value="people">People</option><option value="communities">Communities</option><option value="posts">Posts</option></select>{" "}
      <button>Search</button>
    </form>
    {q.length >= 2 && !people.length && !communities.length && !posts.length && <p className="card">No results for “{q}”.</p>}
    {!!people.length && <h2>People</h2>}
    {people.map((p) => <p key={String(p._id)} className="card"><b><a href={`/profile/${p._id}`}>{p.name}</a></b>{p.username && ` @${p.username}`}<br /><small>{[p.discipline, p.university].filter(Boolean).join(" · ")}</small></p>)}
    {!!communities.length && <h2>Communities</h2>}
    {communities.map((c) => <p key={String(c._id)} className="card"><b><a href={`/communities/${c._id}`}>{c.name}</a></b><br /><small>{c.members.length} members</small></p>)}
    {!!posts.length && <h2>Posts</h2>}
    {posts.map((p) => <PostCard key={String(p._id)} post={p} userId={String(u._id)} canWrite={!p.communityId} />)}
  </>;
}
