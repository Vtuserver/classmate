import { Media } from "@/app/media";
import type { Document, WithId } from "mongodb";
import { MoreHorizontal, MessageCircle, Bookmark } from "lucide-react";
import { Submit, Like } from "./ui";
import { Report } from "./report";
import { comment, toggleLike, deletePost } from "./actions";
import { editPost, deleteOwn, toggleSave, reply } from "./post-actions";
import { togglePin } from "./pin-actions";

type Text = { author: string; body: string; to?: number };

export function PostCard({ post: p, userId, canWrite, moderator }: { post: WithId<Document>; userId: string; canWrite: boolean; moderator?: boolean }) {
  const id = String(p._id), own = String(p.authorId) === userId;
  const has = (list: unknown[] = []) => list.some((x) => String(x) === userId);
  const hidden = <input type="hidden" name="id" value={id} />;
  return <article className="card post">
    <div className="row start"><span className="avatar" aria-hidden>{p.author[0].toUpperCase()}</span>
      <div><b><a href={`/profile/${p.authorId}`}>{p.author}</a></b><br />
        <small><a href={`/post/${id}`}>{p.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })}</a>{p.editedAt && " · edited"}{p.pinned && " · 📌 Pinned"}</small></div></div>
    <details className="dots"><summary aria-label="Post options"><MoreHorizontal /></summary><div className="menu">
      {own && canWrite && <details><summary>Edit</summary><form action={editPost}>{hidden}<textarea name="body" aria-label="Edit post" defaultValue={p.body} required maxLength={2000} rows={3} /><Submit>Save changes</Submit></form></details>}
      {moderator && p.communityId && <form action={togglePin}>{hidden}<Submit className="like">{p.pinned ? "Unpin" : "Pin"}</Submit></form>}
      {(own || moderator) && <details><summary>Delete</summary><form action={own ? deleteOwn : deletePost}>{hidden}<Submit>Confirm delete</Submit></form></details>}
      {!own && <Report id={id} />}
    </div></details>
    <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
    <Media items={p.media} />
    <div className="row start">
      <Like id={id} count={p.likes.length} liked={has(p.likes)} action={toggleLike} />
      <form action={toggleSave}>{hidden}<button className={has(p.savedBy) ? "like on" : "like"} aria-pressed={has(p.savedBy)} aria-label="Save"><Bookmark size={18} fill={has(p.savedBy) ? "currentColor" : "none"} /></button></form>
    </div>
    <details><summary><MessageCircle size={16} /> {p.comments.length + (p.replies?.length ?? 0)} comments</summary>
      {p.comments.map((c: Text, i: number) => <div key={i}>
        <p className="bubble"><b>{c.author}</b><br />{c.body}</p>
        <div style={{ marginLeft: 24 }}>
          {p.replies?.filter((r: Text) => r.to === i).map((r: Text, n: number) => <p key={n} className="bubble"><b>{r.author}</b><br />{r.body}</p>)}
          {canWrite && <details><summary>Reply</summary><form action={reply}>{hidden}<input type="hidden" name="to" value={i} />
            <input name="body" aria-label="Reply" placeholder="Write a reply" required maxLength={500} /><Submit>Reply</Submit></form></details>}
        </div></div>)}
      {canWrite && <form action={comment}>{hidden}<input name="body" aria-label="Comment" placeholder="Write a comment" required maxLength={500} /><Submit>Comment</Submit></form>}
    </details>
  </article>;
}
