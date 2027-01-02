import { ObjectId } from "mongodb";
import { currentUser, mongo } from "@/lib/server";
import { score, type Question } from "@/lib/cbt";

// Stops a spreadsheet from treating typed text as a formula.
const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const file = (body: string, type: string, name: string) => new Response(body, { headers: { "Content-Type": `${type}; charset=utf-8`, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser(), { id } = await params, want = new URL(req.url).searchParams.get("file");
  if (!u || !/^[a-f0-9]{24}$/.test(id)) return new Response("Not found", { status: 404 });
  const { db } = await mongo(), c = await db.collection("cbts").findOne({ _id: new ObjectId(id), ownerId: u._id });
  if (!c) return new Response("Not found", { status: 404 });
  const questions: Question[] = c.questions, total = questions.reduce((n, q) => n + q.marks, 0);
  if (want === "results") {
    const list = await db.collection("cbt_attempts").find({ cbtId: c._id }, { projection: c.anonymous ? { name: 0, userId: 0 } : {} }).sort(c.anonymous ? { identifier: 1, n: 1 } : { name: 1, n: 1 }).toArray();
    const head = [...(c.anonymous ? [] : ["Name"]), ...(c.idLabel ? [c.idLabel] : []), "Attempt", "Status", ...questions.map((_, i) => `Q${i + 1}`), "Score", "Out of", "Percent", "Unmarked", "Submitted"];
    const rows = list.map((a) => [...(c.anonymous ? [] : [a.name]), ...(c.idLabel ? [a.identifier] : []), a.n, a.status, ...questions.map((_, i) => a.marks?.[i] ?? ""),
      a.marks ? score(a.marks) : "", total, a.marks ? Math.round((score(a.marks) / total) * 100) : "", a.marks?.filter((m: number | null) => m === null).length ?? "",
      a.submittedAt?.toLocaleString("en-NG", { timeZone: "Africa/Lagos" })]);
    return file("\ufeff" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv", "cbt-results.csv");
  }
  const key = want === "key";
  const body = questions.map((q, i) => `<li><p style="white-space:pre-wrap">${esc(q.text)} <small>(${q.marks} mark/s)</small></p>${q.options.map((o, n) =>
    `<div>${key && q.correct.includes(n) ? "<b>✓ " : ""}${String.fromCharCode(65 + n)}. ${esc(o)}${key && q.correct.includes(n) ? "</b>" : ""}</div>`).join("")}${
    key && q.type === "SHORT" ? `<p><b>Answer: ${esc(q.accepted.join(" or "))}</b></p>` : ""}${!key && !q.options.length ? `<div style="height:${q.type === "THEORY" ? 200 : 40}px;border-bottom:1px solid #999"></div>` : ""}</li>`).join("");
  return file(`<!doctype html><meta charset="utf-8"><title>${esc(c.title)}</title><body style="font-family:sans-serif;max-width:720px;margin:auto;padding:20px"><h1>${esc(c.title)}${key ? ": marking scheme" : ""}</h1>
<p>${c.duration ? `Time: ${c.duration} minutes. ` : ""}Total marks: ${total}</p>${key ? "" : `<p>Name: ______________ ${c.idLabel ? `&nbsp; ${esc(c.idLabel)}: ______________` : ""}</p>`}<ol>${body}</ol></body>`, "text/html", key ? "marking-scheme.html" : "question-paper.html");
}
