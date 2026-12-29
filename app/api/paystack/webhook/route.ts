import { settleTicket } from "@/lib/tickets";
import { createHmac, timingSafeEqual } from "crypto";
import { settle } from "@/lib/server";

export async function POST(req: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return new Response("Not configured", { status: 503 });
  const raw = await req.text();
  const expected = Buffer.from(createHmac("sha512", secret).update(raw).digest("hex"));
  const given = Buffer.from(req.headers.get("x-paystack-signature") ?? "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response("Bad signature", { status: 401 });
  const event = JSON.parse(raw);
  if (event.event === "charge.success") await (String(event.data.reference).startsWith("ev_") ? settleTicket : settle)(event.data.reference); // an error returns 500, so Paystack retries
  return new Response("OK");
}
