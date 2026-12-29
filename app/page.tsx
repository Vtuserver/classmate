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
  return <div className="columns"><div>
    <div className="card hero"><h1>Welcome to Classmate, {u.name}!</h1>Your academic community, always.<br />
      <a className="cta" href="/communities">Join a study community</a><a className="cta" href="/events">Events</a><a className="cta" href="/study-plan">Study plan</a><a className="cta" href="/messages">Messages</a><a className="cta" href="/resources">Resources</a><a className="cta" href="/settings">Settings</a>{u.role === "admin" && <a className="cta" href="/admin/announcements">Announce</a>}{u.role === "admin" && <a className="cta" href="/admin/flags">Flags</a>}{u.role === "admin" && <a className="cta" href="/admin/tickets">Ticket sales</a>}<a className="cta" href="/classmate-ai">Classmate AI</a><p><a className="cta" href="/about">About</a><a className="cta" href="/features">Features</a></p>{u.role === "admin" && <a className="cta" href="/admin/revenue">Revenue dashboard</a>}{u.role === "admin" && <a className="cta" href="/admin/reports">Reports</a>}{u.role === "admin" && <a className="cta" href="/admin/users">Users</a>}</div>
    {news && <p className="card"><b>Announcement:</b> {news.body}</p>}
    <form action={createPost} className="card"><Composer /></form>
    <div className="row start" style={{ marginBottom: 12 }}>{[["", "All"], ["following", "Following"], ["saved", "Saved"]].map(([key, label]) =>
      <a key={label} className="cta" style={(feed ?? "") === key ? undefined : { background: "#eee9fc" }} aria-current={(feed ?? "") === key ? "page" : undefined} href={key ? `/?feed=${key}` : "/"}>{label}</a>)}</div>
    {!posts.length && <p className="card">Nothing here yet.</p>}
    {posts.map((p) => <PostCard key={String(p._id)} post={p} userId={String(u._id)} canWrite={!p.communityId} />)}
    <form action={logout}><Submit>Log out</Submit></form>
  </div>
  <aside className="card">{!!mates.length && <><h2>Suggested classmates</h2>{mates.map((m) => <p key={String(m._id)}><a href={`/profile/${m._id}`}>{m.name}</a></p>)}</>}<h2>Popular communities</h2>
    {top.map((c) => <p key={String(c._id)}><b>{c.name}</b><br /><small>{c.size} members</small></p>)}
    <a href="/communities">{top.length ? "See all communities" : "Create the first community"}</a></aside>
  </div>;
}
