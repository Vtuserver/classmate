import { requireUser, mongo } from "@/lib/server";

export default async function Inbox() {
  const u = await requireUser(), { db } = await mongo();
  const chats = await db.collection("messages").aggregate([{ $match: { $or: [{ from: u._id }, { to: u._id }] } }, { $sort: { createdAt: -1 } },
    { $group: { _id: { $cond: [{ $eq: ["$from", u._id] }, "$to", "$from"] }, last: { $first: "$body" }, at: { $first: "$createdAt" } } },
    { $sort: { at: -1 } }, { $limit: 50 }, { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } }]).toArray();
  return <><h1>Messages</h1>
    {!chats.length && <p className="card">No messages yet. Open a classmate’s profile and tap Message.</p>}
    {chats.map((c) => <p key={String(c._id)} className="card"><b><a href={`/messages/${c._id}`}>{c.user[0]?.name}</a></b><br /><small>{c.last.slice(0, 80) || "📎 Attachment"}</small></p>)}</>;
}
