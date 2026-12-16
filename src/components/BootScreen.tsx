"use client";

import React, { useState, useEffect } from "react";
import { Terminal, Volume2, VolumeX } from "lucide-react";
import { PORTFOLIO_DATA } from "../data/portfolioData";

interface BootScreenProps {
  onEnter: (soundEnabled: boolean) => void;
}

export default function BootScreen({ onEnter }: BootScreenProps) {
  const [step, setStep] = useState(0);
  const [loss, setLoss] = useState(2.451);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const initialLogs = [
      `$ python train.py --model ${PORTFOLIO_DATA.name.toLowerCase()}-v1.0 --device cuda:0`,
      "[INFO] Initializing PyTorch runtime...",
      `[INFO] Loading weights from weights/checkpoint_faisalabad.pt`,
      `[INFO] Target: ${PORTFOLIO_DATA.headline}`,
      "[INFO] Compiling Neural Graph & ThreeJS Environment...",
    ];

    let currentLog = 0;
    const logInterval = setInterval(() => {
      if (currentLog < initialLogs.length) {
        setLogs((prev) => [...prev, initialLogs[currentLog]]);
        currentLog++;
      } else {
        clearInterval(logInterval);
      }
    }, 280);

    const trainInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(trainInterval);
          setIsReady(true);
          return 100;
        }
        const next = prev + 5;
        setStep(Math.floor((next / 100) * 6000));
        setLoss((l) => Math.max(0.012, +(l - 0.11).toFixed(3)));
        return next;
      });
    }, 60);

    return () => {
      clearInterval(logInterval);
      clearInterval(trainInterval);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080b] text-slate-300 font-mono p-4">
      <div className="w-full max-w-2xl bg-[#0d0f17] border border-[#1e2436] rounded-lg shadow-2xl p-6 relative overflow-hidden">
        {/* Glowing top line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-900 via-emerald-500 to-emerald-400" />

        {/* Terminal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1e2436] mb-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Terminal size={16} className="text-emerald-400" />
            <span>asfandyar@workstation: ~/portfolio_v1</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
          </div>
        </div>

        {/* Terminal Logs */}
        <div className="space-y-1.5 text-xs text-slate-400 mb-6 min-h-[130px]">
          {logs.map((log, index) => (
            <p key={index} className="leading-relaxed">
              <span className="text-emerald-400">&gt;</span> {log}
            </p>
          ))}
          {logs.length >= 5 && (
            <p className="text-emerald-300 font-bold animate-pulse">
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