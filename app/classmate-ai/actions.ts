"use server";
import { planFor } from "@/lib/plans";
import { mongo, requireUser } from "@/lib/server";
import { allow } from "@/lib/limit";

const tasks: Record<string, string> = { explain: "Explain this simply for a student", summary: "Summarise these study notes", quiz: "Write 5 revision questions, with answers at the end, on this", cards: "Make 8 flashcards as Q: and A: lines on this" };

export async function ask(_: string, f: FormData) {
  const u = await requireUser(), task = tasks[String(f.get("task"))], text = String(f.get("text") ?? "").trim().slice(0, 4000);
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY?.trim(), OPENAI_MODEL = process.env.OPENAI_MODEL?.trim();
  if (!OPENAI_API_KEY || !OPENAI_MODEL) return "Classmate AI is not set up yet.";
  if (!task || !text) return "Enter a topic or some notes.";
  const max = (await planFor(u as never)).ai;
  if (!(await allow(`ai:${u._id}`, max, 1440))) return `You have used your ${max} requests for this 24-hour period.`;
  if (!(await allow("ai:everyone", 200, 1440))) return "Classmate AI is busy. Try again tomorrow.";
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(50000),
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: OPENAI_MODEL, max_completion_tokens: 2000, messages: [{ role: "system", content: `You are a study assistant. ${task}. Say when you are unsure.` }, { role: "user", content: text }] }) });
    const data = await res.json();
    if (!res.ok) { console.error("OpenAI", data.error?.message); // Admins see OpenAI's reason so they can fix the setup
      return u.role === "admin" ? `OpenAI error ${res.status} (model "${OPENAI_MODEL}"): ${data.error?.message ?? "no details"}` : "The AI service returned an error. Try again later."; }
    await (await mongo()).db.collection("ai_usage_logs").insertOne({ userId: u._id, tokens: data.usage?.total_tokens, createdAt: new Date() });
    return data.choices[0].message.content || "No answer was returned.";
  } catch { return "The AI service did not respond. Try again."; }
}
