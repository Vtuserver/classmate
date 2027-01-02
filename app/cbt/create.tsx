"use client";
import { useActionState, useState } from "react";
import { createCbt } from "./actions";

const sample = "[SBA] Which organelle produces most ATP?\nA. Nucleus\n*B. Mitochondrion\nC. Ribosome\n\n[MCQ 2] Which are prime numbers?\n*A. 2\nB. 4\n*C. 7\n\n[SHORT] What is the capital of Nigeria?\n= Abuja\n\n[THEORY 10] Explain osmosis.";
export function CreateCbt({ classrooms }: { classrooms: { id: string; name: string }[] }) {
  const [error, action, busy] = useActionState(createCbt, "");
  const [v, setV] = useState({ title: "", questions: "" });
  return <details className="card"><summary>Set a new CBT</summary><form action={action}>
    <input name="title" aria-label="Title" placeholder="Title" required maxLength={120} value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
    <label>Who can take it<select name="communityId"><option value="">Anyone signed in with the link</option>{classrooms.map((c) => <option key={c.id} value={c.id}>Members of {c.name}</option>)}</select></label>
    <label>Questions<textarea name="questions" rows={14} required placeholder={sample} value={v.questions} onChange={(e) => setV({ ...v, questions: e.target.value })} /></label>
    <p><small>Leave a blank line between questions. Start with [SBA], [MCQ], [SHORT] or [THEORY], add marks if more than 1, put * before correct options and = before accepted short answers.</small></p>
    <label>Ask participants for an identifier (optional)<input name="idLabel" maxLength={40} placeholder="e.g. Matric number" /></label>
    <label className="option"><input type="checkbox" name="anonymous" />Hide names when marking; show the identifier only (cannot be changed later)</label>
    <label>Duration in minutes (optional)<input name="duration" type="number" min={0} max={600} /></label>
    <label>Opens (optional, Nigeria time)<input name="opens" type="datetime-local" /></label><label>Closes (optional)<input name="closes" type="datetime-local" /></label>
    <label>Attempts allowed<input name="attempts" type="number" min={1} max={20} defaultValue={1} /></label>
    {[["record", "🎥 Compulsory camera and microphone recording"], ["calculator", "Allow calculator"], ["strict", "Cancel the attempt if the participant leaves the screen"], ["showResults", "Show participants their score after submitting"]].map(([n, l]) =>
      <label key={n} className="option"><input type="checkbox" name={n} />{l}</label>)}
    {error && <p className="error" role="alert">{error}</p>}<button disabled={busy}>{busy ? "Saving…" : "Create CBT"}</button></form></details>;
}
