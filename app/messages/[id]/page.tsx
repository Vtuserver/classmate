import { flag } from "@/app/extra-actions";
import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { requireUser, mongo } from "@/lib/server";
import { sendMessage, toggleBlock } from "@/app/more-actions";
import { AutoRefresh } from "@/app/refresh";
import { Submit } from "@/app/ui";

export default async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id) || id === String(u._id)) notFound();
  const { db } = await mongo(), other = new ObjectId(id);
  const p = await db.collection("users").findOne({ _id: other }, { projection: { name: 1 } });
  if (!p) notFound();
  // Only messages between the signed-in user and this person are ever read
  const list = (await db.collection("messages").find({ $or: [{ from: u._id, to: other }, { from: other, to: u._id }] }).sort({ createdAt: -1 }).limit(50).toArray()).reverse();
  const blocked = await db.collection("user_blocks").findOne({ by: u._id, target: other });
  const hidden = <input type="hidden" name="to" value={id} />;
  return <><AutoRefresh /><h1><a href={`/profile/${id}`}>{p.name}</a></h1>
    {list.map((m) => <p key={String(m._id)} className="card" style={String(m.from) === String(u._id) ? { marginLeft: 48, background: "#eee9fc" } : { marginRight: 48 }}>{m.body}<br />
      <small>{m.createdAt.toLocaleString("en-NG", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Lagos" })}</small>{String(m.to) === String(u._id) && <form action={flag}><input type="hidden" name="kind" value="messages" /><input type="hidden" name="id" value={String(m._id)} /><Submit>Report</Submit></form>}</p>)}
    {!blocked && <form action={sendMessage} className="card">{hidden}<textarea name="body" aria-label="Message" placeholder="Write a message" required maxLength={2000} /><Submit>Send</Submit></form>}
    <form action={toggleBlock}>{hidden}<Submit>{blocked ? "Unblock" : "Block"}</Submit></form></>;
}
