"use client";
import { useEffect } from "react";

// Same look, less work: animated blocks (hero rings, marquee, cube, sphere) are frozen while
// they are off-screen or the tab is hidden, and resume instantly when they come back.
const SEL = ".hero, .marquee, .deco3d, .sphere-wrap, .footer";

export default function PauseOffscreen() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(SEL));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("is-off", !e.isIntersecting)), { rootMargin: "80px" });
    els.forEach((el) => io.observe(el));
    const vis = () => document.documentElement.classList.toggle("tab-hidden", document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); els.forEach((el) => el.classList.remove("is-off")); };
  }, []);
  return null;
}
