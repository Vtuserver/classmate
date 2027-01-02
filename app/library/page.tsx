import { del } from "@vercel/blob";
import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { requireUser, mongo } from "@/lib/server";
import { readMedia } from "@/lib/media";
import { Attach } from "@/app/attach";
import { Media } from "@/app/media";
import { Submit } from "@/app/ui";

const folders = ["Documents", "Videos", "Board notes", "Voice notes", "Audio", "Pictures"];
const folderOf = (url: string, kind: string) => /\/board[-.]/.test(url) ? "Board notes" : /\/voice[-.]/.test(url) ? "Voice notes"
  : ({ file: "Documents", video: "Videos", audio: "Audio", image: "Pictures" } as Record<string, string>)[kind];

async function add(f: FormData) {
  "use server";
  const u = await requireUser(), title = String(f.get("title") ?? "").trim().slice(0, 120);
  const items = readMedia(f, u._id);
  if (items.length) await (await mongo()).db.collection("library_items").insertMany(items.map((m) => ({ ...m, userId: u._id,
    folder: folderOf(m.url, m.kind), title: title || decodeURIComponent(m.url.split("/").pop()!), createdAt: new Date() })));
  revalidatePath("/library");
}
async function remove(f: FormData) {
  "use server";
  const u = await requireUser(), id = String(f.get("id"));
  if (!ObjectId.isValid(id)) return;
  const item = await (await mongo()).db.collection("library_items").findOneAndDelete({ _id: new ObjectId(id), userId: u._id });
  if (item) await del(item.url, { token: process.env.BLOB_READ_WRITE_TOKEN }).catch(() => {});
  revalidatePath("/library");
}
export default async function Library({ searchParams }: { searchParams: Promise<{ folder?: string }> }) {
  const u = await requireUser(), { folder } = await searchParams;
  const chosen = folders.includes(folder ?? "") ? folder : undefined;
  const list = await (await mongo()).db.collection("library_items").find({ userId: u._id, ...(chosen && { folder: chosen }) }).sort({ createdAt: -1 }).limit(100).toArray();
  return <><h1>My Library</h1>
    <form action={add} className="card"><input name="title" aria-label="Title" placeholder="Title (optional)" maxLength={120} />
      <Attach userId={String(u._id)} noStickers /><Submit>Save to library</Submit></form>
    <p>{["All", ...folders].map((x) => <a key={x} className="tag" style={{ marginRight: 8, display: "inline-block" }} aria-current={(chosen ?? "All") === x ? "page" : undefined} href={x === "All" ? "/library" : `/library?folder=${encodeURIComponent(x)}`}>{x}</a>)}</p>
    {!list.length && <p className="card">Nothing saved here yet.</p>}
    {list.map((x) => <div key={String(x._id)} className="card"><b>{x.title}</b><br /><small>{x.folder} · {x.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })}</small>
      <Media items={[{ url: x.url, kind: x.kind }]} />
      <details><summary>Delete</summary><form action={remove}><input type="hidden" name="id" value={String(x._id)} /><Submit>Confirm delete</Submit></form></details></div>)}</>;
}
