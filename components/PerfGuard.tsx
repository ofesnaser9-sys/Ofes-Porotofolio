"use client";
import { useEffect } from "react";

// Safety net: after the page settles, measure real frame rate for ~1.5s. If the device can't keep up,
// switch to light mode (and remember it), so a slow phone/PC never stays stuck on a heavy page.
export default function PerfGuard() {
  useEffect(() => {
    const root = document.documentElement;
    const phone = matchMedia("(max-width: 820px)").matches || matchMedia("(hover: none)").matches;
    if (!phone || root.classList.contains("lite")) return; // desktops keep every effect
    let raf = 0, frames = 0, start = 0, timer: any;
    const loop = (t: number) => {
      if (!start) start = t;
      frames++;
      if (t - start >= 1500) {
        const fps = (frames * 1000) / (t - start);
        if (fps < 42) { root.classList.add("lite"); try { localStorage.setItem("perf", "lite"); } catch (e) {} }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    timer = setTimeout(() => { raf = requestAnimationFrame(loop); }, 2500); // after the intro/loader
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, []);
  return null;
}
