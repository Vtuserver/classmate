"use client";
import { useEffect, useRef, useState } from "react";
import { saveAnswers, submitCbt } from "./actions";
import { Calculator } from "./calculator";
import type { Answer } from "@/lib/cbt";

type Q = { type: string; text: string; marks: number; options: string[] };
export function Exam({ attempt, questions, saved, left, strict, calculator }: { attempt: string; questions: Q[]; saved: Answer[]; left: number | null; strict: boolean; calculator: boolean }) {
  const [answers, setAnswers] = useState<Answer[]>(saved), [seconds, setSeconds] = useState(left), [showCalc, setCalc] = useState(false), [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [cancelled, setCancelled] = useState(false);
  const latest = useRef(answers), done = useRef(false);
  latest.current = answers;
  const submit = async () => { if (done.current) return; done.current = true; setBusy(true); try { await submitCbt(attempt, latest.current); } catch { done.current = false; setBusy(false); } };
  useEffect(() => {
    const end = left === null ? null : Date.now() + left * 1000;
    const tick = setInterval(() => { if (end === null) return; const s = Math.max(0, Math.round((end - Date.now()) / 1000)); setSeconds(s); if (s === 0) submit(); }, 1000);
    const save = setInterval(() => { if (!done.current) saveAnswers(attempt, latest.current).catch(() => {}); }, 15000);
    const cancel = () => { if (done.current) return; done.current = true; navigator.sendBeacon("/api/cbt", attempt); setCancelled(true); };
    const hidden = () => { if (document.hidden) cancel(); };
    const blurred = () => setTimeout(() => { if (!document.hasFocus()) cancel(); }, 500);
    const key = `cbt-${attempt}`;
    if (strict) {
      // Coming back after a reload also counts as leaving
      try { if (sessionStorage.getItem(key)) cancel(); sessionStorage.setItem(key, "1"); } catch {}
      document.addEventListener("visibilitychange", hidden); window.addEventListener("blur", blurred); window.addEventListener("pagehide", cancel);
    }
    return () => {
      clearInterval(tick); clearInterval(save);
      document.removeEventListener("visibilitychange", hidden); window.removeEventListener("blur", blurred); window.removeEventListener("pagehide", cancel);
      if (strict && location.pathname.indexOf("/cbt/") !== 0) cancel();
    };
  }, []);
  const set = (i: number, v: Answer) => setAnswers((list) => Array.from({ length: questions.length }, (_, j) => (j === i ? v : list[j] ?? null)));
  if (cancelled) return <div className="card error" role="alert"><h2>Attempt cancelled</h2><p>You left the CBT screen.</p><a href="/cbt">Back to CBT</a></div>;
  return <div className="exam">
    <div className="card exam-bar"><b>{seconds === null ? "No time limit" : `⏱ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</b>
      {calculator && <button type="button" onClick={() => setCalc(!showCalc)}>Calculator</button>}</div>
    {showCalc && <Calculator />}
    {questions.map((q, i) => { const a = answers[i]; const picked = Array.isArray(a) ? a : []; return <fieldset key={i} className="card"><legend>Question {i + 1} · {q.marks} mark(s)</legend>
      <p style={{ whiteSpace: "pre-wrap" }}>{q.text}</p>{q.type === "MCQ" && <small>Choose all that are correct.</small>}
      {q.options.map((o, n) => <label key={n} className="option"><input type={q.type === "SBA" ? "radio" : "checkbox"} name={`q${i}`} checked={picked.includes(n)}
        onChange={(e) => set(i, q.type === "SBA" ? [n] : e.target.checked ? [...picked, n] : picked.filter((x) => x !== n))} />{String.fromCharCode(65 + n)}. {o}</label>)}
      {!q.options.length && <textarea aria-label={`Answer ${i + 1}`} rows={q.type === "THEORY" ? 7 : 1} maxLength={5000} value={typeof a === "string" ? a : ""} onChange={(e) => set(i, e.target.value)} />}</fieldset>; })}
    {confirm ? <div className="card"><p>Submit your answers? You can’t change them afterwards.</p><button type="button" disabled={busy} onClick={submit}>{busy ? "Submitting…" : "Yes, submit"}</button> <button type="button" className="like" onClick={() => setConfirm(false)}>Keep working</button></div>
      : <button type="button" onClick={() => setConfirm(true)}>Submit</button>}
  </div>;
}
