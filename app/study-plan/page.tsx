import { requireUser, mongo } from "@/lib/server";
import { addTask, changeTask } from "./actions";
import { Submit } from "@/app/ui";

export default async function StudyPlan() {
  const u = await requireUser();
  const tasks = await (await mongo()).db.collection("study_tasks").find({ userId: u._id }).sort({ done: 1, due: 1 }).limit(200).toArray();
  const done = tasks.filter((t) => t.done).length, today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  const days = new Set(tasks.filter((t) => t.completedAt).map((t) => day(t.completedAt)));
  let streak = 0;
  for (let at = Date.now() - (days.has(today) ? 0 : 86400000); days.has(day(new Date(at))); at -= 86400000) streak++;
  return <>
    <h1>My Study Plan</h1>
    <div className="card">{done} of {tasks.length} tasks done · {streak}-day streak<br /><progress value={done} max={tasks.length || 1} style={{ width: "100%" }} /></div>
    <form action={addTask} className="card"><input name="title" aria-label="Task" placeholder="Task or assignment" required maxLength={150} />
      <input name="subject" aria-label="Subject" placeholder="Subject" maxLength={60} /><label>Deadline<input name="due" type="date" /></label><Submit>Add task</Submit></form>
    {tasks.map((t) => <div key={String(t._id)} className="card">
      <b style={t.done ? { textDecoration: "line-through" } : undefined}>{t.title}</b><br />
      <small>{[t.subject, t.due && `Due ${t.due}`, !t.done && t.due && t.due < today && "Overdue"].filter(Boolean).join(" · ")}</small>
      <form action={changeTask} className="row start"><input type="hidden" name="id" value={String(t._id)} />
        <button name="act" value={t.done ? "undo" : "done"}>{t.done ? "Undo" : "Mark done"}</button><button name="act" value="delete">Delete</button></form></div>)}
  </>;
}
