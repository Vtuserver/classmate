import { notFound, redirect } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";

async function load(id: string) {
  const u = await requireUser();
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  const col = (await mongo()).db.collection("events"), _id = new ObjectId(id);
  const e = await col.findOne(u.role === "admin" ? { _id } : { _id, organiserId: u._id });
  if (!e) notFound();
  return { col, e };
}
async function save(f: FormData) {
  "use server";
  const id = String(f.get("id")), { col, e } = await load(id);
  const get = (k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
  const link = get("link", 300);
  if (get("title", 120) && (!link || /^https?:\/\//i.test(link)))
    await col.updateOne({ _id: e._id }, { $set: { title: get("title", 120), description: get("description", 1000), venue: get("venue", 150), link } });
  redirect(`/events/${id}`);
}
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { e } = await load(id);
  return <form action={save} className="card"><h1>Edit event</h1><input type="hidden" name="id" value={id} />
    <input name="title" aria-label="Title" defaultValue={e.title} required maxLength={120} />
    <textarea name="description" aria-label="Description" defaultValue={e.description} maxLength={1000} />
    <input name="venue" aria-label="Venue" placeholder="Venue" defaultValue={e.venue} maxLength={150} />
    <input name="link" type="url" aria-label="Meeting link" placeholder="Meeting link" defaultValue={e.link} maxLength={300} />
    <button>Save changes</button></form>;
}
