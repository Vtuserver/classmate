import { Media } from "@/app/media";
import { requireAdmin, mongo } from "@/lib/server";
import { resolveReport } from "@/app/report-actions";
import { Submit } from "@/app/ui";

export default async function Reports() {
  await requireAdmin();
  const reports = await (await mongo()).db.collection("reports").find({ status: "open" }).sort({ createdAt: 1 }).limit(50).toArray();
  return <>
    <h1>Reported posts</h1>
    {!reports.length && <p className="card">No open reports.</p>}
    {reports.map((r) => <div key={String(r._id)} className="card">
      <b>{r.reason}</b><p>{r.author}: {r.body}</p><Media items={r.media} />
      <form action={resolveReport} className="row start"><input type="hidden" name="id" value={String(r._id)} />
        <button name="decision" value="dismiss">Keep post</button><button name="decision" value="remove">Remove post</button></form>
    </div>)}
  </>;
}
