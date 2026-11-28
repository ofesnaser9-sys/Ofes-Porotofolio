"use client";
import { useEffect, useRef } from "react";

// 3D particle field: points float in a real 3D volume, rotate slowly, react to the pointer
// (and scroll), and link up with nearby neighbours. Hand-projected on a 2D canvas, no dependencies.
type P = { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number };

export default function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lite = root.classList.contains("lite");
    const dpr = Math.min(devicePixelRatio || 1, 1.25);
    const COUNT = lite ? 40 : 70;
    const LINK = lite ? 0.55 : 0.5;

    const pts: P[] = Array.from({ length: COUNT }, () => ({
      x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1,
      vx: (Math.random() - 0.5) * 0.0016, vy: (Math.random() - 0.5) * 0.0016, vz: (Math.random() - 0.5) * 0.0016,
      r: Math.random() * 1.5 + 0.7,
    }));
    const px = new Float32Array(COUNT), py = new Float32Array(COUNT), pz = new Float32Array(COUNT), pp = new Float32Array(COUNT);

    let w = 0, h = 0, raf = 0, visible = true, tick = 0, col = "#c98a52";
    let ay = 0, offY = 0, offX = 0, tx = 0, ty = 0;

    const readColor = () => { col = getComputedStyle(root).getPropertyValue("--accent").trim() || col; if (reduce) draw(); };
    const resize = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const yaw = ay + offY + scrollY * 0.0007, pitch = offX;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
      const cam = 3.1, R = Math.max(w, h) * 0.5, mx = w / 2, my = h / 2;
      for (let i = 0; i < COUNT; i++) {
        const p = pts[i];
        const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
        const y1 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
        const k = cam / (cam - z2);
        px[i] = mx + x1 * k * R * 0.62; py[i] = my + y1 * k * R * 0.62; pz[i] = z2; pp[i] = k;
      }
      ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 0.8;
      // links between neighbours, batched into 3 depth buckets (one stroke each instead of one per line)
      for (let bk = 0; bk < 3; bk++) {
        ctx.beginPath();
        for (let i = 0; i < COUNT; i++)
          for (let j = i + 1; j < COUNT; j++) {
            const a = pts[i], b = pts[j];
            const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
            if (dx * dx + dy * dy + dz * dz >= LINK * LINK) continue;
            const depth = ((pz[i] + pz[j]) * 0.5 + 1) / 2;
            if (Math.min(2, Math.floor(depth * 3)) !== bk) continue;
            ctx.moveTo(px[i], py[i]); ctx.lineTo(px[j], py[j]);
          }
        ctx.globalAlpha = 0.07 + bk * 0.07;
        ctx.stroke();
      }
      // dots: bigger and brighter when closer to the camera
      for (let i = 0; i < COUNT; i++) {
        const depth = (pz[i] + 1) / 2;
        ctx.globalAlpha = 0.18 + 0.7 * depth;
        ctx.beginPath(); ctx.arc(px[i], py[i], pts[i].r * pp[i] * (0.7 + depth * 0.8), 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if ((lite || root.classList.contains("lite")) && (tick++ & 1)) return;
      ay += 0.0018;
      offY += (tx * 0.5 - offY) * 0.04;
      offX += (ty * 0.35 - offX) * 0.04;
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy; p.z += p.vz;
        if (p.x > 1 || p.x < -1) p.vx *= -1;
        if (p.y > 1 || p.y < -1) p.vy *= -1;
        if (p.z > 1 || p.z < -1) p.vz *= -1;
      }
      draw();
    };
    const move = (e: PointerEvent) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; };

    readColor(); resize();
    const ro = new ResizeObserver(resize); ro.observe(c);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(c);
    addEventListener("accentchange", readColor); addEventListener("themechange", readColor);
    if (!reduce) { addEventListener("pointermove", move, { passive: true }); raf = requestAnimationFrame(frame); }
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener("accentchange", readColor); removeEventListener("themechange", readColor); removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} className="particles" aria-hidden="true" />;
}
