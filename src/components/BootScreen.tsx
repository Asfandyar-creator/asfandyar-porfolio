"use client";

import React, { useState, useEffect } from "react";
import { Terminal, Volume2, VolumeX } from "lucide-react";
import { PORTFOLIO_DATA } from "../data/portfolioData";

interface BootScreenProps {
  onEnter: (soundEnabled: boolean) => void;
}

const INITIAL_LOGS = [
  "[INFO] Initializing PyTorch runtime...",
  "[INFO] Loading weights from weights/checkpoint_faisalabad.pt",
  `[INFO] Target: ${PORTFOLIO_DATA.headline}`,
  "[INFO] Compiling Neural Graph & ThreeJS Environment...",
  "[INFO] Mounting 3D workstation scene from ./room...",
];

export default function BootScreen({ onEnter }: BootScreenProps) {
  const [step, setStep] = useState(0);
  const [loss, setLoss] = useState(2.451);
  const [progress, setProgress] = useState(0);
  const [logCount, setLogCount] = useState(0);
  const [isReady, setIsReady] = useState(false);

 useEffect(() => {
    // 1. Reveal terminal logs steadily
    const logInterval = setInterval(() => {
      setLogCount((prev) => {
        if (prev >= INITIAL_LOGS.length) {
          clearInterval(logInterval);
          return prev;
        }
        return prev + 1;
      });
    }, 650);

    // 2. Realistic variable-speed progress bar with 2–3 random brief stalls!
    let current = 0;
    let timeoutId: ReturnType<typeof setTimeout>;

    const tick = () => {
      if (current >= 100) {
        setIsReady(true);
        return;
      }

      // Advance by a small random chunk (1% to 5%)
      const jump = Math.floor(Math.random() * 5) + 1;
      current = Math.min(100, current + jump);
      setProgress(current);
      setStep(Math.floor((current / 100) * 6000));
      setLoss((l) => Math.max(0.012, +(l - jump * 0.024).toFixed(3)));

      // 12% chance to briefly pause (350ms–850ms) like a real PyTorch compile step!
      const shouldStall = current > 12 && current < 94 && Math.random() < 0.12;
      const delay = shouldStall
        ? 350 + Math.random() * 500 // Realistic pause
        : 45 + Math.random() * 65;  // Normal snappy tick

      timeoutId = setTimeout(tick, delay);
    };

    timeoutId = setTimeout(tick, 120);

    return () => {
      clearInterval(logInterval);
      clearTimeout(timeoutId);
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080b] text-slate-300 font-mono p-4">
      <div className="w-full max-w-2xl bg-[#0d0f17] border border-[#1e2436] rounded-lg shadow-2xl p-6 relative overflow-hidden">
        {/* Glowing top line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-900 via-emerald-500 to-emerald-400" />

        {/* Terminal Header with train.py command */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1e2436] mb-4 text-xs">
          <div className="flex items-center gap-2 overflow-hidden">
            <Terminal size={16} className="text-emerald-400 shrink-0" />
            <span className="text-slate-200 truncate">
              <span className="text-emerald-400 font-bold">$</span> python train.py --model asfandyar-1 --data ./room
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
          </div>
        </div>

        {/* Terminal Logs */}
        <div className="space-y-1.5 text-xs text-slate-400 mb-6 min-h-[140px]">
          {INITIAL_LOGS.slice(0, logCount).map((log, index) => (
            <p key={index} className="leading-relaxed">
              <span className="text-emerald-400">&gt;</span> {log}
            </p>
          ))}
          {logCount >= INITIAL_LOGS.length && (
            <p className="text-emerald-300 font-bold animate-pulse pt-1">
              [TRAINING] step: {step}/6000 | loss: {loss.toFixed(4)} | accuracy: 99.8%
            </p>
          )}
        </div>

        {/* Training Progress bar */}
        <div className="mb-6">
          <div className="flex justify-between text-xs text-slate-400 mb-1.5 font-mono">
            <span>Model Weights Compilation</span>
            <span className="text-emerald-400 font-bold">{progress}%</span>
          </div>
          <div className="w-full h-2 bg-[#131722] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-100 ease-out shadow-[0_0_12px_#10b981]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="pt-2">
          {isReady ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-400">Model ready. Welcome to the lab.</span>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  onClick={() => onEnter(true)}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold bg-emerald-500 text-black rounded hover:bg-emerald-400 transition shadow-[0_0_15px_rgba(16,185,129,0.3)] cursor-pointer"
                >
                  <Volume2 size={14} />
                  Enter with Sound
                </button>
                <button
                  onClick={() => onEnter(false)}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium border border-[#1e2436] text-slate-300 rounded hover:border-slate-500 hover:text-white transition cursor-pointer"
                >
                  <VolumeX size={14} />
                  Enter Muted
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 text-xs text-slate-500 py-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              Initializing system components...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}