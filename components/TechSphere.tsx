"use client";
import { useEffect, useRef } from "react";
import { skills } from "../lib/data";

// Draggable 3D sphere of the skills. Hand-projected on canvas (no dependencies).
// Drag / swipe sideways to spin it, it coasts with inertia, and auto-rotates when idle.
type Item = { label: string; x: number; y: number; z: number };

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function TechSphere() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const labels = Array.from(new Set(skills.flatMap((s) => s.items)));
    const n = labels.length;
    const items: Item[] = labels.map((label, i) => {
      const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = Math.PI * (3 - Math.sqrt(5)) * i;
      return { label, x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });

    const lite = root.classList.contains("lite");
    const dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
    let tick = 0;
    const base = new Map<string, number>();
    let w = 0, h = 0, raf = 0, visible = true;
    let rx = 0.25, ry = 0, vx = 0, vy = 0.004, dragging = false, lx = 0, ly = 0;
    let px = -999, py = -999;
    let text = "#fff", accent = "#c98a52", font = "ui-sans-serif, system-ui, sans-serif";

    const readTheme = () => {
      const cs = getComputedStyle(root);
      text = cs.getPropertyValue("--text").trim() || text;
      accent = cs.getPropertyValue("--accent").trim() || accent;
      font = getComputedStyle(document.body).fontFamily || font;
      ctx.font = `600 12px ${font}`; labels.forEach((l) => base.set(l, ctx.measureText(l).width));
      if (reduce) draw();
    };
    const resize = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w * 0.42, h * 0.44), cam = 3.2;
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      const pr = items.map((it) => {
        const x1 = it.x * cy + it.z * sy, z1 = -it.x * sy + it.z * cy;
        const y1 = it.y * cx - z1 * sx, z2 = it.y * sx + z1 * cx;
        const p = cam / (cam - z2);
        return { it, x: w / 2 + x1 * R * p, y: h / 2 + y1 * R * p, z: z2, p };
      }).sort((a, b) => a.z - b.z);

      // nearest label to the pointer, for the hover highlight
      let hot = -1, best = 34;
      pr.forEach((q, i) => { const d = Math.hypot(q.x - px, q.y - py); if (q.z > -0.2 && d < best) { best = d; hot = i; } });

      pr.forEach((q, i) => {
        const depth = (q.z + 1) / 2;                 // 0 (back) .. 1 (front)
        const size = Math.round((12 + 6 * depth) * (w < 420 ? 0.9 : 1));
        const on = i === hot;
        ctx.font = `600 ${on ? size + 2 : size}px ${font}`;
        const tw = (base.get(q.it.label) || 60) * ((on ? size + 2 : size) / 12), ph = size + 14, pw = tw + 22;
        ctx.globalAlpha = on ? 1 : 0.18 + 0.82 * depth;
        if (!lite || on) {
          pill(ctx, q.x - pw / 2, q.y - ph / 2, pw, ph);
          ctx.fillStyle = on ? accent : text;
          ctx.globalAlpha *= on ? 0.22 : 0.07;
          ctx.fill();
          ctx.globalAlpha = on ? 1 : 0.18 + 0.82 * depth;
        }
        ctx.fillStyle = on ? accent : text;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(q.it.label, q.x, q.y + 0.5);
      });
      ctx.globalAlpha = 1;
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (tick++ & 1) return; // ~30fps: plenty for a slow sphere
      if (!dragging) {
        vx *= 0.95; vy += (0.004 - vy) * 0.02;
        ry += vy; rx += vx;
        rx += (0.25 - rx) * 0.01;
      }
      rx = Math.max(-1.2, Math.min(1.2, rx));
      draw();
    };

    const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top;
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      vy = dx * 0.006; vx = dy * 0.004; ry += vy; rx += vx;
      if (reduce) draw();
    };
    const up = () => { dragging = false; };
    const leave = () => { px = py = -999; if (reduce) draw(); };

    readTheme(); resize();
    const ro = new ResizeObserver(resize); ro.observe(c);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(c);
    addEventListener("accentchange", readTheme); addEventListener("themechange", readTheme);
    const mo = new MutationObserver(readTheme); mo.observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("pointerleave", leave);
    if (!reduce) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect();
      removeEventListener("accentchange", readTheme); removeEventListener("themechange", readTheme);
      c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up); c.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={ref} className="sphere" role="img" aria-label="3D sphere of my skills. Drag to rotate." />;
}
