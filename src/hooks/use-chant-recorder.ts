import { useCallback, useEffect, useRef, useState } from "react";

const MAX_S = 180;
const BARS = 24;

/** Microphone recording with live level bars and a 3-minute cap. */
export function useChantRecorder() {
  const [state, setState] = useState<"idle" | "recording" | "denied" | "unsupported">("idle");
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const [elapsed, setElapsed] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef<number>(0);
  const resolveStop = useRef<((b: Blob | null) => void) | null>(null);
  const t0 = useRef(0);

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void ctx.current?.close().catch(() => undefined);
    ctx.current = null;
    setLevels(Array(BARS).fill(0));
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  const stop = useCallback((): Promise<Blob | null> => {
    const r = rec.current;
    if (!r || r.state === "inactive") return Promise.resolve(null);
    return new Promise((res) => {
      resolveStop.current = res;
      r.stop();
    });
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("unsupported");
      return false;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false },
      });
      stream.current = s;
      const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) =>
        MediaRecorder.isTypeSupported(m),
      );
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        const type = (r.mimeType || "audio/webm").replace(/^video\//, "audio/");
        const blob = new Blob(chunks.current, { type });
        cleanup();
        setState("idle");
        resolveStop.current?.(blob.size ? blob : null);
        resolveStop.current = null;
      };
      rec.current = r;
      r.start(250);

      const ac = new AudioContext();
      ctx.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 512;
      ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      t0.current = performance.now();
      const tick = () => {
        an.getByteFrequencyData(buf);
        const step = Math.floor(buf.length / 2 / BARS);
        setLevels(Array.from({ length: BARS }, (_, i) => (buf[i * step + 2] ?? 0) / 255));
        const sec = (performance.now() - t0.current) / 1000;
        setElapsed(sec);
        if (sec >= MAX_S) void stop();
        else raf.current = requestAnimationFrame(tick);
      };
      tick();
      setState("recording");
      return true;
    } catch {
      cleanup();
      setState("denied");
      return false;
    }
  }, [cleanup, stop]);

  return { state, levels, elapsed, start, stop, maxS: MAX_S };
}
