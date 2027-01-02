import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { score, type Question } from "@/lib/cbt";
import { manage } from "../../actions";

export default async function Results({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo(), c = await db.collection("cbts").findOne({ _id: new ObjectId(id), ownerId: u._id });
  if (!c) notFound();
  const list = await db.collection("cbt_attempts").find({ cbtId: c._id }).sort({ name: 1, n: 1 }).limit(500).toArray();
  const total = c.questions.reduce((n: number, q: Question) => n + q.marks, 0), hidden = (a: string) => <><input type="hidden" name="id" value={id} /><input type="hidden" name="attempt" value={a} /></>;
  return <><h1>{c.title}: results</h1><p className="card">Share this link: {process.env.APP_URL?.replace(/\/$/, "")}/cbt/{id}</p>
    {!list.length && <p className="card">No attempts yet.</p>}
    {list.map((a) => <div key={String(a._id)} className="card"><b>{a.name}</b> · attempt {a.n} · {a.status}{a.marks && ` · ${score(a.marks)}/${total}`}
      {a.marks && <details><summary>Review and mark</summary><form action={manage}>{hidden(String(a._id))}
        {c.questions.map((q: Question, i: number) => (q.type === "THEORY" || q.type === "SHORT") && <label key={i}>{i + 1}. {q.text}<p style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}>{a.answers[i] || "(no answer)"}</p>
          <input name={`m${i}`} type="number" step="0.5" min={0} max={q.marks} defaultValue={a.marks[i] ?? ""} placeholder={`Mark out of ${q.marks}`} /></label>)}
        <button name="act" value="mark">Save marks</button></form></details>}
      <form action={manage}>{hidden(String(a._id))}<button className="like" name="act" value="reset">Remove attempt (allows a retake)</button></form></div>)}
    <details className="card"><summary>Delete this CBT</summary><form action={manage}><input type="hidden" name="id" value={id} /><button name="act" value="delete">Delete with all results</button></form></details></>;
}
