import { redirect } from "next/navigation";
import { currentUser } from "@/lib/server";
import { login } from "@/app/actions";
import { Submit } from "@/app/ui";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/");
  const { error } = await searchParams;
  return <form action={login} className="card"><h1>Log in</h1>{error && <p className="error" role="alert">{error}</p>}
    <input name="email" aria-label="Email or username" placeholder="Email or username" autoComplete="username" required />
    <input name="password" type="password" aria-label="Password" placeholder="Password" autoComplete="current-password" required />
    <Submit>Log in</Submit><p><a href="/forgot-password">Forgot password?</a> · <a href="/register">Create account</a> · <a href="/">Home</a></p></form>;
}
