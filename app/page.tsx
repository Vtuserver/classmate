import { Media } from "@/app/media";
import { PostCard } from "@/app/post";
import { Report } from "@/app/report";
import { currentUser, mongo } from "@/lib/server";
import { Submit, Composer, Like } from "./ui";
import { register, login, logout, createPost, toggleLike, comment } from "./actions";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string; feed?: string }> }) {
  const u = await currentUser(), { error, feed } = await searchParams;
  if (!u) return <>
    <div className="card hero"><h1>Learn. Connect. Grow.</h1>Your academic community, always.</div>
    {error && <p className="error" role="alert">{error}</p>}
    <form action={login} className="card"><h2>Log in</h2>
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required /><Submit>Log in</Submit> <a href="/forgot-password">Forgot password?</a></form>
    <form action={register} className="card"><h2>Create account</h2>
      <input name="name" placeholder="Full name" required /><input name="university" placeholder="University or institution" />
      <input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password (8+ characters)" minLength={8} maxLength={72} required /><p><small>By creating an account you accept the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</small></p><Submit>Create account</Submit></form>
  </>;
  const { db } = await mongo();
  const followed = feed === "following" ? (await db.collection("follows").find({ followerId: u._id }).toArray()).map((x) => x.followingId) : [];
  const filter = feed === "saved" ? { savedBy: u._id } : feed === "following" ? { communityId: null, authorId: { $in: followed } } : { communityId: null };
  const posts = await db.collection("posts").find(filter).sort({ createdAt: -1 }).limit(30).toArray();
  const top = await db.collection("communities").aggregate([{ $addFields: { size: { $size: "$members" } } }, { $sort: { size: -1 } }, { $limit: 5 }]).toArray();
  const news = await db.collection("platform_announcements").findOne({}, { sort: { createdAt: -1 } });
  const mine = (await db.collection("follows").find({ followerId: u._id }).toArray()).map((x) => x.followingId);
  const mates = u.university ? await db.collection("users").find({ university: u.university, _id: { $nin: [u._id, ...mine] }, suspended: { $ne: true } }, { projection: { name: 1 } }).limit(5).toArray() : [];
  const soon = await db.collection("events").find({ end: { $gt: new Date() } }).sort({ start: 1 }).limit(3).toArray();
  return <div className="columns"><div>
    <div className="card hero"><h1>Welcome to Classmate, {u.name}!</h1>Your academic community, always.<br />
      <a className="cta" href="/communities">Join a study community</a><a className="cta" href="/resources">Share resources</a></div>
    {news && <div className="card"><b>Announcement:</b> {news.body}<Media items={news.media} /></div>}
    <form action={createPost} className="card"><Composer userId={String(u._id)} /></form>
    <div className="row start" style={{ marginBottom: 12 }}>{[["", "All"], ["following", "Following"], ["saved", "Saved"]].map(([key, label]) =>
      <a key={label} className="cta" style={(feed ?? "") === key ? undefined : { background: "#eee9fc" }} aria-current={(feed ?? "") === key ? "page" : undefined} href={key ? `/?feed=${key}` : "/"}>{label}</a>)}</div>
    {!posts.length && <p className="card">Nothing here yet.</p>}
    {posts.map((p) => <PostCard key={String(p._id)} post={p} userId={String(u._id)} canWrite={!p.communityId} />)}
    <form action={logout}><Submit>Log out</Submit></form>
  </div>
  <aside className="card"><h2>Quick actions</h2><p><a href="/communities">Create community</a><br /><a href="/resources">Share a resource</a><br /><a href="/events">Create event</a><br /><a href="/study-plan">Plan your study</a></p>
    {!!soon.length && <><h2>Upcoming events</h2>{soon.map((e) => <p key={String(e._id)}><a href={`/events/${e._id}`}>{e.title}</a><br /><small>{e.start.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })}</small></p>)}</>}{!!mates.length && <><h2>Suggested classmates</h2>{mates.map((m) => <p key={String(m._id)}><a href={`/profile/${m._id}`}>{m.name}</a></p>)}</>}<h2>Popular communities</h2>
    {top.map((c) => <p key={String(c._id)}><b>{c.name}</b><br /><small>{c.size} members</small></p>)}
    <a href="/communities">{top.length ? "See all communities" : "Create the first community"}</a></aside>
  </div>;
}
