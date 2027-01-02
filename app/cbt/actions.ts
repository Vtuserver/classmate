"use server";
import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { mongo, requireUser } from "@/lib/server";
import { canCharge } from "@/lib/paid";
import { parseQuestions, canTake, finish, type Answer } from "@/lib/cbt";

const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const oid = (s: string) => (/^[a-f0-9]{24}$/.test(s) ? new ObjectId(s) : redirect("/cbt"));
const when = (s: string) => (s ? new Date(s + "+01:00") : null);

export async function createCbt(_: string, f: FormData) {
  const u = await requireUser();
  if (!canCharge(u as never)) return "Only Professional and Principal accounts can set a CBT.";
  const { db } = await mongo(), group = text(f, "communityId"), title = text(f, "title", 120);
  if (group && !(await db.collection("communities").findOne({ _id: oid(group), ownerId: u._id }))) return "Choose one of your own classrooms.";
  let questions;
  try { questions = parseQuestions(text(f, "questions", 60000)); } catch (e) { return (e as Error).message; }
  const duration = Number(f.get("duration") || 0), attempts = Number(f.get("attempts") || 1), opens = when(text(f, "opens")), closes = when(text(f, "closes"));
  if (!title || !questions.length || questions.length > 200) return "Add a title and 1 to 200 questions.";
  if (!Number.isInteger(duration) || duration < 0 || duration > 600 || !Number.isInteger(attempts) || attempts < 1 || attempts > 20) return "Check the duration and attempts.";
  if (opens && closes && closes <= opens) return "The closing time must be after the opening time.";
  const r = await db.collection("cbts").insertOne({ title, questions, duration, attempts, opens, closes, communityId: group ? new ObjectId(group) : null, ownerId: u._id, owner: u.name,
    calculator: !!f.get("calculator"), strict: !!f.get("strict"), showResults: !!f.get("showResults"), createdAt: new Date() });
  redirect(`/cbt/${r.insertedId}`);
}
export async function startCbt(f: FormData) {
  const u = await requireUser(), id = text(f, "id"), { db } = await mongo();
  const cbt = await db.collection("cbts").findOne({ _id: oid(id) }), now = new Date();
  if (!cbt || !(await canTake(cbt, u as never)) || (cbt.opens && now < cbt.opens) || (cbt.closes && now > cbt.closes)) redirect(`/cbt/${id}`);
  const col = db.collection("cbt_attempts");
  await col.createIndex({ cbtId: 1, userId: 1, n: 1 }, { unique: true });
  const mine = await col.find({ cbtId: cbt._id, userId: u._id }).sort({ n: -1 }).toArray();
  if (!mine.some((a) => a.status === "open") && mine.length < cbt.attempts) {
    const timed = cbt.duration ? new Date(now.getTime() + cbt.duration * 60000) : null;
    const deadline = timed && cbt.closes ? (timed < cbt.closes ? timed : cbt.closes) : timed ?? cbt.closes;
    // The unique index stops a double tap from using two attempts
    await col.insertOne({ cbtId: cbt._id, userId: u._id, name: u.name, n: (mine[0]?.n ?? 0) + 1, status: "open", answers: [], startedAt: now, deadline }).catch(() => {});
  }
  revalidatePath(`/cbt/${id}`);
}
async function openAttempt(id: string) {
  const u = await requireUser();
  return (await mongo()).db.collection("cbt_attempts").findOne({ _id: oid(id), userId: u._id, status: "open" });
}
const tidy = (answers: Answer[]) => answers.slice(0, 200).map((a) => (typeof a === "string" ? a.slice(0, 5000) : Array.isArray(a) ? a.filter(Number.isInteger).slice(0, 8) : null));
const late = (d?: Date) => !!d && Date.now() > d.getTime() + 30000;

export async function saveAnswers(id: string, answers: Answer[]) {
  const a = await openAttempt(id);
  if (a && !late(a.deadline)) await (await mongo()).db.collection("cbt_attempts").updateOne({ _id: a._id, status: "open" }, { $set: { answers: tidy(answers) } });
}
export async function submitCbt(id: string, answers: Answer[]) {
  const a = await openAttempt(id);
  // After the deadline only what was saved in time counts
  if (a) await finish(a, late(a.deadline) ? a.answers : tidy(answers));
  revalidatePath("/cbt", "layout");
}
export async function manage(f: FormData) {
  const u = await requireUser(), id = text(f, "id"), act = text(f, "act"), { db } = await mongo();
  const cbt = await db.collection("cbts").findOne({ _id: oid(id), ownerId: u._id });
  if (!cbt) return;
  if (act === "delete") { await db.collection("cbts").deleteOne({ _id: cbt._id }); await db.collection("cbt_attempts").deleteMany({ cbtId: cbt._id }); redirect("/cbt"); }
  const key = { _id: oid(text(f, "attempt")), cbtId: cbt._id };
  if (act === "reset") await db.collection("cbt_attempts").deleteOne(key);
  if (act === "mark") {
    const a = await db.collection("cbt_attempts").findOne(key);
    if (a?.marks) await db.collection("cbt_attempts").updateOne(key, { $set: { marks: a.marks.map((m: number | null, i: number) => {
      const v = f.get(`m${i}`);
      return v === null || v === "" ? m : Math.min(Math.max(Number(v) || 0, 0), cbt.questions[i].marks);
    }) } });
  }
  revalidatePath(`/cbt/${id}/results`);
}
