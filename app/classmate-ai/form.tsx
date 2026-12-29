"use client";
import { useActionState } from "react";
import { ask } from "./actions";
import { Submit } from "@/app/ui";

export function AiForm() {
  const [answer, action] = useActionState(ask, "");
  return <><form action={action} className="card">
    <select name="task" aria-label="Task"><option value="explain">Explain a concept</option><option value="summary">Summarise notes</option><option value="quiz">Revision questions</option><option value="cards">Flashcards</option></select>
    <textarea name="text" aria-label="Topic or notes" placeholder="Type a topic or paste notes" rows={8} maxLength={4000} required /><Submit>Ask Classmate AI</Submit></form>
    {answer && <div className="card" role="status"><small>AI-generated. It can be wrong and is not verified academic or clinical advice.</small><p style={{ whiteSpace: "pre-wrap" }}>{answer}</p></div>}</>;
}
