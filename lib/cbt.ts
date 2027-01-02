import type { Document, ObjectId } from "mongodb";
import { mongo } from "./server";

export type Question = { type: "SBA" | "MCQ" | "SHORT" | "THEORY"; text: string; marks: number; options: string[]; correct: number[]; accepted: string[] };
export type Answer = number[] | string | null;

export function parseQuestions(raw: string): Question[] {
  return raw.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((block, i) => {
    const [first, ...rest] = block.split("\n").map((l) => l.trim()), head = first.match(/^\[(SBA|MCQ|SHORT|THEORY)(?:\s+(\d{1,3}))?\]\s*(.+)$/i);
    const fail = (why: string) => { throw new Error(`Question ${i + 1}: ${why}`); };
    if (!head) fail("start with [SBA], [MCQ], [SHORT] or [THEORY], then the question");
    const q: Question = { type: head![1].toUpperCase() as Question["type"], marks: Number(head![2] || 1), text: head![3], options: [], correct: [], accepted: [] };
    for (const line of rest) {
      const option = line.match(/^(\*?)\s*[A-H][.)]\s*(.+)$/);
      if ((q.type === "SBA" || q.type === "MCQ") && option) { if (option[1]) q.correct.push(q.options.length); q.options.push(option[2]); }
      else if (q.type === "SHORT" && line.startsWith("=")) q.accepted.push(...line.slice(1).split("|").map((a) => a.trim()).filter(Boolean));
      else q.text += "\n" + line;
    }
    if ((q.type === "SBA" || q.type === "MCQ") && (q.options.length < 2 || !q.correct.length)) fail("needs options A, B… with * before the correct one");
    if (q.type === "SBA" && q.correct.length !== 1) fail("a single best answer needs exactly one *");
    if (q.type === "SHORT" && !q.accepted.length) fail("add a line such as = Abuja");
    return q;
  });
}
const clean = (s: string) => s.toLowerCase().replace(/\s+/g, " ").replace(/[.!]+$/, "").trim();
// null means the setter still has to mark it
export function grade(questions: Question[], answers: Answer[]): (number | null)[] {
  return questions.map((q, i) => {
    const a = answers[i];
    if (q.type === "THEORY") return typeof a === "string" && a.trim() ? null : 0;
    if (q.type === "SHORT") return typeof a === "string" && q.accepted.some((x) => clean(x) === clean(a)) ? q.marks : 0;
    return Array.isArray(a) && a.length === q.correct.length && q.correct.every((c) => a.includes(c)) ? q.marks : 0;
  });
}
export async function canTake(cbt: Document, u: { _id: ObjectId; role?: string }) {
  if (!cbt.communityId || u.role === "admin" || String(cbt.ownerId) === String(u._id)) return true;
  return !!(await (await mongo()).db.collection("communities").findOne({ _id: cbt.communityId, members: u._id }));
}
export async function finish(attempt: Document, answers: Answer[] = attempt.answers) {
  const { db } = await mongo(), cbt = await db.collection("cbts").findOne({ _id: attempt.cbtId });
  const marks = grade(cbt!.questions, answers);
  await db.collection("cbt_attempts").updateOne({ _id: attempt._id, status: "open" }, { $set: { status: "submitted", answers, marks, submittedAt: new Date() } });
}
export const score = (marks: (number | null)[] = []) => marks.reduce<number>((n, m) => n + (m ?? 0), 0);
