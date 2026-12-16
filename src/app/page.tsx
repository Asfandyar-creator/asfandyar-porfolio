"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import BootScreen from "../components/BootScreen";
import ScreenOverlay from "../components/ScreenOverlay";
import { ViewTarget } from "../components/DeskScene";
import { PORTFOLIO_DATA } from "../data/portfolioData";
import { Terminal, RotateCcw } from "lucide-react";

// Dynamically load 3D Canvas without SSR (smooth client-side WebGL)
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
  const [currentView, setCurrentView] = useState<ViewTarget>("overview");

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#07080b] text-slate-200">
      {/* 1. Terminal Boot Screen */}
      {!booted && <BootScreen onEnter={() => setBooted(true)} />}

      {/* 2. Top HUD Navigation */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-6 py-4 bg-[#07080b]/80 backdrop-blur-md border-b border-[#1e2436] font-mono text-xs">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-emerald-400" />
          <span className="font-bold text-white tracking-wider">{PORTFOLIO_DATA.name.toUpperCase()}&apos;S DESK</span>
          <span className="text-slate-500 hidden sm:inline">| {PORTFOLIO_DATA.location}</span>
        </div>

        {/* Quick Social & PPH Links */}
        <div className="flex items-center gap-4">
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
        <DeskScene currentView={currentView} onSelectView={setCurrentView} />
      </div>

      {/* 4. Interactive Screen Overlay (Opens when clicking props) */}
      <ScreenOverlay currentView={currentView} onClose={() => setCurrentView("overview")} />

      {/* 5. Bottom HUD Controls (Awwwards Style) */}
      <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 p-1.5 rounded-full bg-[#0d111a]/90 backdrop-blur-md border border-[#1e2436] font-mono text-xs shadow-2xl">
        {currentView !== "overview" && (
          <button
            onClick={() => setCurrentView("overview")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-black font-bold transition hover:bg-emerald-400"
          >
            <RotateCcw size={13} />
            <span>Overview</span>
          </button>
        )}
        <button
          onClick={() => setCurrentView("projects")}
          className={`px-3 py-1.5 rounded-full transition ${
            currentView === "projects" ? "bg-[#1e293b] text-emerald-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          01 Projects
        </button>
        <button
          onClick={() => setCurrentView("experience")}
          className={`px-3 py-1.5 rounded-full transition ${
            currentView === "experience" ? "bg-[#1e293b] text-sky-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          02 Experience
        </button>
        <button
          onClick={() => setCurrentView("about")}
          className={`px-3 py-1.5 rounded-full transition ${
            currentView === "about" ? "bg-[#1e293b] text-emerald-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          03 About
        </button>
        <button
          onClick={() => setCurrentView("contact")}
          className={`px-3 py-1.5 rounded-full transition ${
            currentView === "contact" ? "bg-[#1e293b] text-emerald-400 font-bold" : "text-slate-400 hover:text-white"
          }`}
        >
          04 Contact
        </button>
      </footer>
    </main>
  );
}