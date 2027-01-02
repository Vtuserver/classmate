"use client";
import { Picker } from "./picker";
import { Smile } from "lucide-react";
import { Camera } from "./camera";
import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Paperclip, Mic, Square, PenLine, Camera as CameraIcon } from "lucide-react";
import { Board } from "./board";
import type { Item } from "@/lib/media";

export function Attach({ userId, noStickers }: { userId: string; noStickers?: boolean }) {
  const [picker, setPicker] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const [board, setBoard] = useState(false);
  const [camera, setCamera] = useState(false);
  const input = useRef<HTMLInputElement>(null), recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => {
    const form = input.current?.form, clear = () => { setItems([]); setStatus(""); };
    form?.addEventListener("reset", clear);
    return () => { form?.removeEventListener("reset", clear); recorder.current?.stream.getTracks().forEach((t) => t.stop()); };
  }, []);
  // Puts the emoji where the cursor is in the message box
  function addEmoji(emoji: string) {
    const box = input.current?.form?.querySelector<HTMLTextAreaElement>('[name="body"]');
    if (!box || (box.maxLength > 0 && box.value.length + emoji.length > box.maxLength)) return;
    box.setRangeText(emoji, box.selectionStart, box.selectionEnd, "end");
    box.dispatchEvent(new Event("input", { bubbles: true }));
  }
  async function send(file: Blob, name: string) {
    if (file.size > 25 * 1024 * 1024) return setStatus("Files must be under 25 MB.");
    const type = file.type.split(";")[0];
    input.current?.setCustomValidity("Wait for the upload to finish.");
    setStatus("Uploading…");
    try {
      const { url } = await upload(`u/${userId}/${name.replace(/[^\w.-]/g, "_")}`, file, { access: "public", handleUploadUrl: "/api/upload", contentType: type });
      setItems((list) => [...list, { url, kind: (/^(image|video|audio)\//.test(type) ? type.split("/")[0] : "file") as Item["kind"] }].slice(0, 4));
      setStatus("");
    } catch { setStatus("Upload failed. Check the file type and connection, or your daily limit under Plus."); }
    input.current?.setCustomValidity("");
  }
  async function record() {
    if (recording) return recorder.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = (recorder.current = new MediaRecorder(stream)), parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRecording(false);
        send(new Blob(parts, { type: r.mimeType }), r.mimeType.includes("mp4") ? "voice.m4a" : "voice.webm"); };
      r.start(); setRecording(true); setStatus("Recording… tap stop to attach.");
      setTimeout(() => r.state === "recording" && r.stop(), 300000);
    } catch { setStatus("Allow microphone access to record."); }
  }
  return <div className="attach">
    <label className="like"><Paperclip size={18} /><span>Attach</span><input ref={input} type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" hidden
      onChange={(e) => { const file = e.target.files?.[0]; if (file) send(file, file.name); e.target.value = ""; }} /></label>
    <button type="button" className={recording ? "like on" : "like"} onClick={record}>{recording ? <Square size={18} /> : <Mic size={18} />}{recording ? "Stop" : "Voice"}</button>
    <button type="button" className="like" onClick={() => setBoard(!board)}><PenLine size={18} />Board</button>
    <button type="button" className="like" onClick={() => setCamera(!camera)}><CameraIcon size={18} />Camera</button>
    <button type="button" className="like" aria-expanded={picker} onClick={() => setPicker(!picker)}><Smile size={18} />Emoji</button>
    <small role="status">{status}{items.length > 0 && ` ${items.length} attached`}</small>
    {picker && <Picker onEmoji={addEmoji} onSticker={noStickers ? undefined : (id) => { setItems((l) => [...l.filter((x) => x.url !== `sticker:${id}`), { url: `sticker:${id}`, kind: "sticker" as const }].slice(0, 4)); setPicker(false); }} />}
    {camera && <Camera onSnap={(b) => { send(b, "photo.jpg"); setCamera(false); }} />}
    {board && <Board doneLabel="Attach drawing" onDone={(c) => c.toBlob((b) => { if (b) { send(b, "board.png"); setBoard(false); } }, "image/png")} />}
    {items.map((m) => <input key={m.url} type="hidden" name="media" value={JSON.stringify(m)} />)}
    {items.length > 0 && <button type="button" className="link" onClick={() => setItems([])}>Remove</button>}
  </div>;
}
