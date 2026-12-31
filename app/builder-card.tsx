import { Mail, Phone, MapPin, Globe } from "lucide-react";
import type { Builder } from "@/lib/builder";

export function BuilderCard({ b }: { b: Builder }) {
  return <div className="builder">
    {b.photo && <img src={b.photo} alt={`Photo of ${b.name}`} />}
    <div><h3>{b.name}</h3>{b.role && <p className="tag">{b.role}</p>}{b.bio && <p style={{ whiteSpace: "pre-wrap" }}>{b.bio}</p>}
      <ul>{b.email && <li><Mail size={18} /><a href={`mailto:${b.email}`}>{b.email}</a></li>}
        {b.phone && <li><Phone size={18} /><a href={`tel:${b.phone.replace(/[^+\d]/g, "")}`}>{b.phone}</a></li>}
        {b.address && <li><MapPin size={18} />{b.address}</li>}
        {b.website && <li><Globe size={18} /><a href={b.website} target="_blank" rel="noopener noreferrer">{b.website}</a></li>}</ul></div></div>;
}
