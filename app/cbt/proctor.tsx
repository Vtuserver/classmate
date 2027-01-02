"use client";
import { useEffect, useRef, useState } from "react";
import { Exam, type ExamProps } from "./exam";

// Shows the exam only while the camera is recording. Each minute is uploaded as its own clip.
export function Proctor({ record, ...exam }: ExamProps & { record: boolean }) {
  const video = useRef<HTMLVideoElement>(null), stop = useRef<() => void>(() => {}), opened = useRef(Date.now());
  const [state, setState] = useState<"off" | "on" | "lost">("off"), [error, setError] = useState(""), [left, setLeft] = useState(exam.left);
  useEffect(() => () => stop.current(), []);
  async function begin() {
    setError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) return setError("This browser can’t record. Use an updated Chrome or Safari.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: "user" }, audio: true });
      let running = true, recorder: MediaRecorder, timer: number;
      const segment = () => {
        const parts: Blob[] = [];
        recorder = new MediaRecorder(stream, { videoBitsPerSecond: 150000, audioBitsPerSecond: 32000 });
        recorder.ondataavailable = (e) => parts.push(e.data);
        recorder.onstop = () => {
          const clip = new Blob(parts, { type: recorder.mimeType });
          const send = (tries: number): Promise<unknown> => fetch(`/api/cbt/video?attempt=${exam.attempt}`, { method: "POST", headers: { "Content-Type": clip.type }, body: clip })
            .then((r) => { if (!r.ok) throw new Error(); }).catch(() => tries > 0 ? new Promise((ok) => setTimeout(ok, 5000)).then(() => send(tries - 1)) : setError("Some video could not be uploaded. Check your connection."));
          if (clip.size) send(3);
          if (running) segment(); else stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        timer = window.setTimeout(() => recorder.state === "recording" && recorder.stop(), 60000);
      };
      stop.current = () => { running = false; clearTimeout(timer); if (recorder.state === "recording") recorder.stop(); };
      stream.getVideoTracks()[0].onended = () => { stop.current(); setState("lost"); };
      segment();
      if (video.current) video.current.srcObject = stream;
      if (exam.left !== null) setLeft(Math.max(0, exam.left - Math.round((Date.now() - opened.current) / 1000)));
      setState("on");
    } catch { setError("Allow camera and microphone access to continue."); }
  }
  if (!record) return <Exam {...exam} />;
  return <>
    <video ref={video} autoPlay muted playsInline className={state === "on" ? "selfview" : "sr"} aria-label="Your camera" />
    {state !== "on" && <div className="card cbt-end"><span>🎥</span><h2>{state === "lost" ? "Camera stopped" : "Camera check"}</h2>
      <p>This exam is recorded with your camera and microphone. The questions appear once recording starts. Your timer is already running.</p>
      <button onClick={() => location.reload()} hidden={state !== "lost"}>Reconnect</button><button onClick={begin} hidden={state === "lost"}>Start recording</button></div>}
    {error && <p className="error" role="alert">{error}</p>}
    {state === "on" && <><p className="rec">● Recording</p><Exam {...exam} left={left} /></>}
  </>;
}
