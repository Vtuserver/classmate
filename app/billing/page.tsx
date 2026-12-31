import { requireUser, mongo, settle } from "@/lib/server";
import { getPlans, activeTier } from "@/lib/plans";
import { upgrade } from "./actions";
import { Submit } from "@/app/ui";

export default async function Billing({ searchParams }: { searchParams: Promise<{ reference?: string; error?: string }> }) {
  let u = await requireUser();
  let { reference, error } = await searchParams;
  if (reference) {
    try { await settle(reference); u = await requireUser(); }
    catch { error = "We could not verify the payment yet. Refresh before paying again."; }
  }
  const plans = await getPlans(), current = activeTier(u as never);
  const history = await (await mongo()).db.collection("payments").find({ userId: u._id }).sort({ createdAt: -1 }).limit(20).toArray();
  return <><h1>Plans</h1>
    {error && <p className="error" role="alert">{error}</p>}
    <p className="card">{current === "free" ? "You are on the Free plan." : `Your ${plans.find((p) => p._id === current)!.name} plan is active until ${u.plusUntil.toDateString()}.`} Payments do not renew automatically.</p>
    {plans.map((p) => <form key={p._id} action={upgrade} className="card">
      <h2>{p.name}{p.price > 0 && `: ₦${p.price.toLocaleString("en-NG")} for ${p.months} month(s)`}</h2>
      <p>Join {p.join} live sessions a month<br />Start {p.start} live sessions a month<br />{p.ai} AI requests a day<br />Up to {p.followers.toLocaleString("en-NG")} followers</p>
      {p._id !== "free" && (current === "free" || current === p._id) && <><input type="hidden" name="plan" value={p._id} /><Submit>{current === p._id ? "Renew" : "Choose"} {p.name}</Submit></>}</form>)}
    <h2>Payment history</h2>
    {history.map((h) => <p key={h.reference} className="card">₦{h.amount} {h.tier} ({h.status}), {h.createdAt.toDateString()}<br /><small>{h.reference}</small>{h.status === "success" && <> · <a href={`/billing/${h.reference}`}>Receipt</a></>}</p>)}</>;
}
