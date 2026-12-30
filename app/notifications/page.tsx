import { PushButton } from "@/app/push/button";
import { requireUser, mongo } from "@/lib/server";
import { markAllRead } from "@/app/notification-actions";
import { Submit } from "@/app/ui";

export default async function Notifications() {
  const u = await requireUser();
  const list = await (await mongo()).db.collection("notifications").find({ userId: u._id }).sort({ createdAt: -1 }).limit(30).toArray();
  return <>
    <h1>Notifications</h1>
    <PushButton publicKey={process.env.VAPID_PUBLIC_KEY} />
    {list.some((n) => !n.read) && <form action={markAllRead} style={{ marginBottom: 12 }}><Submit>Mark all as read</Submit></form>}
    {!list.length && <p className="card">No notifications yet.</p>}
    {list.map((n) => <p key={String(n._id)} className="card" style={n.read ? undefined : { borderLeft: "6px solid #FFC928" }}>
      <a href={`/notifications/${n._id}`}>{n.text}</a><br /><small>{n.createdAt.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })}{!n.read && " · new"}</small></p>)}
  </>;
}
