import { Submit } from "@/app/ui";
import { requireAdmin, mongo } from "@/lib/server";
import { setPrice, setCommission } from "../actions";

const naira = (n: number) => "₦" + n.toLocaleString("en-NG");

export default async function Revenue({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { error } = await searchParams;
  const { db } = await mongo();
  const payments = db.collection("payments");
  // Month boundary in Nigerian time (UTC+1)
  const lagos = new Date(Date.now() + 3600000);
  const monthStart = new Date(Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), 1) - 3600000);
  const sum = async (match: object) => (await payments.aggregate([{ $match: { status: "success", ...match } },
    { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } }]).toArray())[0] ?? { total: 0, count: 0 };
  const [all, month, failed, pending, recent, plans, commission] = await Promise.all([
    sum({}), sum({ paidAt: { $gte: monthStart } }),
    payments.countDocuments({ status: "failed" }), payments.countDocuments({ status: "pending" }),
    payments.aggregate([{ $sort: { createdAt: -1 } }, { $limit: 20 },
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } }]).toArray(),
    db.collection("subscription_plans").find().sort({ price: 1 }).toArray(),
    db.collection<{ _id: string; percent: number }>("platform_commissions").findOne({ _id: "events" }),
  ]);
  const fee = async (match: object) => (await db.collection("event_payments").aggregate([{ $match: { status: "success", ...match } }, { $group: { _id: null, total: { $sum: "$commission" } } }]).toArray())[0]?.total ?? 0;
  const [fees, monthFees] = await Promise.all([fee({}), fee({ paidAt: { $gte: monthStart } })]);
  const stats = [["Total revenue", naira(all.total + fees)], ["This month", naira(month.total + monthFees)], ["Subscriptions", naira(all.total)],
    ["Sponsored posts", "Not built yet"], ["Sponsored opportunities", "Not built yet"], ["Event commission", naira(fees)],
    ["Successful payments", all.count], ["Failed payments", failed], ["Pending or unfinished", pending]];
  return <>
    <h1>Revenue</h1>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="card stats">{stats.map(([label, value]) => <div key={label}>{label}<b>{value}</b></div>)}
      <small>Amounts are gross, before Paystack fees and refunds.</small></div>
    <h2>Plan prices (₦)</h2>
    {plans.map((p) => <form key={String(p._id)} action={setPrice} className="card">
      <label>{p.name}<input name="price" type="number" min={100} max={1000000} defaultValue={p.price} required /></label>
      <input type="hidden" name="id" value={String(p._id)} /><Submit>Save price</Submit></form>)}
    <form action={setCommission} className="card">
      <label>Event commission (%)<input name="percent" type="number" min={0} max={100} step="0.1" defaultValue={commission?.percent ?? 10} required /></label>
      <small>Applies to tickets bought from now on.</small><br /><Submit>Save commission</Submit></form>
    <h2>Recent payments</h2>
    {recent.map((r) => <p key={r.reference} className="card">{naira(r.amount)} ({r.status}), {r.user[0]?.email}, {r.createdAt.toDateString()}<br /><small>{r.reference}</small></p>)}
  </>;
}
