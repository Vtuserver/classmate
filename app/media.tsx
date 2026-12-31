import type { Item } from "@/lib/media";

export function Media({ items }: { items?: Item[] }) {
  return <>{items?.map((m) => m.kind === "image" ? <a key={m.url} href={m.url} target="_blank" rel="noopener noreferrer"><img className="media" src={m.url} alt="Attached picture" loading="lazy" /></a>
    : m.kind === "video" ? <video key={m.url} className="media" src={m.url} controls playsInline preload="metadata" />
    : m.kind === "audio" ? <audio key={m.url} className="media" src={m.url} controls preload="metadata" />
    : <a key={m.url} className="media" href={m.url} target="_blank" rel="noopener noreferrer">📄 {decodeURIComponent(m.url.split("/").pop()!)}</a>)}</>;
}
