import { requireAdmin, mongo } from "@/lib/server";
import { savePopup } from "@/app/role-actions";

export default async function Popup() {
  await requireAdmin();
  const p = await (await mongo()).db.collection<{ _id: string; title: string; body: string; active: boolean }>("site_content").findOne({ _id: "popup" });
  return <form action={savePopup} className="card"><h1>Login pop-up</h1><p>Users see this right after logging in, until they close it. Status: <b>{p?.active ? "Showing" : "Off"}</b></p>
    <input name="title" aria-label="Title" placeholder="Title" maxLength={100} defaultValue={p?.title} />
    <textarea name="body" aria-label="Message" placeholder="Message" rows={5} maxLength={1000} defaultValue={p?.body} />
    <div className="row start"><button name="act" value="show">Save and show</button><button name="act" value="off">Turn off</button></div></form>;
}
