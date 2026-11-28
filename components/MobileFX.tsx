"use client";
import { useEffect } from "react";

// Phone-only motion layer. Everything here is transform/opacity (GPU-friendly) and event-driven:
//  - gyroscope + touch tilt on the photo and hero parallax
//  - 3D scroll reveals (cards flip up into place, titles swing in)
//  - scroll-linked depth on the hero photo
//  - tap pulse + light haptics
// Skipped for reduced-motion / data-saver, and with ?nofx in the URL.
const REVEAL = ".service, .skills .card, .stat, .step, .term, .sphere-wrap, h2.title, .eyebrow, .mail-pill, .form, .about-side .card";

export default function MobileFX() {
  useEffect(() => {
    const root = document.documentElement;
    const touchy = matchMedia("(hover: none)").matches || innerWidth <= 820;
    const conn = (navigator as any).connection;
    if (!touchy || matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData || location.search.indexOf("nofx") > -1) return;
    root.classList.add("mfx");

    /* ---------- 3D scroll reveals ---------- */
    const els = Array.from(document.querySelectorAll<HTMLElement>(REVEAL));
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { (en.target as HTMLElement).classList.add("in"); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach((el, i) => {
      el.style.setProperty("--d", `${(i % 3) * 90}ms`);
      el.style.setProperty("--ry0", `${i % 2 ? 16 : -16}deg`);
      el.classList.add("m3d");
      io.observe(el);
    });

    /* ---------- tilt: gyroscope + touch on the photo ---------- */
    const hero = document.querySelector<HTMLElement>(".hero");
    const wrap = document.querySelector<HTMLElement>(".photo-wrap");
    let tx = 0, ty = 0, cx = 0, cy = 0, touching = false, heroVisible = true, raf = 0;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const onOrient = (e: DeviceOrientationEvent) => {
      if (touching || e.gamma == null) return;
      tx = clamp(e.gamma / 30); ty = clamp(((e.beta ?? 50) - 50) / 30); kick();
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const paint = () => {
      raf = 0;
      if (!heroVisible || document.hidden) return;
      cx += (tx - cx) * 0.1; cy += (ty - cy) * 0.1;
      if (Math.abs(tx - cx) > 0.003 || Math.abs(ty - cy) > 0.003) raf = requestAnimationFrame(paint);
      if (wrap) {
        wrap.style.setProperty("--rx", `${(-cy * 11).toFixed(2)}deg`);
        wrap.style.setProperty("--ry", `${(cx * 13).toFixed(2)}deg`);
        wrap.style.setProperty("--gx", `${((cx + 1) / 2) * 100}%`);
      }
    };
    const touchTilt = (e: PointerEvent) => {
      if (!wrap || e.pointerType === "mouse") return;
      const r = wrap.getBoundingClientRect();
      tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2); ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2); kick();
    };
    const touchStart = (e: PointerEvent) => { if (e.pointerType !== "mouse") { touching = true; touchTilt(e); } };
    const touchEnd = () => { touching = false; tx = 0; ty = 0; kick(); };
    if (wrap) {
      wrap.addEventListener("pointerdown", touchStart); wrap.addEventListener("pointermove", touchTilt, { passive: true });
      wrap.addEventListener("pointerup", touchEnd); wrap.addEventListener("pointercancel", touchEnd);
    }
    const hio = hero ? new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)) : null;
    if (hero && hio) hio.observe(hero);

    // gyroscope: Android just works; iOS needs a permission prompt from a tap
    const D: any = (window as any).DeviceOrientationEvent;
    let asked = false;
    const enableGyro = () => addEventListener("deviceorientation", onOrient, true);
    const askOnce = () => {
      if (asked) return; asked = true;
      if (D && typeof D.requestPermission === "function") D.requestPermission().then((s: string) => s === "granted" && enableGyro()).catch(() => {});
    };
    if (D) { if (typeof D.requestPermission === "function") addEventListener("touchend", askOnce, { once: true }); else enableGyro(); }

    /* ---------- hero depth on scroll ---------- */
    let sr = 0;
    const onScroll = () => {
      if (sr) return;
      sr = requestAnimationFrame(() => {
        sr = 0;
        if (!wrap || scrollY > innerHeight * 1.2) return;
        const t = Math.min(1, scrollY / innerHeight);
        wrap.style.translate = `0 ${(-t * 28).toFixed(1)}px`; wrap.style.scale = String((1 - t * 0.07).toFixed(3));
      });
    };
    addEventListener("scroll", onScroll, { passive: true });

    /* ---------- tap pulse + haptics ---------- */
    const layer = document.createElement("div");
    layer.className = "tap-layer"; layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    const tap = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      const t = (e.target as HTMLElement | null)?.closest?.("a, button, .card, .photo-wrap");
      if (!t) return;
      const s = document.createElement("span");
      s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`;
      layer.appendChild(s);
      setTimeout(() => s.remove(), 650);
      if (t.matches(".btn, .soc-btn, .mbar a, .msheet-foot a")) navigator.vibrate?.(8);
    };
    addEventListener("pointerdown", tap, { passive: true });

    return () => {
      root.classList.remove("mfx");
      io.disconnect(); hio?.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(sr);
      removeEventListener("deviceorientation", onOrient, true); removeEventListener("scroll", onScroll);
      removeEventListener("pointerdown", tap); layer.remove();
      if (wrap) { wrap.removeEventListener("pointerdown", touchStart); wrap.removeEventListener("pointermove", touchTilt); wrap.removeEventListener("pointerup", touchEnd); wrap.removeEventListener("pointercancel", touchEnd); }
      els.forEach((el) => el.classList.remove("m3d", "in"));
    };
  }, []);
  return null;
}
