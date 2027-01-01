import { hiddenCommunities } from "@/lib/paid";
import { setUsername } from "@/app/profile-actions";
import { planFor } from "@/lib/plans";
import { Media } from "@/app/media";
import { uploadPhoto } from "@/app/photo/actions";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { saveProfile, toggleFollow } from "@/app/profile-actions";
import { Submit } from "@/app/ui";

export default async function Profile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  const me = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo(), _id = new ObjectId(id);
  // Only public fields: never send email or password to the page
  const p = await db.collection("users").findOne({ _id }, { projection: { name: 1, bio: 1, university: 1, discipline: 1, level: 1, verified: 1, username: 1, photo: 1, plusTier: 1, plusUntil: 1 } });
  if (!p) notFound();
  const follows = db.collection("follows");
  const [followers, following, mine, posts] = await Promise.all([
    follows.countDocuments({ followingId: _id }), follows.countDocuments({ followerId: _id }),
    follows.countDocuments({ followerId: me._id, followingId: _id }),
    db.collection("posts").find({ authorId: _id, communityId: { $nin: await hiddenCommunities(me as never) } }).sort({ createdAt: -1 }).limit(10).toArray(),
  ]);
  return <>
    <div className="card hero">{p.photo && <img src={p.photo} alt="" width={96} height={96} style={{ borderRadius: "50%", objectFit: "cover" }} />}<h1>{p.name}{p.verified && " ✓"}</h1>{p.username && <p>@{p.username}</p>}{[p.discipline, p.level, p.university].filter(Boolean).join(" · ")}<br /><a href={`/profile/${id}/people`} style={{ color: "#FFC928" }}>{followers} followers · {following} following</a></div>
    {p.bio && <p className="card">{p.bio}</p>}
    {String(me._id) === id ? <details className="card"><summary>Edit profile</summary><form action={saveProfile}>
      {([["university", "University or institution", 120], ["discipline", "Academic discipline", 100], ["level", "Academic level", 50]] as const).map(([k, label, max]) =>
        <input key={k} name={k} aria-label={label} placeholder={label} maxLength={max} defaultValue={p[k]} />)}
      <textarea name="bio" aria-label="Biography" placeholder="About you" maxLength={300} defaultValue={p.bio} /><Submit>Save</Submit></form></details>
      : <form action={toggleFollow} className="card"><a className="cta" href={`/messages/${id}`}>Message</a>{" "}<input type="hidden" name="id" value={id} /><Submit>{mine ? "Unfollow" : "Follow"}</Submit></form>}
    {String(me._id) === id && <form action={uploadPhoto} className="card"><label>Profile photo (under 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label><Submit>Upload photo</Submit></form>}
    {!mine && followers >= (await planFor(p as never)).followers && <p className="card">This account has reached its follower limit.</p>}
    {String(me._id) === id && <form action={setUsername} className="card"><label>Username<input name="username" defaultValue={p.username} placeholder="Choose a username" pattern="[A-Za-z0-9_]{3,20}" required /></label><Submit>Save username</Submit></form>}
    {message && <p className="card" role="status">{message}</p>}
    <h2>Recent posts</h2>
    {!posts.length && <p className="card">No posts yet.</p>}
    {posts.map((x) => <div key={String(x._id)} className="card" style={{ whiteSpace: "pre-wrap" }}>{x.body}<Media items={x.media} /></div>)}
  </>;
}
