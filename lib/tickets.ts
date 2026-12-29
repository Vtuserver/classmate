import { mongo, paystack } from "./server";

// Issues a ticket only after Paystack confirms the exact amount, once per reference.
export async function settleTicket(reference: string) {
  const { client, db } = await mongo();
  const pays = db.collection("event_payments");
  const p = await pays.findOne({ reference });
  if (!p || p.status !== "pending") return;
  const tx = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (tx.status !== "success" || tx.amount !== p.amount * 100 || tx.currency !== "NGN") return;
  await client.withSession((session) => session.withTransaction(async () => {
    if (!(await pays.findOne({ reference, status: "pending" }, { session }))) return;
    const seat = await db.collection("events").updateOne({ _id: p.eventId, attendees: { $ne: p.userId }, $expr: { $lt: [{ $size: "$attendees" }, "$capacity"] } },
      { $addToSet: { attendees: p.userId } }, { session });
    // Paid but no seat (sold out, deleted or paid twice): flag for a refund
    await pays.updateOne({ reference }, { $set: { status: seat.modifiedCount ? "success" : "refund_due", paidAt: new Date() } }, { session });
  }));
}
