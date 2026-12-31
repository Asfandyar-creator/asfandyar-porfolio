"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import BootScreen from "../components/BootScreen";
import ScreenOverlay from "../components/ScreenOverlay";
import { ViewTarget } from "../components/DeskScene";
import { PORTFOLIO_DATA } from "../data/portfolioData";
import { useSoundEffects } from "../components/useSoundEffects";
import { Terminal, RotateCcw, Volume2, VolumeX, Clock, Mouse } from "lucide-react";
import CustomCursor from "../components/CustomCursor";

const DeskScene = dynamic(() => import("../components/DeskScene"), { ssr: false });

function GithubIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

function LinkedinIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.53 1.53 0 0 0 0-3.06 1.53 1.53 0 0 0 0 3.06m1.4 9.74v-8.37H5.06v8.37h2.8z" />
    </svg>
  );
}

export default function Home() {
  const [booted, setBooted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [currentView, setCurrentView] = useState<ViewTarget>("overview");
  const [timeString, setTimeString] = useState<string>("");
  const [showAudioMenu, setShowAudioMenu] = useState(false);
  const [showDragHint, setShowDragHint] = useState(false);
  const [introStage, setIntroStage] = useState<"idle" | "center" | "corner">("idle");

  const { playClickSound, playBootChime, volume, setVolume } = useSoundEffects(soundEnabled);

  // Live Faisalabad, Pakistan (PKT, UTC+5) Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString("en-US", {
          timeZone: "Asia/Karachi",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close audio dropdown menu on click outside
  useEffect(() => {
    const handleOutsideClick = () => setShowAudioMenu(false);
    if (showAudioMenu) {
      window.addEventListener("click", handleOutsideClick);
    }
    return () => window.removeEventListener("click", handleOutsideClick);
  }, [showAudioMenu]);

  const handleBootEnter = (sound: boolean) => {
  setSoundEnabled(sound);
  setBooted(true);
  setIntroStage("center");
  if (sound) {
    setTimeout(() => playBootChime(), 150);
  }
};

useEffect(() => {
  if (introStage !== "center") return;
  const toCornerTimer = setTimeout(() => setIntroStage("corner"), 1800);
  const showHintTimer = setTimeout(() => setShowDragHint(true), 2500);
  return () => {
    clearTimeout(toCornerTimer);
    clearTimeout(showHintTimer);
  };
}, [introStage]);

  // Auto-hide the "Drag to Orbit" hint after 5 seconds or on first interaction
  useEffect(() => {
    if (!showDragHint) return;

    const timer = setTimeout(() => setShowDragHint(false), 5000);
    const hideOnInteract = () => setShowDragHint(false);

    window.addEventListener("pointerdown", hideOnInteract, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", hideOnInteract);
    };
  }, [showDragHint]);

  const handleSelectView = (view: ViewTarget) => {
    playClickSound();
    setCurrentView(view);
  };

  const toggleSound = () => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    if (nextState) {
      setTimeout(() => playClickSound(), 50);
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#07080b] text-slate-200">
      <CustomCursor />
      {/* 1. Terminal Boot Screen */}
      {!booted && <BootScreen onEnter={handleBootEnter} />}

      {/* 2. Top HUD Navigation */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#07080b]/80 backdrop-blur-md border-b border-[#1e2436] font-mono text-xs">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#0d111a] border border-emerald-500/30 text-[11px]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-slate-400">STATUS:</span>
          <span className="text-emerald-400 font-bold">200 OK</span>
        </div>

        {/* Live Clock + Quick Links + Sound Toggle & Controller */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Live Pakistan Clock */}
          {timeString && (
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0d111a] border border-[#1e2436] text-[11px] text-slate-400">
              <Clock size={12} className="text-emerald-400" />
              <span>{timeString} PKT</span>
            </div>
          )}

          {/* Split Audio Controller: Toggle on Left, Volume Menu on Bars */}
          <div className="relative">
            <div className="flex items-center rounded bg-[#0d111a] border border-[#1e2436] hover:border-slate-500 transition">
              {/* Left Button: Mute / Unmute Toggle */}
              <button
                onClick={toggleSound}
                aria-label="Toggle Sound"
                className="flex items-center gap-1.5 px-2.5 py-1 text-slate-300 hover:text-white transition cursor-pointer"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 size={13} className="text-emerald-400" />
                    <span className="text-[11px] hidden sm:inline text-emerald-400 font-medium">Sound ON</span>
                  </>
                ) : (
                  <>
                    <VolumeX size={13} className="text-slate-500" />
                    <span className="text-[11px] hidden sm:inline text-slate-500">Muted</span>
                  </>
                )}
              </button>

              {/* Subtle Divider */}
              <span className="w-px h-3.5 bg-[#1e2436]" />

              {/* Right Button: Click bars to open/close volume slider */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAudioMenu((prev) => !prev);
                }}
                title="Adjust Volume"
                className="flex items-end gap-0.5 px-2 py-1.5 hover:bg-[#131722] rounded-r cursor-pointer"
              >
                <span className={`w-0.5 h-2.5 rounded-full ${soundEnabled ? "bg-emerald-400 animate-pulse" : "bg-slate-600"}`} />
                <span className={`w-0.5 h-1.5 rounded-full ${soundEnabled ? "bg-emerald-400 animate-pulse delay-75" : "bg-slate-600"}`} />
                <span className={`w-0.5 h-3.5 rounded-full ${soundEnabled ? "bg-emerald-400 animate-pulse delay-150" : "bg-slate-600"}`} />
              </button>
            </div>

            {/* Interactive Volume Popover Dropdown */}
            {showAudioMenu && (
              <div 
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-2 w-52 p-3 bg-[#0d111a]/95 backdrop-blur-md border border-[#1e2436] rounded-lg shadow-2xl z-50 font-mono text-xs space-y-2.5"
              >
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-400">Master Volume</span>
                  <span className="text-[10px] text-slate-300">{Math.round(volume * 100)}%</span>
                </div>

                {/* Volume Slider Bar */}
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-[#1e2436] rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />

                <div className="pt-2 border-t border-[#1e2436]/60 flex items-center gap-2 text-[10px]">
                <span className="text-emerald-400">♪</span>
                <span className="text-slate-400 font-medium">Track:</span>
                <span className="text-slate-200 truncate font-semibold">Lo-Fi Chill Beat</span>
              </div>
              </div>
            )}
          </div>

          <a
            href={PORTFOLIO_DATA.socials.github}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-slate-400 hover:text-emerald-400 transition"
          >
            <GithubIcon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">GitHub</span>
          </a>
          <a
            href={PORTFOLIO_DATA.socials.linkedin}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-slate-400 hover:text-emerald-400 transition"
          >
            <LinkedinIcon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">LinkedIn</span>
          </a>
          <a
            href={PORTFOLIO_DATA.socials.pph}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#131722] border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-black transition"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-bold">PPH Freelance</span>
          </a>
        </div>
      </header>

      {/* 3. The 3D Room & Desk */}
      <div className="w-full h-full">
        <DeskScene currentView={currentView} onSelectView={handleSelectView} />
      </div>

      {/* 3.5 Cinematic Intro Blur Backdrop (fades out after 1.8s) */}
      {booted && (
        <div
          className={`fixed inset-0 z-10 pointer-events-none transition-all duration-1000 ease-out ${
            introStage === "center"
              ? "bg-black/35 backdrop-blur-md opacity-100"
              : "bg-black/0 backdrop-blur-none opacity-0"
          }`}
        />
      )}

      {/* 3.6 Flying Name & Tagline: Starts Centered -> Glides to Bottom-Left Corner */}
      {booted && (
        <div
          className={`fixed z-20 pointer-events-none transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] font-mono ${
            introStage === "center"
              ? "left-1/2 bottom-1/2 -translate-x-1/2 translate-y-1/2 text-center scale-100"
              : "left-6 bottom-6 translate-x-0 translate-y-0 text-left scale-100"
          }`}
          style={{
            opacity: currentView !== "overview" ? 0 : 1,
          }}
        >
          <h1
            className={`font-black tracking-[0.14em] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] transition-all duration-1000 ${
              introStage === "center"
                ? "text-4xl sm:text-6xl"
                : "text-base sm:text-lg tracking-[0.1em]"
            }`}
          >
            {PORTFOLIO_DATA.name.toUpperCase()}
          </h1>

          {/* Center Tagline (visible while centered) */}
          <p
            className={`mt-2 text-xs sm:text-sm text-emerald-400 tracking-wide transition-all duration-700 ${
              introStage === "center"
                ? "opacity-100 max-h-10"
                : "opacity-0 max-h-0 overflow-hidden mt-0"
            }`}
          >
            I architect backends &amp; intelligent systems.
          </p>

          {/* Bottom-Left Role Subtitle (fades in once settled in the corner) */}
          <div
            className={`flex items-center gap-2 text-[10px] tracking-[0.14em] uppercase transition-all duration-700 ${
              introStage === "corner"
                ? "opacity-100 max-h-10 mt-0.5"
                : "opacity-0 max-h-0 overflow-hidden mt-0"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">
              AI &amp; Backend Engineer <span className="text-slate-500">·</span> Faisalabad
            </span>
          </div>
        </div>
      )}

      {/* 4. Interactive Screen Overlay */}
      <ScreenOverlay currentView={currentView} onClose={() => handleSelectView("overview")} />

      {/* 4.5 Temporary "Drag to Look Around" Onboarding Hint */}
      {booted && currentView === "overview" && (
        <div
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-all duration-500 ${
            showDragHint ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <div className="flex flex-col items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0d111a]/85 backdrop-blur-md border border-emerald-500/30 shadow-2xl font-mono">
            <div className="flex items-center gap-3 text-emerald-400">
              <span className="text-xs opacity-70 animate-pulse">‹</span>
              <Mouse size={18} className="animate-bounce" style={{ animationDuration: "2s" }} />
              <span className="text-xs opacity-70 animate-pulse">›</span>
            </div>
            <span className="text-[10px] tracking-[0.2em] text-slate-300 font-semibold uppercase">
              Drag to Look Around
            </span>
          </div>
        </div>
      )}

      {/* 5. Bottom HUD Controls */}
      <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 rounded-full bg-[#0d111a]/90 backdrop-blur-md border border-[#1e2436] font-mono text-xs shadow-2xl max-w-[95vw] overflow-x-auto">
        {currentView !== "overview" && (
          <button
            onClick={() => handleSelectView("overview")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-black font-bold transition hover:bg-emerald-400 cursor-pointer shrink-0"
          >
            <RotateCcw size={13} />
            <span>Overview</span>
          </button>
        )}
        <button
          onClick={() => handleSelectView("projects")}
          className={`px-3 py-1.5 rounded-full transition cursor-pointer shrink-0 ${
            currentView === "projects" ? "bg-[#1e293b] text-emerald-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          01 Projects
        </button>
        <button
          onClick={() => handleSelectView("experience")}
          className={`px-3 py-1.5 rounded-full transition cursor-pointer shrink-0 ${
            currentView === "experience" ? "bg-[#1e293b] text-sky-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          02 Experience
        </button>
        <button
          onClick={() => handleSelectView("homelab")}
          className={`px-3 py-1.5 rounded-full transition cursor-pointer shrink-0 ${
            currentView === "homelab" ? "bg-[#1e293b] text-amber-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          03 Homelab
        </button>
        <button
          onClick={() => handleSelectView("about")}
          className={`px-3 py-1.5 rounded-full transition cursor-pointer shrink-0 ${
            currentView === "about" ? "bg-[#1e293b] text-emerald-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          04 About
        </button>
        <button
          onClick={() => handleSelectView("contact")}
          className={`px-3 py-1.5 rounded-full transition cursor-pointer shrink-0 ${
            currentView === "contact" ? "bg-[#1e293b] text-emerald-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          05 Contact
        </button>
      </footer>
    </main>
  );
}