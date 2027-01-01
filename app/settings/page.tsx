import { toggleEmail } from "@/app/email-actions";
import { PushButton } from "@/app/push/button";
import { requireUser } from "@/lib/server";
import { changePassword } from "@/app/more-actions";
import { Submit } from "@/app/ui";

export default async function Settings({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const u = await requireUser();
  const { message } = await searchParams;
  return <><form action={toggleEmail} className="card"><p>Email notifications are <b>{u.emailOff ? "off" : "on"}</b>.</p><button>{u.emailOff ? "Turn on emails" : "Turn off emails"}</button></form><PushButton publicKey={process.env.VAPID_PUBLIC_KEY} /><p className="card"><a href="/my-data" download>Download my data</a></p><form action={changePassword} className="card"><h1>Change password</h1>
    {message && <p role="status">{message}</p>}
    <input name="current" type="password" aria-label="Current password" placeholder="Current password" required />
    <input name="next" type="password" aria-label="New password" placeholder="New password (8+ characters)" minLength={8} maxLength={72} required /><Submit>Change password</Submit></form></>;
}
