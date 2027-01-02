"use client";
import { useEffect, useRef, useState } from "react";

export function Camera({ onSnap }: { onSnap: (photo: Blob) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment"), [error, setError] = useState("");
  useEffect(() => {
    let stream: MediaStream | undefined, closed = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: facing } }).then((s) => {
      if (closed) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      if (video.current) video.current.srcObject = s;
    }).catch(() => setError("Allow camera access to take a picture."));
    return () => { closed = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [facing]);
  function snap() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((b) => b && onSnap(b), "image/jpeg", 0.85);
  }
  return <div className="board">{error ? <p className="error">{error}</p> : <video ref={video} autoPlay muted playsInline className="media" />}
    <div className="row start"><button type="button" onClick={snap}>Snap picture</button><button type="button" className="like" onClick={() => setFacing(facing === "user" ? "environment" : "user")}>Switch camera</button></div></div>;
}
