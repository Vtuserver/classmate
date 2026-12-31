import { redirect } from "next/navigation";
import { currentUser } from "@/lib/server";
import { register } from "@/app/actions";
import { Submit } from "@/app/ui";

export default async function Register({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/");
  const { error } = await searchParams;
  return <form action={register} className="card"><h1>Create account</h1>{error && <p className="error" role="alert">{error}</p>}
    <input name="name" aria-label="Full name" placeholder="Full name" required />
    <input name="username" aria-label="Username" placeholder="Username (letters, numbers, _)" pattern="[A-Za-z0-9_]{3,20}" minLength={3} maxLength={20} autoComplete="username" required />
    <input name="university" aria-label="University or institution" placeholder="University or institution" />
    <input name="email" type="email" aria-label="Email" placeholder="Email" required />
    <input name="password" type="password" aria-label="Password" placeholder="Password (8+ characters)" minLength={8} maxLength={72} autoComplete="new-password" required />
    <p><small>By creating an account you accept the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</small></p>
    <Submit>Create account</Submit><p><a href="/login">I already have an account</a></p></form>;
}
