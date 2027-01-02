"use client";
import { emojis, stickers } from "@/lib/stickers";

export function Picker({ onEmoji, onSticker }: { onEmoji: (e: string) => void; onSticker?: (id: string) => void }) {
  return <div className="picker">
    <div className="emoji-grid">{emojis.map((e) => <button key={e} type="button" aria-label={`Add ${e}`} onClick={() => onEmoji(e)}>{e}</button>)}</div>
    {onSticker && <><b>Stickers</b><div className="sticker-grid">{Object.entries(stickers).map(([id, [icon, label, color]]) =>
      <button key={id} type="button" className="sticker" style={{ background: color }} onClick={() => onSticker(id)}><span>{icon}</span>{label}</button>)}</div></>}
  </div>;
}
