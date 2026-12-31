"use client";
import { useEffect, useRef, useState } from "react";

export function Board({ onReady, onDone, doneLabel }: { onReady?: (c: HTMLCanvasElement) => void; onDone: (c: HTMLCanvasElement) => void; doneLabel: string }) {
  const ref = useRef<HTMLCanvasElement>(null), last = useRef<[number, number] | null>(null);
  const [color, setColor] = useState("#17152C");
  const ctx = () => ref.current!.getContext("2d")!;
  const clear = () => { const c = ctx(); c.fillStyle = "#fff"; c.fillRect(0, 0, 1000, 700); };
  useEffect(() => { clear(); onReady?.(ref.current!); }, []);
  function draw(e: React.PointerEvent) {
    if (!last.current) return;
    const r = ref.current!.getBoundingClientRect(), c = ctx();
    const next: [number, number] = [((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.height) * 700];
    c.strokeStyle = color; c.lineWidth = color === "#ffffff" ? 40 : 5; c.lineCap = "round";
    c.beginPath(); c.moveTo(...last.current); c.lineTo(next[0], next[1] + 0.1); c.stroke();
    last.current = next;
  }
  return <div className="board">
    <canvas ref={ref} width={1000} height={700} aria-label="Drawing board"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = [0, 0]; const r = e.currentTarget.getBoundingClientRect();
        last.current = [((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.height) * 700]; draw(e); }}
      onPointerMove={draw} onPointerUp={() => (last.current = null)} onPointerCancel={() => (last.current = null)} />
    <div className="row start" style={{ flexWrap: "wrap" }}>
      {[["Black", "#17152C"], ["Purple", "#6428E8"], ["Red", "#c00020"], ["Green", "#087a3a"], ["Eraser", "#ffffff"]].map(([name, v]) =>
        <button key={v} type="button" className={color === v ? "like on" : "like"} aria-pressed={color === v} onClick={() => setColor(v)}>{name}</button>)}
      <button type="button" className="like" onClick={clear}>Clear</button>
      <button type="button" onClick={() => onDone(ref.current!)}>{doneLabel}</button>
    </div>
  </div>;
}
