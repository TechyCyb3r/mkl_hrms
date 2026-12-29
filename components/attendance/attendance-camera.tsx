"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AttendanceCamera({ onCapture }: { onCapture: (photo: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [compressing, setCompressing] = useState(false);

  useEffect(() => {
    let active = true;
    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access needs a supported browser and a secure HTTPS connection.");
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (!active) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (cause) {
        const cameraError = cause as DOMException;
        const message = cameraError?.name === "NotAllowedError" ? "Allow camera access in your browser to take the attendance photo."
          : cameraError?.name === "NotFoundError" ? "No camera was found on this device."
          : cameraError?.name === "NotReadableError" ? "Camera is busy in another app. Close it and try again."
          : cameraError instanceof Error ? cameraError.message : "Could not open the camera.";
        if (active) setError(message);
      } finally { if (active) setStarting(false); }
    };
    void startCamera();
    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [attempt]);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) { setError("Camera is still starting. Please wait a moment."); return; }
    setCompressing(true);
    setError("");
    try {
      let best: { photo: string; bytes: number } | null = null;
      for (const maxDimension of [320, 256, 192, 160, 128, 96, 64]) {
        const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not capture the photo. Please try again.");
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.7, 0.55, 0.4, 0.3, 0.2, 0.1, 0.05]) {
          const photo = canvas.toDataURL("image/jpeg", quality);
          // The persisted value is the complete ASCII data URL, so measure that string.
          const bytes = new TextEncoder().encode(photo).byteLength;
          if (bytes <= 3 * 1024 && (!best || bytes > best.bytes)) best = { photo, bytes };
          if (bytes <= 3 * 1024 && bytes >= 2 * 1024) { onCapture(photo); return; }
        }
      }
      if (best) { onCapture(best.photo); return; }
      throw new Error("Could not compress the photo below 3 KB. Please try again with better lighting.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not capture the photo. Please try again.");
    } finally { setCompressing(false); }
  };

  return <div className="space-y-3">
    <div className="overflow-hidden rounded-lg border bg-black">
      {error ? <div className="flex min-h-48 items-center justify-center p-5 text-center text-sm text-white">{error}</div>
        : <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={(event) => { void event.currentTarget.play(); }} className="max-h-72 min-h-48 w-full object-cover" />}
    </div>
    {error ? <Button type="button" variant="outline" className="w-full" onClick={() => { setError(""); setStarting(true); setAttempt((current) => current + 1); }}><RefreshCw className="mr-2 size-4" />Try camera again</Button>
      : <Button type="button" className="w-full" onClick={() => void capture()} disabled={starting || compressing}><Camera className="mr-2 size-4" />{starting ? "Opening camera…" : compressing ? "Compressing photo…" : "Capture Photo (max 3 KB)"}</Button>}
  </div>;
}
