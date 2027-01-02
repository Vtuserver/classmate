import { mongo } from "@/lib/server";
import { closePopup } from "./role-actions";

export async function LoginPopup({ seen }: { seen?: number }) {
  const p = await (await mongo()).db.collection<{ _id: string; title: string; body: string; active: boolean; version: number }>("site_content").findOne({ _id: "popup" });
  if (!p?.active || p.version === seen) return null;
  return <div className="overlay"><div className="card modal" role="dialog" aria-modal="true" aria-label={p.title || "Notice"}>
    <h2>📢 {p.title}</h2><p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
    <form action={closePopup}><input type="hidden" name="version" value={p.version} /><button autoFocus>Got it</button></form></div></div>;
}
