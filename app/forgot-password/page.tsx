import { requestReset } from "@/app/reset-actions";
import { Submit } from "@/app/ui";

export default async function Forgot({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return <form action={requestReset} className="card"><h1>Forgot password</h1>
    {message && <p role="status">{message}</p>}
    <input name="email" type="email" aria-label="Email" placeholder="Email" required /><Submit>Send reset link</Submit></form>;
}
