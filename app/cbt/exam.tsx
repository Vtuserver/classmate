"use client";
import { useEffect, useRef, useState } from "react";
import { saveAnswers, submitCbt } from "./actions";
import { Calculator } from "./calculator";
import type { Answer } from "@/lib/cbt";

type Q = { type: string; text: string; marks: number; options: string[] };
const kinds: Record<string, string> = { SBA: "Single best answer", MCQ: "Select all that apply", SHORT: "Short answer", THEORY: "Theory" };
export type ExamProps = { attempt: string; questions: Q[]; saved: Answer[]; left: number | null; strict: boolean; calculator: boolean };

export function Exam({ attempt, questions, saved, left, strict, calculator }: ExamProps) {
  const [answers, setAnswers] = useState<Answer[]>(saved), [seconds, setSeconds] = useState(left), [at, setAt] = useState(0), [flags, setFlags] = useState<number[]>([]);
  const [showCalc, setCalc] = useState(false), [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [cancelled, setCancelled] = useState(false);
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
    if (strict) {
      // Coming back after a reload also counts as leaving
      try { if (sessionStorage.getItem(`cbt-${attempt}`)) cancel(); sessionStorage.setItem(`cbt-${attempt}`, "1"); } catch {}
      document.addEventListener("visibilitychange", hidden); window.addEventListener("blur", blurred); window.addEventListener("pagehide", cancel);
    }
    return () => {
      clearInterval(tick); clearInterval(save);
      document.removeEventListener("visibilitychange", hidden); window.removeEventListener("blur", blurred); window.removeEventListener("pagehide", cancel);
      if (strict && !location.pathname.startsWith("/cbt/")) cancel();
    };
  }, []);
  const set = (v: Answer) => setAnswers((list) => Array.from({ length: questions.length }, (_, j) => (j === at ? v : list[j] ?? null)));
  const done_ = (i: number) => { const a = answers[i]; return Array.isArray(a) ? a.length > 0 : !!a?.trim(); };
  const count = questions.filter((_, i) => done_(i)).length, q = questions[at], a = answers[at], picked = Array.isArray(a) ? a : [];
  if (cancelled) return <div className="card cbt-end" role="alert"><span>⛔</span><h2>Attempt cancelled</h2><p>You left the CBT screen.</p><a className="cta" href="/cbt">Back to CBT</a></div>;
  return <div className="exam">
    <div className="exam-bar"><div className="row"><b className={seconds !== null && seconds <= 60 ? "clock low" : "clock"}>{seconds === null ? "Untimed" : `⏱ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</b>
      <span>{count}/{questions.length} answered</span>{calculator && <button type="button" className="like" aria-expanded={showCalc} onClick={() => setCalc(!showCalc)}>🧮 Calculator</button>}</div>
      <progress value={count} max={questions.length} /></div>
    {showCalc && <Calculator />}
    <fieldset className="card question" key={at}><legend className="sr">Question {at + 1}</legend>
      <div className="row"><span className="tag">Question {at + 1} of {questions.length}</span><small>{kinds[q.type]} · {q.marks} mark(s)</small></div>
      <p className="prompt">{q.text}</p>
      {q.options.map((o, n) => <label key={n} className={picked.includes(n) ? "choice on" : "choice"}><input type={q.type === "SBA" ? "radio" : "checkbox"} name={`q${at}`} checked={picked.includes(n)}
        onChange={(e) => set(q.type === "SBA" ? [n] : e.target.checked ? [...picked, n] : picked.filter((x) => x !== n))} /><em>{String.fromCharCode(65 + n)}</em>{o}</label>)}
      {!q.options.length && <textarea aria-label="Your answer" placeholder="Type your answer" rows={q.type === "THEORY" ? 9 : 2} maxLength={5000} value={typeof a === "string" ? a : ""} onChange={(e) => set(e.target.value)} />}
      <button type="button" className="link" onClick={() => setFlags((f) => f.includes(at) ? f.filter((x) => x !== at) : [...f, at])}>{flags.includes(at) ? "🚩 Remove flag" : "🏳️ Flag for review"}</button></fieldset>
    <div className="row"><button type="button" className="like" disabled={at === 0} onClick={() => setAt(at - 1)}>← Previous</button>
      {at < questions.length - 1 ? <button type="button" onClick={() => setAt(at + 1)}>Next →</button> : <button type="button" onClick={() => setConfirm(true)}>Finish</button>}</div>
    <div className="card"><div className="navigator">{questions.map((_, i) => <button key={i} type="button" aria-label={`Question ${i + 1}`} aria-current={i === at}
      className={`${done_(i) ? "done" : ""} ${flags.includes(i) ? "flag" : ""}`} onClick={() => setAt(i)}>{i + 1}</button>)}</div>
      {confirm ? <><p>Submit now? {questions.length - count} unanswered, {flags.length} flagged. You can’t change answers afterwards.</p>
        <button type="button" disabled={busy} onClick={submit}>{busy ? "Submitting…" : "Yes, submit"}</button> <button type="button" className="like" onClick={() => setConfirm(false)}>Keep working</button></>
        : <button type="button" onClick={() => setConfirm(true)}>Submit exam</button>}</div>
  </div>;
}
