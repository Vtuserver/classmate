import { requireUser } from "@/lib/server";
import { logout } from "@/app/actions";
import { more, admin } from "@/app/menu-items";

export default async function Menu() {
  const u = await requireUser();
  const grid = (items: typeof more | typeof admin) => <div className="stats">{items.map(([href, label, Icon]) => <a key={href} href={href} className="card"><Icon size={24} /><br />{label}</a>)}</div>;
  return <><h1>Menu</h1>{grid(more)}{u.role === "admin" && <><h2>Admin</h2>{grid(admin)}</>}
    <p><a href="/features">Features</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p><form action={logout}><button>Log out</button></form></>;
}
