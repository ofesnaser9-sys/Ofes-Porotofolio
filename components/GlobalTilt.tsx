"use client";
import { useEffect } from "react";

// One delegated listener gives every card a soft 3D tilt on mouse hover (no per-card handlers).
// Off on touch devices, in light mode and with reduced motion.
export default function GlobalTilt() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains("lite") || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;
    let el: HTMLElement | null = null, raf = 0, ex = 0, ey = 0;
    const reset = (t: HTMLElement | null) => { if (t) { t.classList.remove("is-tilting"); t.style.transform = ""; } };
    const apply = () => {
      raf = 0;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (ex - r.left) / r.width - 0.5, y = (ey - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(6px)`;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const t = (e.target as HTMLElement | null)?.closest?.(".card:not(.project)") as HTMLElement | null;
      if (t !== el) { reset(el); el = t; if (el) el.classList.add("is-tilting"); }
      if (!el) return;
      ex = e.clientX; ey = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const leave = () => { reset(el); el = null; };
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf); reset(el); };
  }, []);
  return null;
}
