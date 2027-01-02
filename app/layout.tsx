import { LoginPopup } from "./login-popup";
import { Popups } from "./popups";
import "./globals.css";
import "@fontsource-variable/plus-jakarta-sans";
import { Nav } from "./ui";
import { Bell } from "lucide-react";
import { currentUser, mongo } from "@/lib/server";
export const metadata = { title: "Classmate: Learn. Connect. Grow." };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  const unread = u ? await (await mongo()).db.collection("notifications").countDocuments({ userId: u._id, read: false }) : 0;
  return <html lang="en"><body>
    {u && <Nav isAdmin={u.role === "admin"} />}
    {u && <LoginPopup seen={u.popupSeen} />}
    {u && <Popups publicKey={process.env.VAPID_PUBLIC_KEY} />}
    {u && <a className="bell" href="/notifications" aria-label={`Notifications, ${unread} unread`}><Bell size={22} />{unread > 0 && <span>{unread > 99 ? "99+" : unread}</span>}</a>}
    <main>{children}</main>
  </body></html>;
}
