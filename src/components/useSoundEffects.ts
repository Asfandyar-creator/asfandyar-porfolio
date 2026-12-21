"use client";

import { useEffect, useRef, useCallback, useState } from "react";

export function useSoundEffects(soundEnabled: boolean) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(0.25); // Default 25%

  // Initialize AudioContext & Background Music on client
  useEffect(() => {
    if (typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && !audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }

      if (!bgMusicRef.current) {
        const audio = new Audio("/audio/ambient.mp3");
        audio.loop = true;
        audio.volume = 0.25;
        bgMusicRef.current = audio;
      }
    }

    return () => {
      if (bgMusicRef.current) {
        bgMusicRef.current.pause();
      }
    };
  }, []);

  // Sync background music with soundEnabled toggle
  useEffect(() => {
    if (!bgMusicRef.current) return;

    if (soundEnabled) {
      bgMusicRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.log("Audio autoplay waiting for user interaction:", err));
    } else {
      bgMusicRef.current.pause();
      setIsPlaying(false);
    }
  }, [soundEnabled]);

  const resumeContext = useCallback(async () => {
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }
  }, []);

  // Real-time volume controller
  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (bgMusicRef.current) {
      bgMusicRef.current.volume = clamped;
    }
  }, []);

  // Mechanical keystroke click sound
  const playClickSound = useCallback(() => {
    if (!soundEnabled || !audioCtxRef.current) return;
    resumeContext();

    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    const freq = 600 + Math.random() * 300;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.035);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  }, [soundEnabled, resumeContext]);

  // Boot completed chime
  const playBootChime = useCallback(() => {
    if (!soundEnabled || !audioCtxRef.current) return;
    resumeContext();

    const ctx = audioCtxRef.current;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.06);

      gain.gain.setValueAtTime(0, ctx.currentTime + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.06 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + i * 0.06);
      osc.stop(ctx.currentTime + i * 0.06 + 0.5);
    });
  }, [soundEnabled, resumeContext]);

  return { playClickSound, playBootChime, isPlaying, volume, setVolume };
}