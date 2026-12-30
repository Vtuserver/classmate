"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 10000); return () => clearInterval(t); }, [router]);
  return null;
}

export function ScrollEnd({ count }: { count: number }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [count]);
  return <div ref={end} style={{ scrollMarginBottom: 180 }} />;
}
