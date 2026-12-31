import { PictureInput } from "@/app/picture-input";
import { Submit } from "@/app/ui";
import { requireUser, mongo } from "@/lib/server";
import { createCommunity, joinCommunity } from "../actions";

export default async function Communities() {
  const u = await requireUser();
  const list = await (await mongo()).db.collection("communities").find().limit(50).toArray();
  return <>
    <h1>Communities</h1>
    <form action={createCommunity} className="card"><input name="name" placeholder="Community name" required /><input name="description" placeholder="Description" /><input name="rules" placeholder="Community rules (optional)" maxLength={500} /><PictureInput /><Submit>Create community</Submit></form>
    {list.map((c) => <div key={String(c._id)} className="card">
      {c.picture ? <img className="cover" src={c.picture} alt="" loading="lazy" /> : <div className="cover" style={{ background: `hsl(${(c.name.charCodeAt(0) * 47) % 360} 55% 40%)` }}>{c.name[0].toUpperCase()}</div>}<b><a href={`/communities/${c._id}`}>{c.name}</a></b><p>{c.description}</p><small>{c.members.length} members</small>
      {c.members.some((m: unknown) => String(m) === String(u._id)) ? <p>Joined</p> :
        <form action={joinCommunity}><input type="hidden" name="id" value={String(c._id)} /><Submit>Join</Submit></form>}
    </div>)}
  </>;
}
