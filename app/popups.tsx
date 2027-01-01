"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PushButton } from "./push/button";

type Item = { id: string; text: string; at: number };
export function Popups({ publicKey }: { publicKey?: string }) {
  const [items, setItems] = useState<Item[]>([]), [ask, setAsk] = useState(false);
  const since = useRef(0), router = useRouter();
  useEffect(() => {
    try { setAsk(!!publicKey && "Notification" in window && Notification.permission === "default" && !localStorage.getItem("alerts-later")); } catch {}
    const check = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/alerts?since=${since.current}`);
        if (!res.ok) return;
        const data = await res.json();
        since.current = data.now;
        if (data.items.length) { setItems(data.items); router.refresh(); setTimeout(() => setItems([]), 8000); }
      } catch {}
    };
    check();
    const t = setInterval(check, 20000);
    return () => clearInterval(t);
  }, []);
  const later = () => { setAsk(false); try { localStorage.setItem("alerts-later", "1"); } catch {} };
  return <div className="toasts" aria-live="polite">
    {items.map((n) => <div key={n.id + n.at} className="toast"><a href={`/notifications/${n.id}`}>🔔 {n.text}</a><button className="link" aria-label="Close" onClick={() => setItems((l) => l.filter((x) => x.id !== n.id))}>✕</button></div>)}
    {ask && <div className="toast ask"><b>Get pop-up alerts, even when Classmate is closed</b><PushButton publicKey={publicKey} /><button className="link" onClick={later}>Not now</button></div>}
  </div>;
}
