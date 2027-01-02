import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { mongo } from "@/lib/server";
import { requireSuper } from "@/lib/roles";
import { allow } from "@/lib/limit";
import { groups, keyNames, keyStatus, saveKeys } from "@/lib/keys";
import { Submit } from "@/app/ui";

async function save(f: FormData) {
  "use server";
  const admin = await requireSuper(), { db } = await mongo();
  const back = (m: string) => redirect(`/admin/payment-keys?message=${m}`);
  // Ask for the password again, so a borrowed phone cannot change the keys
  const full = await db.collection("users").findOne({ _id: admin._id });
  if (!(await allow(`keys:${admin._id}`, 5, 15)) || !(await bcrypt.compare(String(f.get("password")), full!.password))) back("Wrong password, or too many tries. Nothing was saved.");
  const remove = f.getAll("remove").map(String).filter((n) => keyNames.includes(n));
  const values: Record<string, string> = Object.fromEntries(keyNames.map((n) => [n, String(f.get(n) ?? "").trim().slice(0, 500)]).filter(([n, v]) => v && !remove.includes(n)));
  if (values.GMAIL_APP_PASSWORD) values.GMAIL_APP_PASSWORD = values.GMAIL_APP_PASSWORD.replace(/\s/g, "");
  if (values.LIVEKIT_URL && !/^(wss|https):\/\//.test(values.LIVEKIT_URL)) back("The LiveKit URL must start with wss://. Nothing was saved.");
  if (values.VAPID_SUBJECT && !/^(mailto:|https:\/\/)/.test(values.VAPID_SUBJECT)) back("The VAPID subject must start with mailto:. Nothing was saved.");
  if (!Object.keys(values).length && !remove.length) back("Nothing to change.");
  await saveKeys(values, remove);
  await db.collection("admin_audit_logs").insertOne({ adminId: admin._id, changedKeys: Object.keys(values), removedKeys: remove, createdAt: new Date() });
  back("Saved.");
}
export default async function Keys({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  await requireSuper();
  const { message } = await searchParams, status = await keyStatus();
  return <form action={save}><h1>Service keys</h1>{message && <p className="card" role="status">{message}</p>}
    <p><small>Saved keys are encrypted and never shown again. Leave a box empty to keep the current key.</small></p>
    {Object.entries(groups).map(([title, names]) => <fieldset key={title} className="card"><legend><b>{title}</b></legend>
      {names.map((n) => <div key={n}><label>{n} <small>({status[n]})</small><input name={n} type="password" autoComplete="new-password" maxLength={500} /></label>
        {status[n] === "Saved by admin" && <p><label><input type="checkbox" name="remove" value={n} style={{ width: "auto" }} /> Remove saved value</label></p>}</div>)}</fieldset>)}
    <div className="card"><label>Your Classmate password<input name="password" type="password" autoComplete="current-password" required /></label><Submit>Save keys</Submit></div></form>;
}
