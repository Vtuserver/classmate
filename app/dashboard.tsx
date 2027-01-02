import { Bot } from "lucide-react";
import { FileCheck2 } from "lucide-react";
import { GraduationCap, Lightbulb, FlaskConical, Pencil, BookOpenText, School } from "lucide-react";
import Link from "next/link";
import type { ObjectId } from "mongodb";
import { Users, Radio, BookOpen, CheckSquare, Calendar, MessageCircle, Library, Wallet } from "lucide-react";
import { mongo } from "@/lib/server";

const actions = [["/classmate-ai", "Classmate AI", Bot, "#7a1fa2"], ["/cbt", "CBT", FileCheck2, "#0b6b8a"], ["/communities", "Classrooms", School, "#4B19C8"], ["/live", "Go live", Radio, "#c2255c"], ["/messages", "Chats", MessageCircle, "#0a7c66"], ["/resources", "Resources", BookOpen, "#b25e00"],
  ["/library", "Library", Library, "#1c64c4"], ["/events", "Events", Calendar, "#6428E8"], ["/study-plan", "Study plan", CheckSquare, "#3b6d11"]  , ["/account", "Earnings", Wallet, "#8a6100"]] as const;

export async function Dashboard({ user }: { user: { _id: ObjectId; name: string; balance?: number; accountType?: string } }) {
  const { db } = await mongo();
  const [followers, communities, posts, tasks] = await Promise.all([db.collection("follows").countDocuments({ followingId: user._id }),
    db.collection("communities").countDocuments({ members: user._id }), db.collection("posts").countDocuments({ authorId: user._id }),
    db.collection("study_tasks").countDocuments({ userId: user._id, done: false })]);
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Lagos" }));
  return <section aria-label="Overview">
    <div className="card hero dash"><div className="edu" aria-hidden><GraduationCap /><Lightbulb /><BookOpenText /><FlaskConical /><Pencil /></div><p>{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}</p><h1>{user.name}</h1><p>Your academic classroom, always.</p>
      <Link className="cta" href="/communities">Join a study group</Link>
      <div className="dash-stats">{([["Followers", followers, `/profile/${user._id}/people`], ["Classrooms", communities, "/communities"], ["Posts", posts, "/profile"], ["Open tasks", tasks, "/study-plan"]] as const).map(([label, n, href]) =>
        <Link key={label} href={href}><b>{n.toLocaleString("en-NG")}</b>{label}</Link>)}
        {(user.balance || (user.accountType && user.accountType !== "normal")) ? <Link href="/account"><b>₦{(user.balance ?? 0).toLocaleString("en-NG")}</b>Earnings</Link> : null}</div></div>
    <div className="quick">{actions.map(([href, label, Icon, color]) => <Link key={href} href={href}><span style={{ background: color }}><Icon size={22} /></span>{label}</Link>)}</div>
  </section>;
}
