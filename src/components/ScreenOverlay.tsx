"use client";

import React, { useEffect, useState } from "react";
import { ViewTarget } from "./DeskScene";
import { PORTFOLIO_DATA } from "../data/portfolioData";
import {
  X,
  ExternalLink,
  Code2,
  Cpu,
  User,
  Mail,
  Disc3,
  Server,
  Copy,
  Check,
  Smartphone,
} from "lucide-react";

interface OverlayProps {
  currentView: ViewTarget;
  onClose: () => void;
}

const CLUSTER_SERVICES = [
  {
    name: "fastapi-core",
    uptime: "99.9%",
    status: "up 42d",
    desc: "Asynchronous REST & microservice gateway powering low-latency backend APIs.",
  },
  {
    name: "gpt4o-sql-agent",
    uptime: "100%",
    status: "up 18d",
    desc: "LangChain natural-language-to-SQL engine with multi-turn memory & auto-charts.",
  },
  {
    name: "yolov8-vision",
    uptime: "100%",
    status: "up 31d",
    desc: "Real-time industrial PPE compliance detection pipeline running on edge CUDA.",
  },
  {
    name: "deepsort-tracker",
    uptime: "100%",
    status: "up 31d",
    desc: "Multi-object tracking worker minimizing false positives across polygonal ROIs.",
  },
  {
    name: "postgres-db",
    uptime: "100%",
    status: "up 64d",
    desc: "Primary relational store handling optimized schemas and enterprise queries.",
  },
  {
    name: "redis-queue",
    uptime: "100%",
    status: "up 64d",
    desc: "High-throughput task queue and caching broker for background AI pipelines.",
  },
  {
    name: "docker-engine",
    uptime: "100%",
    status: "up 64d",
    desc: "Containerized production runtime orchestrating isolated backend services.",
  },
  {
    name: "pph-automation",
    uptime: "100%",
    status: "up 12d",
    desc: "Custom client web scrapers, data pipelines, and automated API wrappers.",
  },
];

