import { setRole } from "@/app/role-actions";
import { isSuper } from "@/lib/roles";
import { setAccountType } from "@/app/pro-actions";
import { requireAdmin, mongo } from "@/lib/server";
import { manageUser } from "../user-actions";

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; message?: string }> }) {
  const me = await requireAdmin(), { message, q: query } = await searchParams;
  const q = String(query ?? "").trim().slice(0, 100);
  const match = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  const { db } = await mongo(), col = db.collection("users");
  const [users, total, week, suspended, posts, reports] = await Promise.all([
    col.find(q ? { $or: [{ name: match }, { email: match }] } : {}, { projection: { password: 0 } }).sort({ createdAt: -1 }).limit(30).toArray(),
    col.countDocuments(), col.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } }),
    col.countDocuments({ suspended: true }), db.collection("posts").countDocuments(), db.collection("reports").countDocuments({ status: "open" }),
  ]);
  return <>
    <h1>Users</h1>{message && <p className="card" role="status">{message}</p>}
    <div className="card stats">{[["Users", total], ["New in 7 days", week], ["Suspended", suspended], ["Posts", posts], ["Open reports", reports]].map(([label, n]) => <div key={label}>{label}<b>{n}</b></div>)}</div>
    <form className="card" role="search"><input name="q" aria-label="Search users" placeholder="Name or email" defaultValue={q} /><button>Search</button></form>
    {!users.length && <p className="card">No users found.</p>}
    {users.map((x) => <div key={String(x._id)} className="card">
      <b><a href={`/profile/${x._id}`}>{x.name}</a></b>{x.verified && " ✓ Verified"}{x.suspended && " · Suspended"}{x.role === "admin" && (isSuper(x as never) ? " · Main admin" : " · Admin")}<br /><small>{x.email}</small>
      {(x.role !== "admin" || (isSuper(me as never) && !isSuper(x as never))) && <details><summary>{x.role === "admin" ? "Remove admin" : "Make admin"}</summary><form action={setRole}><input type="hidden" name="id" value={String(x._id)} />
        <input name="password" type="password" aria-label="Your password" placeholder="Your password" required /><button name="act" value={x.role === "admin" ? "remove" : "make"}>Confirm</button></form></details>}
      <form action={setAccountType} className="row start"><input type="hidden" name="id" value={String(x._id)} />
        <select name="type" aria-label="Account type" defaultValue={x.accountType ?? "normal"} key={x.accountType ?? "normal"}><option value="normal">Normal</option><option value="professional">Professional</option><option value="principal">Principal</option></select><button>Set account type</button></form>
      {x.role !== "admin" && <div className="row start">
        <form action={manageUser}><input type="hidden" name="id" value={String(x._id)} />
          <button name="act" value={x.verified ? "unverify" : "verify"}>{x.verified ? "Remove verification" : "Verify"}</button></form>
        {x.suspended ? <form action={manageUser}><input type="hidden" name="id" value={String(x._id)} /><button name="act" value="reactivate">Reactivate</button></form>
          : <details><summary>Suspend</summary><form action={manageUser}><input type="hidden" name="id" value={String(x._id)} /><button name="act" value="suspend">Confirm suspension</button></form></details>}
      </div>}
    </div>)}
  </>;
}
