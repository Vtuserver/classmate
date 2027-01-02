import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { canTake, finish, score, type Question } from "@/lib/cbt";
import { startCbt } from "../actions";
import { Proctor } from "../proctor";

export default async function Cbt({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const { db } = await mongo(), c = await db.collection("cbts").findOne({ _id: new ObjectId(id) });
  if (!c || !(await canTake(c, u as never))) notFound();
  const col = db.collection("cbt_attempts"), key = { cbtId: c._id, userId: u._id };
  for (const a of await col.find({ ...key, status: "open", deadline: { $lt: new Date(Date.now() - 30000) } }).toArray()) await finish(a);
  const mine = await col.find(key).sort({ n: 1 }).toArray(), open = mine.find((a) => a.status === "open");
  if (open) return <><h1>{c.title}</h1>
    {/* Only question text and options are sent; never the answers */}
    <Proctor record={!!c.record} key={String(open._id)} attempt={String(open._id)} saved={open.answers} strict={c.strict} calculator={c.calculator}
      left={open.deadline ? Math.max(0, Math.round((open.deadline.getTime() - Date.now()) / 1000)) : null}
      questions={c.questions.map(({ type, text, marks, options }: Question) => ({ type, text, marks, options }))} /></>;
  const now = new Date(), total = c.questions.reduce((n: number, q: Question) => n + q.marks, 0);
  const show = (d: Date) => d.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });
  return <><div className="card hero cbt-hero"><small>Set by {c.owner}</small><h1>📝 {c.title}</h1></div>
  <div className="card"><div className="cbt-facts">{[[c.questions.length, "Questions"], [total, "Marks"], [c.duration || "∞", "Minutes"], [`${mine.length}/${c.attempts}`, "Attempts used"]].map(([v, l]) => <div key={String(l)}><b>{v}</b>{l}</div>)}</div>
    {c.calculator && <p>🧮 A calculator is provided.</p>}{c.record && <p className="error">🎥 Your camera and microphone are recorded for the whole exam. The setter can watch the recording. Use good light and stay in view.</p>}
    {c.opens && <p>Opens: {show(c.opens)}</p>}{c.closes && <p>Closes: {show(c.closes)}</p>}
    {c.strict && <p className="error">Strict mode: leaving this screen, switching apps or reloading cancels your attempt. Silence calls and notifications first.</p>}
    {c.opens && now < c.opens ? <p>Not open yet.</p> : c.closes && now > c.closes ? <p>Closed.</p> : mine.length >= c.attempts ? <p>No attempts left.</p>
      : <form action={startCbt}><input type="hidden" name="id" value={id} />{c.idLabel && !mine[0]?.identifier && <label>{c.idLabel}<input name="identifier" required maxLength={40} autoComplete="off" /></label>}
        {c.record && <label className="option"><input type="checkbox" name="consent" required />I agree to be video and audio recorded</label>}
        {error && <p className="error" role="alert">{error}</p>}<button>Start CBT</button></form>}</div>
    {mine.map((a) => <p key={String(a._id)} className="card">Attempt {a.n}: {a.status}
      {a.status === "submitted" && c.showResults && <> · score {score(a.marks)}/{total}{a.marks.includes(null) && " (some answers still to be marked)"}</>}</p>)}</>;
}
