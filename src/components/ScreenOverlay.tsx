"use client";

import React from "react";
import { ViewTarget } from "./DeskScene";
import { PORTFOLIO_DATA } from "../data/portfolioData";
import { X, ExternalLink, Code2, Cpu, User, Mail } from "lucide-react";

interface OverlayProps {
  currentView: ViewTarget;
  onClose: () => void;
}

export default function ScreenOverlay({ currentView, onClose }: OverlayProps) {
  if (currentView === "overview") return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-8 bg-black/60 backdrop-blur-sm animate-fade-in pointer-events-auto">
      <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-[#0b0e17] border border-[#1e2436] rounded-xl shadow-2xl overflow-hidden font-mono text-slate-300">
        {/* Terminal Window Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#07080b] border-b border-[#1e2436]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 cursor-pointer" onClick={onClose} />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            <span className="text-xs text-slate-400 ml-2">
              asfandyar@desk: ~/{currentView.toUpperCase()}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-[#1e2436] transition"
          >
            <X size={16} />
          </button>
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
                <h3 className="text-lg font-bold text-white mt-1">Backend &amp; AI Systems Engineer</h3>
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

          {/* VIEW: CONTACT */}
          {currentView === "contact" && (
            <div className="space-y-5 text-center py-4">
              <Mail className="mx-auto text-emerald-400" size={36} />
              <h2 className="text-xl font-bold text-white">Let&apos;s Build Together</h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Open for interesting backend / AI engineering side-hustles, contract work on PeoplePerHour, or full-time opportunities.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                <a
                  href={PORTFOLIO_DATA.socials.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-5 py-2.5 rounded bg-[#131722] border border-[#1e2436] hover:border-emerald-400 text-xs text-white transition"
                >
                  Connect on LinkedIn
                </a>
                <a
                  href={PORTFOLIO_DATA.socials.pph}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto px-5 py-2.5 rounded bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition"
                >
                  Hire on PeoplePerHour
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}