"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Holds its content like a painted board in the hand: it tips toward the
 * pointer, catches a sheen of light, and its layers separate in depth.
 * Children marked `.tilt-lift` float forward off the surface.
 * Only reacts to a real hovering pointer, and never under reduced motion.
 */
export function Tilt({ children, className, max = 12, book = false }: { children: ReactNode; className?: string; max?: number; book?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty("--rx", `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
    el.dataset.tilting = "";
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
    delete el.dataset.tilting;
  };

  return (
    <div className={cn("tilt-stage", className)} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div ref={ref} className={cn("tilt", book && "tilt-book")}>
        {children}
        <span className="tilt-glare" aria-hidden />
      </div>
    </div>
  );
}
