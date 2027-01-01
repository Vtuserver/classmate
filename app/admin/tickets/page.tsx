import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { requireAdmin, mongo } from "@/lib/server";

async function markPaid(f: FormData) {
  "use server";
  await requireAdmin();
  await (await mongo()).db.collection("event_payments").updateOne({ _id: new ObjectId(String(f.get("id"))) }, { $set: { paidOut: true } });
  revalidatePath("/admin/tickets");
}
export default async function Tickets() {
  await requireAdmin();
  const col = (await mongo()).db.collection("event_payments");
  const list = await col.find({ status: { $in: ["success", "refund_due"] } }).sort({ paidOut: 1, createdAt: -1 }).limit(100).toArray();
  const [sum] = await col.aggregate([{ $match: { status: "success" } }, { $group: { _id: null, sales: { $sum: "$amount" }, commission: { $sum: "$commission" } } }]).toArray();
  return <><h1>Ticket sales</h1><p className="card">Sales ₦{sum?.sales ?? 0} · Your commission ₦{sum?.commission ?? 0}</p>
    {list.map((p) => <form key={String(p._id)} action={markPaid} className="card"><b>{p.title}</b><br />₦{p.amount} · {p.status === "success" ? `owe ${p.organiser} ₦${p.amount - p.commission}` : "REFUND the buyer in PaymentPoint"}<br /><small>{p.reference}</small><br />
      <input type="hidden" name="id" value={String(p._id)} />{p.paidOut ? "Settled ✓" : <button>Mark as settled</button>}</form>)}</>;
}
