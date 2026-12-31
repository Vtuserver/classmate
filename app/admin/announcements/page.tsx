import { Media } from "@/app/media";
import { Attach } from "@/app/attach";
import { requireAdmin, mongo } from "@/lib/server";
import { announce } from "@/app/more-actions";
import { Submit } from "@/app/ui";

export default async function Announcements() {
  const admin = await requireAdmin();
  const list = await (await mongo()).db.collection("platform_announcements").find().sort({ createdAt: -1 }).limit(20).toArray();
  return <><h1>Announcements</h1>
    <form action={announce} className="card"><textarea name="body" aria-label="Announcement" maxLength={500} /><Attach userId={String(admin._id)} /><Submit>Publish</Submit></form>
    {list.map((a) => <form key={String(a._id)} action={announce} className="card"><p>{a.body}</p><Media items={a.media} /><input type="hidden" name="id" value={String(a._id)} /><Submit>Remove</Submit></form>)}</>;
}
