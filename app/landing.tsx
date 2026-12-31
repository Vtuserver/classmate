import Link from "next/link";
import { MessageCircle, Users, Radio, BookOpen, CheckSquare, Calendar } from "lucide-react";
import { getPlans } from "@/lib/plans";

const features = [[Users, "Communities", "Join groups for your course or interests. Ask questions and get answers."], [MessageCircle, "Messages", "Chat privately, send files and record voice notes."],
  [Radio, "Live sessions", "Study together on video or audio, with a shared drawing board."], [BookOpen, "Library and resources", "Keep your notes and share helpful materials."],
  [CheckSquare, "Study planner", "Track tasks, deadlines and your study streak."], [Calendar, "Events", "Find and register for academic events."]] as const;

export async function Landing() {
  const plans = await getPlans().catch(() => []);
  return <div className="landing">
    <header className="row"><b className="brand">Classmate</b><div><Link href="/login">Log in</Link> <Link className="cta" href="/register">Sign up</Link></div></header>
    <section className="card hero big"><h1>Learn. Connect. <span>Grow.</span></h1><p>Your academic community, always. Meet classmates, share knowledge and study together in one place.</p>
      <Link className="cta" href="/register">Create your free account</Link></section>
    <h2>Everything you need to study together</h2>
    <div className="tiles">{features.map(([Icon, title, text]) => <div key={title} className="card"><Icon size={28} color="#6428E8" /><h3>{title}</h3><p>{text}</p></div>)}</div>
    <h2>Get started in three steps</h2>
    <div className="tiles">{[["1. Sign up", "Pick your username and add your school."], ["2. Join", "Find communities and follow classmates."], ["3. Study", "Post, chat and go live together."]].map(([t, d]) => <div key={t} className="card"><h3>{t}</h3><p>{d}</p></div>)}</div>
    {!!plans.length && <><h2>Simple plans</h2><div className="tiles">{plans.map((p) => <div key={p._id} className="card"><h3>{p.name}</h3><b>{p.price ? `₦${p.price.toLocaleString("en-NG")}` : "Free"}</b>{p.months > 0 && <small> for {p.months} month(s)</small>}<p><small>{p.join} live joins a month · {p.uploads} attachments a day</small></p></div>)}</div></>}
    <section className="card hero"><h2>Your classmates are waiting</h2><Link className="cta" href="/register">Join Classmate</Link></section>
    <footer><Link href="/about">About</Link> · <Link href="/features">Features</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></footer>
  </div>;
}
