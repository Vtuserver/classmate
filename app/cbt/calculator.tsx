"use client";
import { useState } from "react";

// Works out the sum without running the text as code.
function calc(s: string): number {
  let i = 0;
  const eat = (c: string) => (s[i] === c ? (i++, true) : false);
  function atom(): number {
    if (eat("-")) return -atom();
    if (eat("√")) return Math.sqrt(atom());
    if (eat("(")) { const v = sum(); eat(")"); return v; }
    const n = s.slice(i).match(/^\d*\.?\d+/);
    if (!n) throw new Error();
    i += n[0].length;
    return Number(n[0]);
  }
  function power(): number { const v = atom(); return eat("^") ? v ** power() : v; }
  function product(): number { let v = power(); for (;;) { if (eat("×")) v *= power(); else if (eat("÷")) v /= power(); else if (eat("%")) v /= 100; else return v; } }
  function sum(): number { let v = product(); for (;;) { if (eat("+")) v += product(); else if (eat("-")) v -= product(); else return v; } }
  const v = sum();
  if (i < s.length || !Number.isFinite(v)) throw new Error();
  return Math.round(v * 1e10) / 1e10;
}
export function Calculator() {
  const [s, set] = useState("");
  const press = (k: string) => {
    if (k === "C") return set("");
    if (k === "⌫") return set(s.slice(0, -1));
    if (k === "=") { try { set(String(calc(s))); } catch { set("Error"); } return; }
    set((s === "Error" ? "" : s) + k);
  };
  return <div className="calc"><output>{s || "0"}</output>{"C ( ) ⌫ √ ^ % ÷ 7 8 9 × 4 5 6 - 1 2 3 + 0 . =".split(" ").map((k) => <button key={k} type="button" onClick={() => press(k)}>{k}</button>)}</div>;
}
