import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, mongo } from "@/lib/server";
import { getPlans, tierIds, type Plan } from "@/lib/plans";

const fields = [["price", "Price (₦)"], ["months", "Duration (months)"], ["ai", "AI requests a day"], ["join", "Live sessions joined a month"], ["start", "Live sessions started a month"], ["followers", "Maximum followers"], ["uploads", "Attachments a day (files, board, voice)"]] as const;

async function save(f: FormData) {
  "use server";
  const admin = await requireAdmin(), id = String(f.get("id"));
  if (!tierIds.includes(id)) return;
  const values = Object.fromEntries(fields.filter(([k]) => id !== "free" || (k !== "price" && k !== "months")).map(([k]) => [k, f.get(k) ? Number(f.get(k)) : -1]));
  const bad = Object.values(values).some((n) => !Number.isInteger(n) || n < 0 || n > 1_000_000) || (id !== "free" && (values.price < 100 || values.months < 1 || values.months > 24));
  if (bad) redirect("/admin/plans?error=Use whole numbers. Paid plans need a price of at least 100 and 1 to 24 months.");
  const { db } = await mongo();
  await db.collection<Plan>("plan_tiers").updateOne({ _id: id }, { $set: values });
  await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, plan: id, values, createdAt: new Date() });
  revalidatePath("/", "layout");
}
export default async function Plans({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { error } = await searchParams;
  return <><h1>Plans and limits</h1>{error && <p className="error">{error}</p>}
    {(await getPlans()).map((p) => <form key={p._id} action={save} className="card"><h2>{p.name}</h2><input type="hidden" name="id" value={p._id} />
      {fields.filter(([k]) => p._id !== "free" || (k !== "price" && k !== "months")).map(([k, label]) => <label key={k}>{label}<input name={k} type="number" min={0} defaultValue={p[k]} required /></label>)}
      <button>Save {p.name}</button></form>)}</>;
}
