"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useOptimistic, useState } from "react";
import { Home, Users, Sparkles, Heart, User, Search } from "lucide-react";

export function Nav() {
  const path = usePathname();
  return <nav aria-label="Main"><b>Classmate</b>
    {([["/", "Home", Home], ["/search", "Search", Search], ["/communities", "Communities", Users], ["/billing", "Plus", Sparkles], ["/profile", "Profile", User]] as const).map(([href, label, Icon]) =>
      <Link key={href} href={href} aria-current={path === href ? "page" : undefined}><Icon size={20} />{label}</Link>)}
  </nav>;
}
export function Submit({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-busy={pending}>{pending ? "Please wait…" : children}</button>;
}
export function Composer() {
  const [n, setN] = useState(0);
  return <>
    <textarea name="body" aria-label="New post" placeholder="Ask a question or share a win" required maxLength={2000} rows={3}
      onChange={(e) => setN(e.target.value.length)} onBlur={(e) => setN(e.target.value.length)} />
    <div className="row"><small>{n}/2000</small><Submit>Publish</Submit></div>
  </>;
}
export function Like({ id, count, liked, action }: { id: string; count: number; liked: boolean; action: (f: FormData) => Promise<void> }) {
  const [s, flip] = useOptimistic({ count, liked }, (v) => ({ liked: !v.liked, count: v.count + (v.liked ? -1 : 1) }));
  return <form action={async (f) => { flip(null); await action(f); }}>
    <input type="hidden" name="id" value={id} />
    <button className={s.liked ? "like on" : "like"} aria-pressed={s.liked} aria-label="Like"><Heart size={18} fill={s.liked ? "currentColor" : "none"} />{s.count}</button>
  </form>;
}
