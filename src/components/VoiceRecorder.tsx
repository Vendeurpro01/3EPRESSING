"use client";

import { useEffect, useRef, useState } from "react";

export type Voice = { blob: Blob; url: string; seconds: number };
const MAX_SECONDS = 120;
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;

/** Gros bouton : appuyer pour enregistrer, appuyer pour arrêter. Pour les clients qui préfèrent parler. */
export function VoiceRecorder({ value, onChange }: { value: Voice | null; onChange: (v: Voice | null) => void }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secRef = useRef(0);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); recRef.current?.stop(); }, []);

  async function start() {
    setError("");
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      setError("L'enregistrement vocal n'est pas possible sur ce navigateur.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        if (value) URL.revokeObjectURL(value.url);
        onChange({ blob, url: URL.createObjectURL(blob), seconds: Math.max(1, secRef.current) });
      };
      recRef.current = mr;
      secRef.current = 0;
      setSeconds(0);
      mr.start();
      setRecording(true);
      timerRef.current = setInterval(() => {
        secRef.current += 1;
        setSeconds(secRef.current);
        if (secRef.current >= MAX_SECONDS) mr.stop();
      }, 1000);
    } catch {
      setError("Micro refusé. Autorisez le micro pour laisser un message vocal.");
    }
  }

  const Mic = (
    <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
    </svg>
  );

  return (
    <div>
      {recording ? (
        <button type="button" onClick={() => recRef.current?.stop()}
          className="flex min-h-14 w-full animate-pulse items-center gap-3 rounded-2xl bg-brand-red px-4 py-3 text-left font-semibold text-white">
          {Mic}<span>Appuyez pour arrêter · {mmss(seconds)}</span>
        </button>
      ) : value ? (
        <div>
          <p className="text-sm font-semibold text-green-700">Message vocal enregistré ({mmss(value.seconds)})</p>
          <audio controls src={value.url} className="mt-2 w-full" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={start}>Recommencer</button>
            <button type="button" className="btn-ghost" onClick={() => { URL.revokeObjectURL(value.url); onChange(null); }}>Supprimer</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={start}
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-navy px-4 py-3 text-left font-semibold text-white">
          {Mic}
          <span>Appuyez et parlez<br /><span className="text-sm font-normal opacity-85">Dites ce que vous voulez laver et où vous êtes</span></span>
        </button>
      )}
      {error && <p className="mt-2 text-sm text-brand-red">{error}</p>}
    </div>
  );
}
