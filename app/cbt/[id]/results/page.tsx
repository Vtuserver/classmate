import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { score, type Question, type Answer } from "@/lib/cbt";
import { manage } from "../../actions";

const letters = (a: Answer) => Array.isArray(a) ? a.map((n) => String.fromCharCode(65 + n)).join(", ") : a;

export default async function Results({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo(), c = await db.collection("cbts").findOne({ _id: new ObjectId(id), ownerId: u._id });
  if (!c) notFound();
  // With anonymous marking, names never leave the database
  const list = await db.collection("cbt_attempts").find({ cbtId: c._id }, { projection: c.anonymous ? { name: 0, userId: 0 } : {} })
    .sort(c.anonymous ? { identifier: 1, n: 1 } : { name: 1, n: 1 }).limit(500).toArray();
  const videos = c.record ? await db.collection("cbt_videos").find({ cbtId: c._id }).sort({ createdAt: 1 }).toArray() : [];
  const marked = list.filter((a) => a.marks).map((a) => score(a.marks));
  const total = c.questions.reduce((n: number, q: Question) => n + q.marks, 0), hidden = (a: string) => <><input type="hidden" name="id" value={id} /><input type="hidden" name="attempt" value={a} /></>;
  return <><h1>{c.title}: results</h1><p className="card">Share this link: {process.env.APP_URL?.replace(/\/$/, "")}/cbt/{id}{c.anonymous && <><br /><b>Anonymous marking is on.</b></>}</p>
    <p className="card">Download: <a href={`/cbt/${id}/download?file=results`}>Results sheet (Excel/CSV)</a> · <a href={`/cbt/${id}/download?file=paper`}>Question paper</a> · <a href={`/cbt/${id}/download?file=key`}>Marking scheme</a></p>
    <div className="card cbt-facts">{[[list.length, "Attempts"], [marked.length ? (marked.reduce((x, y) => x + y, 0) / marked.length).toFixed(1) : "–", "Average score"], [marked.length ? Math.max(...marked) : "–", "Highest"], [list.filter((a) => a.marks?.includes(null)).length, "To mark"]].map(([v, l]) => <div key={String(l)}><b>{v}</b>{l}</div>)}</div>
    {!list.length && <p className="card">No attempts yet.</p>}
    {list.map((a) => <div key={String(a._id)} className="card"><b>{c.anonymous ? a.identifier : a.name}</b>{!c.anonymous && a.identifier && ` (${a.identifier})`} · attempt {a.n} · {a.status}{a.marks && ` · ${score(a.marks)}/${total}`}{a.marks?.includes(null) && " · needs marking"}
      {a.marks && <details><summary>Review and mark</summary><form action={manage}>{hidden(String(a._id))}
        {c.questions.map((q: Question, i: number) => <label key={i} style={{ display: "block", marginBottom: 14 }}>{i + 1}. {q.text}
          <p style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}>Answer: {letters(a.answers[i]) || "(no answer)"}{q.type !== "THEORY" && <><br />Expected: {q.type === "SHORT" ? q.accepted.join(" or ") : letters(q.correct)}</>}</p>
          <input name={`m${i}`} type="number" step="any" min={0} max={q.marks} defaultValue={a.marks[i] ?? ""} placeholder={`Mark out of ${q.marks}`} /></label>)}
        <button name="act" value="mark">Save marks</button></form></details>}
      {c.record && (() => { const clips = videos.filter((v) => String(v.attemptId) === String(a._id)); return <details><summary>🎥 Recording ({clips.length} clip/s){!clips.length && " · none received"}</summary>
        {clips.map((v, i) => <div key={v.url}><small>Minute {i + 1}</small><video className="media" src={v.url} controls preload="none" /></div>)}</details>; })()}
      <form action={manage}>{hidden(String(a._id))}<button className="like" name="act" value="reset">Remove attempt (allows a retake)</button></form></div>)}
    <details className="card"><summary>Delete this CBT</summary><form action={manage}><input type="hidden" name="id" value={id} /><button name="act" value="delete">Delete with all results</button></form></details></>;
}