export default function ScreenOverlay({ currentView, onClose }: OverlayProps) {
  const [hoveredService, setHoveredService] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Close overlay when pressing Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && currentView !== "overview") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentView, onClose]);

  if (currentView === "overview") return null;

  const handleCopyEmail = () => {
    const email = PORTFOLIO_DATA.socials.email.replace("mailto:", "");
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-8 bg-black/30 backdrop-blur-[2px] animate-fade-in pointer-events-auto">
      <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-[#0b0e17] border border-[#1e2436] rounded-xl shadow-2xl overflow-hidden font-mono text-slate-300">
        {/* Terminal Window Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#07080b] border-b border-[#1e2436]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 cursor-pointer" onClick={onClose} />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            <span className="text-xs text-slate-400 ml-2">
              asfandyar@desk: ~/{currentView === "homelab" ? "SYSTEMS_TELEMETRY" : currentView.toUpperCase()}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-slate-500 hidden sm:inline">[ESC] to close</span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded hover:bg-[#1e2436] transition cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* VIEW: PROJECTS */}
          {currentView === "projects" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Code2 className="text-emerald-400" size={20} />
                  Systems &amp; Engineering Case Studies
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Production architectures, Generative AI agents, and computer vision pipelines.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {PORTFOLIO_DATA.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-4 bg-[#07080b] border border-[#1e2436] hover:border-emerald-500/50 rounded-lg transition"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          {proj.badge}
                        </span>
                        <h3 className="text-base font-bold text-white mt-1.5">{proj.title}</h3>
                      </div>
                      {proj.github && (
                        <a
                          href={proj.github}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                        >
                          Code <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mb-3">{proj.summary}</p>
                    <ul className="text-xs text-slate-400 list-disc list-inside space-y-1 mb-3">
                      {proj.features.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#1e2436]">
                      {proj.stack.map((tech, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-[#131722] text-slate-300">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: EXPERIENCE */}
          {currentView === "experience" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Cpu className="text-sky-400" size={20} />
                Work &amp; Production Telemetry
              </h2>
              <div className="p-4 bg-[#07080b] border border-[#1e2436] rounded-lg">
                <span className="text-xs text-emerald-400 font-bold">1+ YEAR FULL-TIME EXPERIENCE</span>
                <h3 className="text-lg font-bold text-white mt-1">
                  Backend &amp; AI Systems Engineer — Omega RCM Solutions
                </h3>
                <p className="text-xs text-slate-300 mt-2">
                  Building fault-tolerant backend microservices, optimizing SQL and document queries, and integrating edge AI pipelines.
                </p>
              </div>

              <div className="p-4 bg-[#07080b] border border-[#1e2436] rounded-lg">
                <span className="text-xs text-sky-400 font-bold">FREELANCING &amp; CLIENT SERVICES</span>
                <h3 className="text-lg font-bold text-white mt-1">PeoplePerHour &amp; Global Contracts</h3>
                <p className="text-xs text-slate-300 mt-2">
                  Delivered custom web scrapers, data processing engines, and API integrations with 100% on-time milestone delivery.
                </p>
              </div>
            </div>
          )}

          {/* VIEW: HOMELAB -> AI & BACKEND CLUSTER TELEMETRY */}
          {currentView === "homelab" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#1e2436] pb-3">
                <div className="flex items-center gap-2">
                  <Server className="text-amber-400" size={18} />
                  <span className="text-sm font-bold text-white">asfandyar@backend-cluster: ~</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-300 font-bold">8/8 active</span>
                  <span className="flex items-center gap-1.5 text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    live production
                  </span>
                </div>
              </div>

              {/* Service Rows */}
              <div className="space-y-2 relative">
                {CLUSTER_SERVICES.map((svc) => (
                  <div
                    key={svc.name}
                    onMouseEnter={() => setHoveredService(svc.name)}
                    onMouseLeave={() => setHoveredService(null)}
                    className="group relative flex items-center justify-between p-2 rounded bg-[#07080b] border border-[#1e2436]/60 hover:border-emerald-500/50 transition text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                        {svc.uptime}
                      </span>
                      <span className="text-white font-bold">{svc.name}</span>
                    </div>

                    <span className="text-slate-500 hidden sm:inline">{svc.status}</span>

                    {/* Green Status Bars */}
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 18 }).map((_, idx) => (
                        <span
                          key={idx}
                          className="w-1 h-3 rounded-sm bg-emerald-500/80 group-hover:bg-emerald-400 transition"
                        />
                      ))}
                    </div>

                    {/* Hover Tooltip */}
                    {hoveredService === svc.name && (
                      <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 p-2.5 rounded-lg bg-[#0d111a] border border-emerald-500/40 shadow-2xl z-20 pointer-events-none">
                        <div className="text-emerald-400 font-bold text-[11px] mb-0.5">{svc.name}</div>
                        <div className="text-slate-300 text-[11px] leading-snug">{svc.desc}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Bottom Hardware Telemetry Strip */}
              <div className="pt-3 border-t border-[#1e2436] flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span>gpu</span>
                  <div className="w-12 h-1.5 bg-[#131722] rounded-full overflow-hidden">
                    <div className="w-1/4 h-full bg-emerald-400" />
                  </div>
                  <span className="text-white font-bold">18%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>vram</span>
                  <div className="w-12 h-1.5 bg-[#131722] rounded-full overflow-hidden">
                    <div className="w-1/2 h-full bg-sky-400" />
                  </div>
                  <span className="text-white font-bold">6.2G/12G</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>latency</span>
                  <span className="text-emerald-400 font-bold">14ms</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>region</span>
                  <span className="text-white font-bold">PK-FSD</span>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: ABOUT */}
          {currentView === "about" && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <User className="text-emerald-400" size={20} />
                About Asfandyar
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                I am an AI and backend engineer based in <span className="text-white font-semibold">Faisalabad, Pakistan</span>. 
                My focus centers on the intersection of scalable asynchronous backends (FastAPI, PostgreSQL, Redis) and intelligent reasoning systems (LangChain, GPT-4o, YOLOv8).
              </p>
              <div className="pt-2">
                <h4 className="text-xs font-bold text-emerald-400 mb-2">TECHNICAL STACK</h4>
                <div className="flex flex-wrap gap-2">
                  {PORTFOLIO_DATA.skills.map((s, i) => (
                    <span key={i} className="px-2.5 py-1 text-xs rounded bg-[#131722] border border-[#1e2436] text-slate-200">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW: CONTACT (SMARTPHONE CARD) */}
          {currentView === "contact" && (
            <div className="space-y-5 py-2">
              <div className="flex items-center justify-between border-b border-[#1e2436] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Smartphone size={20} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 tracking-wider">DIRECT LINE</span>
                    <h2 className="text-lg font-bold text-white">Let&apos;s Build Together</h2>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] text-emerald-400 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Available Now
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Open for backend &amp; AI engineering contracts, freelance automation on PeoplePerHour, or full-time engineering roles.
              </p>

              {/* Copy Email Box */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-[#07080b] border border-[#1e2436]">
                <div className="flex items-center gap-2.5 text-xs">
                  <Mail size={15} className="text-emerald-400" />
                  <span className="text-white font-medium">
                    {PORTFOLIO_DATA.socials.email.replace("mailto:", "")}
                  </span>
                </div>
                <button
                  onClick={handleCopyEmail}
                  className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#131722] hover:bg-[#1e293b] border border-[#1e2436] text-[11px] text-emerald-400 transition cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check size={12} />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <a
                  href={PORTFOLIO_DATA.socials.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#131722] border border-[#1e2436] hover:border-sky-400 text-xs text-white transition"
                >
                  LinkedIn <ExternalLink size={12} />
                </a>
                <a
                  href={PORTFOLIO_DATA.socials.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#131722] border border-[#1e2436] hover:border-emerald-400 text-xs text-white transition"
                >
                  GitHub <ExternalLink size={12} />
                </a>
                <a
                  href={PORTFOLIO_DATA.socials.pph}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition"
                >
                  Hire on PPH <ExternalLink size={12} />
                </a>
              </div>
            </div>
          )}

          {/* VIEW: MUSIC (NOW PLAYING) */}
          {currentView === "music" && (
            <div className="space-y-6 py-2">
              <div className="flex items-center justify-between border-b border-[#1e2436] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Disc3 size={24} className="animate-spin" style={{ animationDuration: "6s" }} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 tracking-wider">NOW PLAYING</span>
                    <h3 className="text-base font-bold text-white">Late Night Coding • Lo-Fi Beats</h3>
                    <p className="text-xs text-slate-400">Chill Synth &amp; Ambient Workstation Mix</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#131722] border border-[#1e2436] text-[11px] text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>320 kbps</span>
                </div>
              </div>

              <div className="flex items-end justify-center gap-1.5 h-16 bg-[#07080b] p-3 rounded-lg border border-[#1e2436]">
                {[40, 75, 55, 90, 65, 80, 45, 95, 70, 85, 50, 60, 90, 70, 80, 40].map((h, i) => (
                  <div
                    key={i}
                    className="w-2 bg-gradient-to-t from-emerald-500 to-sky-400 rounded-t-sm animate-pulse"
                    style={{
                      height: `${h}%`,
                      animationDuration: `${0.6 + (i % 5) * 0.2}s`,
                    }}
                  />
                ))}
              </div>

              <div className="p-4 bg-[#07080b] border border-[#1e2436] rounded-lg space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Source:</span>
                  <span className="text-white font-medium">Lo-Fi Chill Beat</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Focus State:</span>
                  <span className="text-emerald-400 font-medium">Deep Work / Flow Mode</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Atmosphere:</span>
                  <span className="text-sky-400 font-medium">Faisalabad Nightline Synthetics</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}