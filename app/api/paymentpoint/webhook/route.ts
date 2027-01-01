import { validSignature, receive } from "@/lib/paymentpoint";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("paymentpoint-signature") ?? ""))) return new Response("Invalid signature", { status: 400 });
  let n;
  try { n = JSON.parse(raw); } catch { return new Response("Invalid JSON", { status: 400 }); }
  if (n.notification_status === "payment_successful" && n.transaction_status === "success" && n.transaction_id && Number(n.amount_paid) > 0) await receive(n);
  return new Response("OK");
}
