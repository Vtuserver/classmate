import { requireAdmin, mongo } from "@/lib/server";

export default async function Unmatched() {
  await requireAdmin();
  const list = await (await mongo()).db.collection("payment_webhooks").find({ matched: null }).sort({ createdAt: -1 }).limit(100).toArray();
  return <><h1>Unmatched transfers</h1><p>Money received that did not match an open order, such as a wrong amount. Check it in PaymentPoint, then refund or help the user.</p>
    {!list.length && <p className="card">None.</p>}
    {list.map((x) => <p key={String(x._id)} className="card"><b>₦{x.amount}</b> · {x.email ?? "unknown"}<br /><small>{x.createdAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" })} · {String(x._id)}</small></p>)}</>;
}
