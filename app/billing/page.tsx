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
    <h2>Compare plans</h2>
    <div className="card" style={{ overflowX: "auto" }}><table className="compare"><thead><tr><th scope="col">Feature</th>{plans.map((p) => <th key={p._id} scope="col">{p.name}</th>)}</tr></thead>
      <tbody><tr><th scope="row">Price</th>{plans.map((p) => <td key={p._id}>{p.price ? `₦${p.price.toLocaleString("en-NG")}` : "Free"}</td>)}</tr>
      <tr><th scope="row">Lasts</th>{plans.map((p) => <td key={p._id}>{p.months ? `${p.months} month(s)` : "Always"}</td>)}</tr>
      {([["join", "Live sessions joined a month"], ["start", "Live sessions started a month"], ["uploads", "Attachments, board and voice notes a day"], ["ai", "AI requests a day"], ["followers", "Maximum followers"]] as const).map(([k, label]) =>
        <tr key={k}><th scope="row">{label}</th>{plans.map((p) => <td key={p._id}>{p[k].toLocaleString("en-NG")}</td>)}</tr>)}</tbody></table></div>
    {plans.map((p) => <form key={p._id} action={upgrade} className="card">
      <h2>{p.name}{p.price > 0 && `: ₦${p.price.toLocaleString("en-NG")} for ${p.months} month(s)`}</h2>
      
      {p._id !== "free" && (current === "free" || current === p._id) && <><input type="hidden" name="plan" value={p._id} /><Submit>{current === p._id ? "Renew" : "Choose"} {p.name}</Submit></>}</form>)}
    <h2>Payment history</h2>
    {history.map((h) => <p key={h.reference} className="card">₦{h.amount} {h.tier} ({h.status}), {h.createdAt.toDateString()}<br /><small>{h.reference}</small>{h.status === "success" && <> · <a href={`/billing/${h.reference}`}>Receipt</a></>}</p>)}</>;
}
