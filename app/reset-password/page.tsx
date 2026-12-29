import { resetPassword } from "@/app/reset-actions";
import { Submit } from "@/app/ui";

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <form action={resetPassword} className="card"><h1>Choose a new password</h1>
    <input type="hidden" name="token" value={token} />
    <input name="password" type="password" aria-label="New password" placeholder="New password (8+ characters)" minLength={8} maxLength={72} required /><Submit>Change password</Submit></form>;
}
