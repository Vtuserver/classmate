import { notFound } from "next/navigation";
import { requireUser, mongo } from "@/lib/server";

export default async function Receipt({ params }: { params: Promise<{ reference: string }> }) {
  const u = await requireUser(), { reference } = await params;
  const p = await (await mongo()).db.collection("payments").findOne({ reference, userId: u._id, status: "success" });
  if (!p) notFound();
  return <div className="card"><h1>Classmate receipt</h1><p>{u.name}<br />{u.email}</p><p><b>₦{p.amount.toLocaleString("en-NG")}</b> for Classmate Plus, {p.months} month(s)</p>
    <p>Paid {p.paidAt.toLocaleDateString("en-NG", { dateStyle: "long", timeZone: "Africa/Lagos" })}<br />Reference: {p.reference}</p><small>Use your browser’s Print option to save it.</small></div>;
}
