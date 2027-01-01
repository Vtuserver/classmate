import { requireUser, mongo } from "@/lib/server";
import { accountSettings, canCharge } from "@/lib/paid";
import { upgradeAccount, withdraw } from "@/app/pro-actions";
import { Submit } from "@/app/ui";

const naira = (n: number) => "₦" + n.toLocaleString("en-NG");
export default async function Account({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const u = await requireUser(), { message } = await searchParams, s = await accountSettings(), { db } = await mongo();
  const type = u.accountType ?? "normal";
  const requests = await db.collection("withdrawals").find({ userId: u._id }).sort({ createdAt: -1 }).limit(20).toArray();
  const mine = (col: string, field: string) => db.collection(col).find({ [field]: u._id, status: "success" }).sort({ paidAt: -1 }).limit(30).toArray();
  const sales = [...(await mine("event_payments", "organiserId")), ...(await mine("sales", "sellerId"))].sort((a, b) => b.paidAt - a.paidAt);
  return <><h1>Account and earnings</h1>{message && <p className="card" role="status">{message}</p>}
    <p className="card">Account type: <b style={{ textTransform: "capitalize" }}>{type}</b></p>
    {(["professional", "principal"] as const).filter((t) => type !== "principal" && t !== type).map((t) => <form key={t} action={upgradeAccount} className="card">
      <h2 style={{ textTransform: "capitalize" }}>{t}: {naira(s[`${t}Fee`])} once</h2>
      <p>{t === "principal" ? "The highest level. " : ""}Charge for your communities. Platform commission: {s[`${t}Commission`]}%.</p>
      <input type="hidden" name="type" value={t} /><Submit>Upgrade to {t}</Submit></form>)}
    {(canCharge(u as never) || u.balance > 0 || sales.length > 0) && <>
      <div className="card hero"><p>Available balance</p><h1>{naira(u.balance ?? 0)}</h1></div>
      <form action={withdraw} className="card"><h2>Withdraw</h2>
        <input name="amount" type="number" min={1000} aria-label="Amount" placeholder="Amount (minimum 1000)" required />
        <input name="bank" aria-label="Bank" placeholder="Bank name" required /><input name="number" inputMode="numeric" pattern="\d{10}" aria-label="Account number" placeholder="10-digit account number" required />
        <input name="name" aria-label="Account name" placeholder="Account name" required /><input name="password" type="password" aria-label="Your password" placeholder="Your Classmate password" required />
        <Submit>Request withdrawal</Submit></form></>}
    {sales.length > 0 && <h2>Sales</h2>}
    {sales.map((x) => <p key={x.reference} className="card"><b>{x.title}</b> · {x.eventId ? "Event ticket" : "Membership"}<br />Paid {naira(x.amount)} · commission {naira(x.commission)} · you earn {naira(x.amount - x.commission)}<br /><small>{x.paidAt.toDateString()}</small></p>)}
    {requests.length > 0 && <h2>Withdrawals</h2>}
    {requests.map((r) => <p key={String(r._id)} className="card">{naira(r.amount)} · {r.status} · {r.createdAt.toDateString()}</p>)}</>;
}
