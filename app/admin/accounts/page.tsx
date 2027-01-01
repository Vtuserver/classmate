import { requireAdmin, mongo } from "@/lib/server";
import { accountSettings } from "@/lib/paid";
import { saveAccountSettings, decide } from "@/app/pro-actions";

export default async function Accounts({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const s = await accountSettings(), { error } = await searchParams, { db } = await mongo();
  const list = await db.collection("withdrawals").find().sort({ status: -1, createdAt: -1 }).limit(100).toArray();
  const sum = await db.collection("sales").aggregate([{ $match: { status: "success" } }, { $group: { _id: "$kind", total: { $sum: "$amount" }, fee: { $sum: "$commission" } } }]).toArray();
  return <><h1>Accounts and payouts</h1>{error && <p className="error">Fees must be at least 100 and commissions 0 to 100.</p>}
    <p className="card">Upgrade fees earned: ₦{sum.find((x) => x._id === "account")?.total ?? 0} · Community commission: ₦{sum.find((x) => x._id === "community")?.fee ?? 0}</p>
    <form action={saveAccountSettings} className="card">{([["professionalFee", "Professional upgrade fee (₦)"], ["principalFee", "Principal upgrade fee (₦)"], ["professionalCommission", "Professional commission (%)"], ["principalCommission", "Principal commission (%)"]] as const).map(([k, label]) =>
      <label key={k}>{label}<input name={k} type="number" step="any" min={0} defaultValue={s[k]} required /></label>)}<button>Save</button></form>
    <h2>Withdrawal requests</h2><p><small>Send the money from your bank first, then mark it paid.</small></p>
    {list.map((w) => <form key={String(w._id)} action={decide} className="card"><b>₦{w.amount}</b> · {w.status}<br />{w.user} ({w.email})<br />{w.bank} {w.number} · {w.name}
      <input type="hidden" name="id" value={String(w._id)} />{w.status === "pending" && <div className="row start"><button name="act" value="paid">Mark paid</button><button name="act" value="reject">Reject</button></div>}</form>)}</>;
}
