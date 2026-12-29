import { requireAdmin, mongo } from "@/lib/server";
import { announce } from "@/app/more-actions";
import { Submit } from "@/app/ui";

export default async function Announcements() {
  await requireAdmin();
  const list = await (await mongo()).db.collection("platform_announcements").find().sort({ createdAt: -1 }).limit(20).toArray();
  return <><h1>Announcements</h1>
    <form action={announce} className="card"><textarea name="body" aria-label="Announcement" required maxLength={500} /><Submit>Publish</Submit></form>
    {list.map((a) => <form key={String(a._id)} action={announce} className="card"><p>{a.body}</p><input type="hidden" name="id" value={String(a._id)} /><Submit>Remove</Submit></form>)}</>;
}
