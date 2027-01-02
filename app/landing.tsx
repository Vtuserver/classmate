import { Bot, FileCheck2 } from "lucide-react";
import { GraduationCap, Lightbulb, FlaskConical, Pencil, BookOpenText } from "lucide-react";
import Link from "next/link";
import { MessageCircle, Users, Radio, BookOpen, CheckSquare, Calendar, Check, Heart, Mic } from "lucide-react";
import { getBuilder } from "@/lib/builder";
import { BuilderCard } from "./builder-card";
import { getPlans } from "@/lib/plans";

const features = [[Bot, "Classmate AI", "Get explanations, summaries, revision questions and flashcards.", "#7a1fa2"],
  [FileCheck2, "CBT", "Set and take timed tests with automatic and manual marking.", "#0b6b8a"],
  [Users, "Classrooms", "Join groups for your course. Ask questions and get answers.", "#4B19C8"],
  [MessageCircle, "Chats", "Chat privately, share files and send voice notes.", "#0a7c66"],
  [Radio, "Live sessions", "Study on video or audio with a shared drawing board.", "#c2255c"],
  [BookOpen, "Library", "Keep notes, documents and recordings in one place.", "#b25e00"],
  [CheckSquare, "Study planner", "Track deadlines, tasks and your study streak.", "#1c64c4"],
  [Calendar, "Events", "Discover and register for academic events.", "#6428E8"]] as const;
const faqs = [["Is Classmate free?", "Yes. You can post, join classrooms and chat on the Free plan. Paid plans raise your limits."],
  ["Do paid plans renew automatically?", "No. You pay once for the period and choose whether to renew."],
  ["Can I use it on my phone?", "Yes. It works in your phone’s browser, and you can add it to your Home Screen."]];

export async function Landing() {
  const plans = await getPlans().catch(() => []);
  const builder = await getBuilder().catch(() => null);
  return <div className="landing lp">
    <header><b className="brand">Classmate</b><div className="lp-links"><a href="#features">Features</a><a href="#plans">Plans</a><a href="#earn">Earn</a><a href="#faq">FAQ</a>{builder?.name && <a href="#builder">Builder</a>}</div><Link className="lp-btn ghost" href="/login">Log in</Link></header>
    <section className="lp-hero"><div className="edu" aria-hidden><GraduationCap /><Lightbulb /><BookOpenText /><FlaskConical /><Pencil /></div>
      <div><span className="lp-pill">For students, lecturers and researchers</span><h1>Learn. Connect. <span>Grow.</span></h1>
        <p>Your academic classroom, always. Meet classmates, share knowledge and study together in one place.</p>
        <div className="lp-actions"><Link className="lp-btn gold" href="/register">Create your free account</Link><Link className="lp-btn light" href="/login">Log in</Link></div></div>
      <div className="lp-preview" aria-hidden><div><b>Biochemistry Study Group</b><p>Can someone explain the Krebs cycle simply?</p><small><Heart size={14} /> Like · <MessageCircle size={14} /> Reply</small></div>
        <div className="mine"><Mic size={16} /> Voice note ▁▃▆▃▅▂ 0:24</div><div><Radio size={16} color="#c2255c" /> <b>Live now:</b> Exam revision</div></div>
    </section>
    <section id="features"><h2>Everything you need to study together</h2>
      <div className="lp-grid">{features.map(([Icon, title, text, color]) => <article key={title} className="lp-card"><span className="lp-icon" style={{ background: color }}><Icon size={22} /></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <section><h2>Start in three steps</h2>
      <ol className="lp-grid lp-steps">{[["Sign up", "Pick a username and add your school."], ["Find your people", "Join classrooms and follow classmates."], ["Study together", "Post, chat and go live."]].map(([t, d], i) => <li key={t} className="lp-card"><em>{i + 1}</em><h3>{t}</h3><p>{d}</p></li>)}</ol></section>
    {!!plans.length && <section id="plans"><h2>Choose your plan</h2><p className="lp-sub">Start free. Upgrade when you need more.</p>
      <div className="lp-grid lp-plans">{plans.map((p) => <article key={p._id} className={p._id === "silver" ? "lp-card best" : "lp-card"}>
        {p._id === "silver" && <span className="lp-ribbon">Recommended</span>}<h3>{p.name}</h3>
        <p className="lp-price">{p.price ? `₦${p.price.toLocaleString("en-NG")}` : "₦0"}<small>{p.months ? ` / ${p.months === 1 ? "month" : p.months === 12 ? "year" : `${p.months} months`}` : " forever"}</small></p>
        <ul>{[`${p.join} live joins a month`, `${p.start} live sessions to host a month`, `${p.uploads} attachments a day`, `${p.ai} AI requests a day*`, `Up to ${p.followers.toLocaleString("en-NG")} followers`].map((x) => <li key={x}><Check size={16} />{x}</li>)}</ul>
        <Link className={p._id === "silver" ? "lp-btn gold" : "lp-btn ghost"} href="/register">{p.price ? `Start with ${p.name}` : "Join free"}</Link></article>)}</div>
      <p className="lp-sub"><small>Create a free account first, then upgrade inside the app. *AI is available when switched on.</small></p></section>}
    <section id="earn"><h2>Earn with Classmate</h2><p className="lp-sub">Upgrade to a Professional or Principal account and get paid for what you teach.</p>
      <div className="lp-grid">{[["Paid classrooms", "Set your own membership fee and how long it lasts."], ["Event tickets", "Sell seats and host the meeting inside Classmate."], ["Withdraw earnings", "Track sales and request a payout to your bank. A platform commission applies."]].map(([t, d]) => <article key={t} className="lp-card"><h3>{t}</h3><p>{d}</p></article>)}</div>
      <div className="lp-actions" style={{ justifyContent: "center" }}><Link className="lp-btn gold" href="/register">Start earning</Link></div></section>
    <section id="faq"><h2>Questions</h2>{faqs.map(([q, a]) => <details key={q} className="lp-card"><summary>{q}</summary><p>{a}</p></details>)}</section>
    <section className="lp-final"><h2>Your classmates are waiting</h2><div className="lp-actions"><Link className="lp-btn gold" href="/register">Join Classmate</Link><Link className="lp-btn light" href="/login">Log in</Link></div></section>
    {builder?.name && <section id="builder"><h2>About the Builder</h2><div className="lp-card"><BuilderCard b={builder} /></div></section>}
    <footer><Link href="/about">About</Link> · <Link href="/builder">Builder</Link> · <Link href="/features">Features</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></footer>
  </div>;
}
