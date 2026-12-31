"use client";
import { useEffect, useRef, useState } from "react";
import { useRoomContext, useDataChannel } from "@livekit/components-react";
import { Track, LocalVideoTrack } from "livekit-client";
import { Board } from "@/app/board";

export function Tools({ hostId, isHost, canShare }: { hostId: string; isHost: boolean; canShare: boolean }) {
  const room = useRoomContext();
  const [board, setBoard] = useState(false), [recording, setRecording] = useState(false), [seen, setSeen] = useState(0), [now, setNow] = useState(0);
  const shared = useRef<{ track: LocalVideoTrack; timer: number } | null>(null), stopper = useRef<(() => void) | null>(null);
  // Everyone is told while the host is recording; only the host's notice counts
  const { send } = useDataChannel("rec", (m) => { if (m.from?.identity === hostId) setSeen(Date.now()); });
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 2000); return () => { clearInterval(t); stopper.current?.(); stopShare(); }; }, []);
  async function share(canvas: HTMLCanvasElement) {
    const media = canvas.captureStream(10).getVideoTracks()[0];
    const timer = window.setInterval(() => { const c = canvas.getContext("2d")!; c.fillStyle = "#fff"; c.fillRect(0, 0, 1, 1); }, 500);
    const track = new LocalVideoTrack(media);
    shared.current = { track, timer };
    await room.localParticipant.publishTrack(track, { source: Track.Source.ScreenShare }).catch(() => stopShare());
  }
  function stopShare() {
    const s = shared.current;
    if (s) { clearInterval(s.timer); room.localParticipant.unpublishTrack(s.track); s.track.stop(); shared.current = null; }
    setBoard(false);
  }
  async function record() {
    if (stopper.current) return stopper.current();
    if (typeof MediaRecorder === "undefined") return alert("Recording is not supported on this browser.");
    const audio = new AudioContext(), out = audio.createMediaStreamDestination(), added = new Set<MediaStreamTrack>();
    await audio.resume();
    const canvas = document.createElement("canvas"); canvas.width = 1280; canvas.height = 720;
    const c = canvas.getContext("2d")!;
    // Audio rooms are saved as sound only
    const video = !!document.querySelector(".lk-video-conference");
    const paint = () => {
      const people = [room.localParticipant, ...room.remoteParticipants.values()];
      for (const p of people) for (const pub of p.audioTrackPublications.values()) {
        const t = pub.track?.mediaStreamTrack;
        if (t && !added.has(t)) { added.add(t); audio.createMediaStreamSource(new MediaStream([t])).connect(out); }
      }
      const views = Array.from(document.querySelectorAll<HTMLVideoElement>("[data-lk-theme] video")).filter((v) => v.videoWidth);
      const cols = Math.ceil(Math.sqrt(views.length || 1)), rows = Math.ceil((views.length || 1) / cols), w = 1280 / cols, h = 720 / rows;
      c.fillStyle = "#17152C"; c.fillRect(0, 0, 1280, 720);
      views.forEach((v, i) => { const k = Math.min(w / v.videoWidth, h / v.videoHeight), dw = v.videoWidth * k, dh = v.videoHeight * k;
        c.drawImage(v, (i % cols) * w + (w - dw) / 2, Math.floor(i / cols) * h + (h - dh) / 2, dw, dh); });
    };
    paint();
    const stream = new MediaStream([...(video ? canvas.captureStream(15).getVideoTracks() : []), ...out.stream.getAudioTracks()]);
    const r = new MediaRecorder(stream, { videoBitsPerSecond: 1_000_000 }), parts: Blob[] = [];
    const tell = () => send(new TextEncoder().encode("on"), { reliable: true }).catch(() => {});
    const painter = window.setInterval(paint, 66), notice = window.setInterval(tell, 3000);
    const limit = window.setTimeout(() => stopper.current?.(), 3600000);
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(parts, { type: r.mimeType }));
      a.download = `classmate-recording.${r.mimeType.includes("mp4") ? "mp4" : "webm"}`;
      a.click();
      audio.close();
    };
    stopper.current = () => { stopper.current = null; clearInterval(painter); clearInterval(notice); clearTimeout(limit); r.stop(); setRecording(false); };
    r.start(1000); tell(); setRecording(true);
  }
  return <div style={{ padding: 8 }}>
    <div className="row start">
      {canShare && !board && <button type="button" onClick={() => setBoard(true)}>Share board</button>}
      {isHost && <button type="button" onClick={record}>{recording ? "Stop and save recording" : "Record"}</button>}
      {(recording || now - seen < 8000) && <b style={{ color: "#ff5a6e" }}>● Recording</b>}
    </div>
    {board && <Board onReady={share} onDone={stopShare} doneLabel="Stop sharing" />}
  </div>;
}
