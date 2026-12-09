"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TARGET_BARS = 36;

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [livePeaks, setLivePeaks] = useState<number[]>(() => Array(TARGET_BARS).fill(0.12));
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const sampledPeaksRef = useRef<number[]>([]);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const cleanupStreams = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close();
    }
    audioCtxRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupStreams();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [cleanupStreams, audioUrl]);

  const startRecording = useCallback(async () => {
    setMicError(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setAudioBlob(null);
    chunksRef.current = [];
    sampledPeaksRef.current = [];
    setElapsedMs(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      // Setup Web Audio API AnalyserNode for real-time waveform bars
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        setIsRecording(false);
        cleanupStreams();
      };

      startTimeRef.current = Date.now();
      recorder.start(100);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setElapsedMs(Date.now() - startTimeRef.current);
      }, 100);

      let lastSampleAt = 0;
      const tickWaveform = (ts: number) => {
        if (ts - lastSampleAt >= 90) {
          lastSampleAt = ts;
          analyser.getByteTimeDomainData(dataArray);
          let maxAmp = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const amp = Math.abs(dataArray[i] - 128) / 128;
            if (amp > maxAmp) maxAmp = amp;
          }
          const normalized = Math.max(0.12, Math.min(1, maxAmp * 2.4));
          sampledPeaksRef.current.push(normalized);
          setLivePeaks((prev) => [...prev.slice(1), normalized]);
        }
        rafRef.current = window.requestAnimationFrame(tickWaveform);
      };
      rafRef.current = window.requestAnimationFrame(tickWaveform);
    } catch {
      setMicError("Không thể truy cập Microphone. Vui lòng cấp quyền ghi âm trên trình duyệt.");
      cleanupStreams();
    }
  }, [audioUrl, cleanupStreams]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const resetRecording = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setElapsedMs(0);
    sampledPeaksRef.current = [];
    setLivePeaks(Array(TARGET_BARS).fill(0.12));
  }, [audioUrl]);

  const getDownsampledPeaks = useCallback((count = 16): number[] => {
    const raw = sampledPeaksRef.current;
    if (raw.length === 0) return livePeaks.slice(-count);
    const result: number[] = [];
    const step = raw.length / count;
    for (let i = 0; i < count; i++) {
      const idx = Math.min(raw.length - 1, Math.floor(i * step));
      result.push(Number(raw[idx].toFixed(2)));
    }
    return result;
  }, [livePeaks]);

  return {
    isRecording,
    elapsedMs,
    livePeaks,
    audioBlob,
    audioUrl,
    micError,
    startRecording,
    stopRecording,
    resetRecording,
    getDownsampledPeaks,
  };
}
