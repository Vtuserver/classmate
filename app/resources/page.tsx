import { saveResource, flag } from "@/app/extra-actions";
import { requireUser, mongo } from "@/lib/server";
import { addResource, deleteResource } from "@/app/more-actions";
import { Submit } from "@/app/ui";

export default async function Resources({ searchParams }: { searchParams: Promise<{ q?: string; error?: string; saved?: string }> }) {
  const u = await requireUser(), sp = await searchParams;
  const q = String(sp.q ?? "").slice(0, 50), match = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const list = await (await mongo()).db.collection("resources").find({ ...(sp.saved ? { savedBy: u._id } : {}), $or: [{ title: match }, { subject: match }, { category: match }] }).sort({ createdAt: -1 }).limit(50).toArray();
  return <><h1>Resources</h1><p><a href="/resources">All</a> · <a href="/resources?saved=1">Saved</a></p>
    {sp.error && <p className="error" role="alert">{sp.error}</p>}
    <form className="card"><input name="q" aria-label="Search resources" placeholder="Title, subject or category" defaultValue={q} /><button>Search</button></form>
    <details className="card"><summary>Share a resource</summary><form action={addResource}>
      <input name="title" aria-label="Title" placeholder="Title" required maxLength={150} /><input name="subject" aria-label="Subject" placeholder="Subject" maxLength={60} />
      <select name="category" aria-label="Category">{["Lecture notes", "Past questions", "Study guide", "Research paper", "Tutorial", "Other"].map((c) => <option key={c}>{c}</option>)}</select>
      <input name="link" type="url" aria-label="Link" placeholder="https:// link, such as Google Drive" required maxLength={500} />
      <p><label><input type="checkbox" name="rights" required style={{ width: "auto" }} /> I have permission to share this</label></p><Submit>Share</Submit></form></details>
    {!list.length && <p className="card">No resources found.</p>}
    {list.map((r) => <div key={String(r._id)} className="card"><b><a href={r.link} target="_blank" rel="noopener noreferrer nofollow">{r.title}</a></b><br />
      <small>{[r.category, r.subject, r.author].filter(Boolean).join(" · ")}</small>
      {(() => { const saved = (r.savedBy ?? []).some((x: unknown) => String(x) === String(u._id)); return <form action={saveResource}><input type="hidden" name="id" value={String(r._id)} /><input type="hidden" name="saved" value={saved ? "1" : ""} /><Submit>{saved ? "Unsave" : "Save"}</Submit></form>; })()}
      <form action={flag}><input type="hidden" name="kind" value="resources" /><input type="hidden" name="id" value={String(r._id)} /><Submit>Report</Submit></form>
      {(u.role === "admin" || String(r.authorId) === String(u._id)) && <details><summary>Delete</summary><form action={deleteResource}><input type="hidden" name="id" value={String(r._id)} /><Submit>Confirm delete</Submit></form></details>}</div>)}</>;
}
