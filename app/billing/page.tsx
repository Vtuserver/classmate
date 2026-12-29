import { Submit } from "@/app/ui";
import { requireUser, mongo, settle } from "@/lib/server";
import { upgrade } from "../actions";

export default async function Billing({ searchParams }: { searchParams: Promise<{ reference?: string; error?: string }> }) {
  let u = await requireUser();
  let { reference, error } = await searchParams;
  if (reference) {
    try { await settle(reference); u = await requireUser(); }
    catch { error = "We could not verify the payment yet. Refresh before paying again."; }
  }
  const { db } = await mongo();
  const plans = await db.collection("subscription_plans").find().sort({ price: 1 }).toArray();
  const history = await db.collection("payments").find({ userId: u._id }).sort({ createdAt: -1 }).limit(20).toArray();
  return <>
    <h1>Classmate Plus</h1>
    {error && <p className="error" role="alert">{error}</p>}
    <p className="card">{u.plusUntil > new Date() ? `Plus is active until ${u.plusUntil.toDateString()}` : "You are on the Free plan: posting, comments and communities."}</p>
    <p>Plus raises your Classmate AI limit from 5 to 30 requests a day, when AI is switched on. Payments do not renew automatically.</p>
    {plans.map((p) => <form key={String(p._id)} action={upgrade} className="card">
      <h2>{p.name}: ₦{p.price.toLocaleString("en-NG")}</h2><input type="hidden" name="plan" value={String(p._id)} /><Submit>Pay with Paystack</Submit></form>)}
    <h2>Payment history</h2>
    {history.map((h) => <p key={h.reference} className="card">₦{h.amount} ({h.status}), {h.createdAt.toDateString()}<br /><small>{h.reference}</small>{h.status === "success" && <> · <a href={`/billing/${h.reference}`}>Receipt</a></>}</p>)}
  </>;
}
