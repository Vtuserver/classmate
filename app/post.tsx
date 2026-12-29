import type { Document, WithId } from "mongodb";
import { Submit, Like } from "./ui";
import { Report } from "./report";
import { togglePin } from "./pin-actions";
import { comment, toggleLike, deletePost } from "./actions";
import { editPost, deleteOwn, toggleSave, reply } from "./post-actions";

type Text = { author: string; body: string; to?: number };

export function PostCard({ post: p, userId, canWrite, moderator }: { post: WithId<Document>; userId: string; canWrite: boolean; moderator?: boolean }) {
  const id = String(p._id), own = String(p.authorId) === userId;
  const has = (list: unknown[] = []) => list.some((x) => String(x) === userId);
  const hidden = <input type="hidden" name="id" value={id} />;
  return <article className="card">
    <b><a href={`/profile/${p.authorId}`}>{p.author}</a></b><br />
    <small>{p.createdAt.toLocaleDateString("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" })}{p.editedAt && " · edited"}{p.pinned && " · 📌 Pinned"}</small>
    <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
    <div className="row start">
      <Like id={id} count={p.likes.length} liked={has(p.likes)} action={toggleLike} />
      <form action={toggleSave}>{hidden}<Submit className="like">{has(p.savedBy) ? "Saved ✓" : "Save"}</Submit></form>
    </div>
    <details><summary>Comments ({p.comments.length + (p.replies?.length ?? 0)})</summary>
      {p.comments.map((c: Text, i: number) => <div key={i}>
        <p><b>{c.author}:</b> {c.body}</p>
        <div style={{ marginLeft: 24 }}>
          {p.replies?.filter((r: Text) => r.to === i).map((r: Text, n: number) => <p key={n}><b>{r.author}:</b> {r.body}</p>)}
          {canWrite && <details><summary>Reply</summary><form action={reply}>{hidden}<input type="hidden" name="to" value={i} />
            <input name="body" aria-label="Reply" placeholder="Write a reply" required maxLength={500} /><Submit>Reply</Submit></form></details>}
        </div></div>)}
      {canWrite && <form action={comment}>{hidden}<input name="body" aria-label="Comment" placeholder="Write a comment" required maxLength={500} /><Submit>Comment</Submit></form>}
    </details>
    {own && canWrite && <details><summary>Edit</summary><form action={editPost}>{hidden}<textarea name="body" aria-label="Edit post" defaultValue={p.body} required maxLength={2000} rows={3} /><Submit>Save changes</Submit></form></details>}
    {(own || moderator) && <details><summary>Delete</summary><form action={own ? deleteOwn : deletePost}>{hidden}<Submit>Confirm delete</Submit></form></details>}
    {moderator && p.communityId && <form action={togglePin}>{hidden}<Submit className="like">{p.pinned ? "Unpin" : "Pin"}</Submit></form>}
    {!own && <Report id={id} />}
  </article>;
}
