"use client";

import React, { useEffect, useState, useRef } from "react";

export default function CustomCursor() {
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const mouse = useRef({ x: -100, y: -100 });
  const framePos = useRef({ x: -100, y: -100 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };

      if (dotRef.current) {
        dotRef.current.style.opacity = "1";
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%) rotate(${isHovering ? "45deg" : "0deg"})`;
      }

      if (framePos.current.x === -100) {
        framePos.current = { x: e.clientX, y: e.clientY };
      }

      const target = e.target as HTMLElement | null;
      const clickable = target?.closest("button, a, input, [role='button']");
      setIsHovering(!!clickable);
    };

    const onPointerDown = () => setIsDragging(true);
    const onPointerUp = () => setIsDragging(false);

    window.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("pointerup", onPointerUp, { capture: true });

    let animId: number;
    const render = () => {
      // Snappy follow so brackets stay right with the dot
      framePos.current.x += (mouse.current.x - framePos.current.x) * 0.55;
      framePos.current.y += (mouse.current.y - framePos.current.y) * 0.55;

      // Clamp maximum drift to 6px so the dot ALWAYS stays inside the [ ] brackets!
      const dx = mouse.current.x - framePos.current.x;
      const dy = mouse.current.y - framePos.current.y;
      if (Math.abs(dx) > 6) framePos.current.x = mouse.current.x - Math.sign(dx) * 6;
      if (Math.abs(dy) > 6) framePos.current.y = mouse.current.y - Math.sign(dy) * 6;

      if (frameRef.current && mouse.current.x !== -100) {
        frameRef.current.style.opacity = "1";
        frameRef.current.style.transform = `translate3d(${framePos.current.x}px, ${framePos.current.y}px, 0) translate(-50%, -50%)`;
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("pointermove", onPointerMove, { capture: true });
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("pointerup", onPointerUp, { capture: true });
      cancelAnimationFrame(animId);
    };
  }, [isHovering]);

  const accentColor = isHovering ? "#38bdf8" : "#34d399";

  return (
    <>
      {/* 1. Center Precision Diamond Core */}
      <div
        ref={dotRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 99999,
          pointerEvents: "none",
          opacity: 0,
          width: isDragging ? "6px" : "7px",
          height: isDragging ? "6px" : "7px",
          transform: "rotate(45deg)",
          backgroundColor: accentColor,
          boxShadow: `0 0 10px ${accentColor}`,
          transition: "width 0.15s, height 0.15s, background-color 0.15s",
        }}
      />

      {/* 2. AI Corner-Bracket Scanner / Drag Pill */}
      <div
        ref={frameRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 99998,
          pointerEvents: "none",
          opacity: 0,
          width: isDragging ? "56px" : isHovering ? "36px" : "26px",
          height: isDragging ? "26px" : isHovering ? "36px" : "26px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: isDragging ? "0 7px" : "0",
          borderRadius: isDragging ? "6px" : "2px",
          backgroundColor: isDragging
            ? "rgba(16, 185, 129, 0.12)"
            : isHovering
            ? "rgba(56, 189, 248, 0.08)"
            : "transparent",
          transition: "width 0.18s ease-out, height 0.18s ease-out, background-color 0.15s",
        }}
      >
        {/* 4 Corner Target Brackets (Computer Vision Bounding Box style) */}
        <span style={{ position: "absolute", top: 0, left: 0, width: "6px", height: "6px", borderTop: `1.5px solid ${accentColor}`, borderLeft: `1.5px solid ${accentColor}` }} />
        <span style={{ position: "absolute", top: 0, right: 0, width: "6px", height: "6px", borderTop: `1.5px solid ${accentColor}`, borderRight: `1.5px solid ${accentColor}` }} />
        <span style={{ position: "absolute", bottom: 0, left: 0, width: "6px", height: "6px", borderBottom: `1.5px solid ${accentColor}`, borderLeft: `1.5px solid ${accentColor}` }} />
        <span style={{ position: "absolute", bottom: 0, right: 0, width: "6px", height: "6px", borderBottom: `1.5px solid ${accentColor}`, borderRight: `1.5px solid ${accentColor}` }} />

        {/* Directional Arrows inside Scanner when Dragging */}
        <span
          style={{
            fontSize: "9px",
            color: "#34d399",
            fontWeight: "bold",
            lineHeight: 1,
            opacity: isDragging ? 1 : 0,
            transition: "opacity 0.15s",
          }}
        >
          ◄
        </span>
        <span
          style={{
            fontSize: "9px",
            color: "#34d399",
            fontWeight: "bold",
            lineHeight: 1,
            opacity: isDragging ? 1 : 0,
            transition: "opacity 0.15s",
          }}
        >
          ►
        </span>
      </div>
    </>
  );
}