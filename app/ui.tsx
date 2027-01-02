"use client";
import { GraduationCap } from "lucide-react";
import { Attach } from "@/app/attach";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useOptimistic, useState } from "react";
import { logout } from "./actions";
import { Heart, Menu, LogOut } from "lucide-react";
import { main, more, admin, builder } from "./menu-items";

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const link = ([href, label, Icon]: readonly [string, string, React.ElementType], cls?: string) =>
    <Link key={href} href={href} className={cls} aria-current={path === href || (href !== "/" && path.startsWith(href + "/")) ? "page" : undefined}><Icon size={20} />{label}</Link>;
  return <nav aria-label="Main"><b><GraduationCap size={28} aria-hidden /> Classmate</b>
    {main.map((x) => link(x))}
    {more.map((x) => link(x, "extra"))}
    {isAdmin && <><small className="extra">Admin</small>{admin.map((x) => link(x, "extra"))}</>}
    {link(builder, "extra")}
    <form action={logout} className="extra"><button className="logout"><LogOut size={20} />Log out</button></form>
    {link(["/menu", "More", Menu], "only-mobile")}
  </nav>;
}
export function Submit({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-busy={pending}>{pending ? "Please wait…" : children}</button>;
}
export function Composer({ userId }: { userId: string }) {
  const [n, setN] = useState(0);
  return <>
    <textarea name="body" aria-label="New post" placeholder="Ask a question or share a win" maxLength={2000} rows={3}
      onChange={(e) => setN(e.target.value.length)} onBlur={(e) => setN(e.target.value.length)} />
    <Attach userId={userId} />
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
