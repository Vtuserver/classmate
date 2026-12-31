import { Media } from "@/app/media";
import { requireAdmin, mongo } from "@/lib/server";
import { resolveFlag } from "@/app/extra-actions";

export default async function Flags() {
  await requireAdmin();
  const list = await (await mongo()).db.collection("flags").find().limit(50).toArray();
  return <><h1>Reported messages and resources</h1>{!list.length && <p className="card">Nothing to review.</p>}
    {list.map((x) => <form key={String(x._id)} action={resolveFlag} className="card"><b>{x.kind}</b><p>{x.text}</p><Media items={x.media} /><input type="hidden" name="id" value={String(x._id)} />
      <button name="act" value="keep">Keep</button> <button name="act" value="remove">Remove</button></form>)}</>;
}
