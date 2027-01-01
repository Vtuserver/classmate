import { notFound, redirect } from "next/navigation";
import { requireUser, mongo } from "@/lib/server";
import { createAccount, type Account } from "@/lib/paymentpoint";
import { allow } from "@/lib/limit";
import { AutoRefresh } from "@/app/refresh";
import { Submit } from "@/app/ui";

async function getAccount(f: FormData) {
  "use server";
  const u = await requireUser(), phone = String(f.get("phone") ?? "").replace(/\s/g, ""), path = `/pay/${String(f.get("reference")).replace(/\W/g, "")}`;
  if (!/^0\d{10}$/.test(phone) || !(await allow(`account:${u._id}`, 3, 60))) redirect(`${path}?error=Enter an 11-digit phone number. You can try 3 times an hour.`);
  let problem = "";
  try {
    const accounts = await createAccount({ name: u.name, email: u.email }, phone);
    await (await mongo()).db.collection<{ _id: string }>("pay_accounts").updateOne({ _id: String(u._id) }, { $set: { userId: u._id, accounts } }, { upsert: true });
  } catch (e) {
    console.error("PaymentPoint", e);
    problem = u.role === "admin" ? (e as Error).message : "Could not create your payment account. Try again later.";
  }
  redirect(problem ? `${path}?error=${encodeURIComponent(problem)}` : path);
}
export default async function Pay({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<{ error?: string }> }) {
  const u = await requireUser(), { reference } = await params, { error } = await searchParams, { db } = await mongo();
  const mine = { reference, userId: u._id };
  const order = (await db.collection("payments").findOne(mine)) ?? (await db.collection("event_payments").findOne(mine)) ?? (await db.collection("sales").findOne(mine));
  if (!order) notFound();
  const saved = await db.collection<{ _id: string; accounts: Account[] }>("pay_accounts").findOne({ _id: String(u._id) });
  if (order.status === "success") return <div className="card"><h1>Payment received</h1><p>Thank you. Your purchase is active.</p><a href={order.eventId ? `/events/${order.eventId}` : order.communityId ? `/communities/${order.communityId}` : order.kind ? "/account" : "/billing"}>Continue</a></div>;
  if (order.status !== "pending") return <div className="card"><h1>Order {order.status === "refund_due" ? "needs a refund" : "closed"}</h1><p>{order.status === "refund_due" ? "Payment arrived but no seat was left. Contact the administrator." : "Start again from the plans or event page."}</p></div>;
  return <><h1>Pay by bank transfer</h1>{error && <p className="error" role="alert">{error}</p>}
    {!saved ? <form action={getAccount} className="card"><p>Get your personal payment account number. Your name, email and phone number are sent to PaymentPoint.</p>
      <input type="hidden" name="reference" value={reference} /><input name="phone" type="tel" aria-label="Phone number" placeholder="Phone number, e.g. 08012345678" required /><Submit>Get account number</Submit></form>
    : <><AutoRefresh /><div className="card hero"><p>Transfer exactly</p><h1>₦{order.amount.toLocaleString("en-NG")}</h1></div>
      {saved.accounts.map((a) => <div key={a.number} className="card"><small>{a.bank}</small><h2 style={{ margin: "4px 0", userSelect: "all" }}>{a.number}</h2>{a.name}</div>)}
      <p className="card">Send it in <b>one transfer</b> from any bank app within 48 hours. A different amount will not activate automatically. This page updates when the payment arrives.</p></>}</>;
}
