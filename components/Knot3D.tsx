"use client";
import { useEffect, useRef } from "react";

// A real 3D wireframe torus-knot, projected by hand on a 2D canvas (no extra dependencies).
// Reacts to the pointer, scroll position and accent colour. Pauses off-screen / in hidden tabs.
const N = 110; // samples along the knot
const M = 7;   // points around the tube

function build() {
  const P = (t: number): [number, number, number] => {
    const r = 2 + Math.cos(3 * t);
    return [r * Math.cos(2 * t), r * Math.sin(2 * t), Math.sin(3 * t) * 1.25];
  };
  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const pts = new Float32Array(N * M * 3);
  const e = 0.002;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const p = P(t);
    const T = norm(sub(P(t + e), P(t - e)));
    const T1 = norm(sub(P(t + 2 * e), p));
    const T0 = norm(sub(p, P(t - 2 * e)));
    const dT = sub(T1, T0);
    const k = dot(dT, T);
    let Nn = norm([dT[0] - k * T[0], dT[1] - k * T[1], dT[2] - k * T[2]]);
    if (!isFinite(Nn[0])) Nn = norm(cross(T, [0, 0, 1]));
    const B = cross(T, Nn);
    const r = 0.34 + 0.07 * Math.sin(t * 6);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r;
      const o = (i * M + j) * 3;
      pts[o] = p[0] + c * Nn[0] + s * B[0];
      pts[o + 1] = p[1] + c * Nn[1] + s * B[1];
      pts[o + 2] = p[2] + c * Nn[2] + s * B[2];
    }
  }
  const segs: number[] = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * M + j;
      segs.push(a, i * M + ((j + 1) % M));       // ring
      segs.push(a, ((i + 1) % N) * M + j);       // along the tube
    }
  return { pts, segs: Int32Array.from(segs) };
}

export default function Knot3D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const root = document.documentElement;
    if (root.classList.contains("lite")) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { pts, segs } = build();
    const count = N * M, segCount = segs.length / 2;
    const sx = new Float32Array(count), sy = new Float32Array(count), sz = new Float32Array(count);
    const bucket = new Uint8Array(segCount);
    const dpr = Math.min(devicePixelRatio || 1, 1.75);

    let w = 0, h = 0, raf = 0, visible = true, col = "#f0294f";
    let ay = 0.6, ax = 0.35, offY = 0, tx = 0, ty = 0;
    const readColor = () => { col = getComputedStyle(root).getPropertyValue("--accent").trim() || col; if (reduce) draw(); };

    const resize = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const rotY = ay + offY + scrollY * 0.0011, rotX = ax;
      const cy = Math.cos(rotY), sy_ = Math.sin(rotY), cx = Math.cos(rotX), sx_ = Math.sin(rotX);
      const cam = 9.5, scale = (Math.min(w, h) * 0.5) / 3.9, mx = w / 2, my = h / 2;
      for (let k = 0; k < count; k++) {
        const o = k * 3, x = pts[o], y = pts[o + 1], z = pts[o + 2];
        const x1 = x * cy + z * sy_, z1 = -x * sy_ + z * cy;
        const y1 = y * cx - z1 * sx_, z2 = y * sx_ + z1 * cx;
        const p = cam / (cam - z2);
        sx[k] = mx + x1 * p * scale; sy[k] = my + y1 * p * scale; sz[k] = z2;
      }
      for (let s = 0; s < segCount; s++) {
        const d = (sz[segs[s * 2]] + sz[segs[s * 2 + 1]]) * 0.5; // about -3.5 .. 3.5
        bucket[s] = Math.max(0, Math.min(3, Math.floor(((d + 3.5) / 7) * 4)));
      }
      ctx.strokeStyle = col; ctx.lineCap = "round";
      for (let b = 0; b < 4; b++) {
        ctx.beginPath();
        for (let s = 0; s < segCount; s++) {
          if (bucket[s] !== b) continue;
          const a = segs[s * 2], d = segs[s * 2 + 1];
          ctx.moveTo(sx[a], sy[a]); ctx.lineTo(sx[d], sy[d]);
        }
        ctx.globalAlpha = 0.1 + b * 0.2;
        ctx.lineWidth = 0.55 + b * 0.35;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      ay += 0.0042;
      offY += (tx * 0.7 - offY) * 0.05;
      ax += (0.35 + ty * 0.5 - ax) * 0.05;
      draw();
    };
    const move = (e: PointerEvent) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; };

    readColor();
    resize();
    const ro = new ResizeObserver(resize); ro.observe(c);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(c);
    addEventListener("accentchange", readColor);
    if (!reduce) { addEventListener("pointermove", move, { passive: true }); raf = requestAnimationFrame(frame); }
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener("accentchange", readColor); removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} className="knot3d" aria-hidden="true" />;
}
