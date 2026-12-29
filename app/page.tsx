import { Report } from "@/app/report";
import { currentUser, mongo } from "@/lib/server";
import { Submit, Composer, Like } from "./ui";
import { register, login, logout, createPost, toggleLike, comment } from "./actions";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await currentUser(), { error } = await searchParams;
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
  const posts = await db.collection("posts").find({ communityId: null }).sort({ createdAt: -1 }).limit(30).toArray();
  const top = await db.collection("communities").aggregate([{ $addFields: { size: { $size: "$members" } } }, { $sort: { size: -1 } }, { $limit: 5 }]).toArray();
  return <div className="columns"><div>
    <div className="card hero"><h1>Welcome to Classmate, {u.name}!</h1>Your academic community, always.<br />
      <a className="cta" href="/communities">Join a study community</a>{u.role === "admin" && <a className="cta" href="/admin/revenue">Revenue dashboard</a>}{u.role === "admin" && <a className="cta" href="/admin/reports">Reports</a>}</div>
    <form action={createPost} className="card"><Composer /></form>
    {!posts.length && <p className="card">No posts yet. Publish the first one.</p>}
    {posts.map((p) => <article key={String(p._id)} className="card">
      <div className="row start"><span className="avatar" aria-hidden>{p.author[0].toUpperCase()}</span>
        <div><b><a href={`/profile/${p.authorId}`}>{p.author}</a></b><br /><small>{p.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })}</small></div></div>
      <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
      <Like id={String(p._id)} count={p.likes.length} liked={p.likes.some((x: unknown) => String(x) === String(u._id))} action={toggleLike} />
      <Report id={String(p._id)} />
      <details><summary>Comments ({p.comments.length})</summary>
        {p.comments.map((c: { author: string; body: string }, i: number) => <p key={i}><b>{c.author}:</b> {c.body}</p>)}
        <form action={comment}><input type="hidden" name="id" value={String(p._id)} /><input name="body" aria-label="Comment" placeholder="Write a comment" required maxLength={500} /><Submit>Comment</Submit></form>
      </details>
    </article>)}
    <form action={logout}><Submit>Log out</Submit></form>
  </div>
  <aside className="card"><h2>Popular communities</h2>
    {top.map((c) => <p key={String(c._id)}><b>{c.name}</b><br /><small>{c.size} members</small></p>)}
    <a href="/communities">{top.length ? "See all communities" : "Create the first community"}</a></aside>
  </div>;
}
