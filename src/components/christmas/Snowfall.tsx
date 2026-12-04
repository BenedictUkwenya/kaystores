"use client";

import { useEffect, useRef } from "react";
import { useSeason } from "@/components/christmas/SeasonProvider";

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  phase: number;
  rot: number;
  vr: number;
  tone: number;
  alpha: number;
  crystal: boolean;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
};

// Light theme: gold dust, silver and pearl reads on cream. Dark theme: proper white snow.
const LIGHT_TONES = ["184,154,106", "150,165,185", "255,255,255", "201,178,135"];
const DARK_TONES = ["255,255,255", "235,225,205", "210,220,235", "255,255,255"];
const SPARK_COLORS = ["#d4b47a", "#f3e2b8", "#b3263a", "#1f6b4a", "#ffffff"];

/**
 * Full-screen canvas: gentle falling snow (when on) plus sparkle bursts
 * from the gift box, baubles and advent doors. Never blocks clicks.
 */
export function Snowfall() {
  const { active, config, snowOn } = useSeason();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snowing = active && config.snow && snowOn;

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    const sparks: Spark[] = [];
    let raf = 0;
    let frame = 0;
    let dark = false;
    let wind = 0;
    let lastScroll = window.scrollY;
    let scrollKick = 0;
    const pointer = { x: -999, y: -999 };

    const makeFlake = (anywhere: boolean): Flake => {
      const r = Math.random() < 0.12 ? 2.6 + Math.random() * 2.2 : 0.8 + Math.random() * 1.9;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10 - Math.random() * 40,
        r,
        vy: 0.25 + r * 0.22 + Math.random() * 0.25,
        sway: 0.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.01,
        tone: Math.floor(Math.random() * 4),
        alpha: 0.45 + Math.random() * 0.45,
        crystal: r > 2.6,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = snowing ? Math.round(Math.min(120, Math.max(28, (w * h) / 15000))) : 0;
      if (flakes.length > target) flakes = flakes.slice(0, target);
      while (flakes.length < target) flakes.push(makeFlake(true));
    };

    const drawCrystal = (f: Flake, color: string) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        ctx.moveTo(0, 0);
        ctx.lineTo(cx * f.r * 2, cy * f.r * 2);
        // little branches
        const bx = cx * f.r * 1.2;
        const by = cy * f.r * 1.2;
        const b = f.r * 0.55;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.7) * b, by + Math.sin(a + 0.7) * b);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.7) * b, by + Math.sin(a - 0.7) * b);
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawStar = (x: number, y: number, size: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x, y, x + size, y);
      ctx.quadraticCurveTo(x, y, x, y + size);
      ctx.quadraticCurveTo(x, y, x - size, y);
      ctx.quadraticCurveTo(x, y, x, y - size);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      frame++;
      if (frame % 60 === 1) {
        dark = document.documentElement.getAttribute("data-theme") === "after-dark";
      }
      ctx.clearRect(0, 0, w, h);

      // Scrolling nudges the snow, like walking through it.
      const scrollY = window.scrollY;
      scrollKick = scrollKick * 0.85 + (scrollY - lastScroll) * 0.15;
      lastScroll = scrollY;
      wind = Math.sin(frame / 600) * 0.35;

      const tones = dark ? DARK_TONES : LIGHT_TONES;
      for (const f of flakes) {
        f.phase += 0.012;
        f.rot += f.vr;
        f.x += Math.sin(f.phase) * f.sway + wind;
        f.y += f.vy - scrollKick * 0.25 * (f.r / 3);

        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 6400) {
          const d = Math.sqrt(d2) || 1;
          f.x += (dx / d) * 1.6;
          f.y += (dy / d) * 0.8;
        }

        if (f.y > h + 12) Object.assign(f, makeFlake(false));
        if (f.y < -60) f.y = h + 10;
        if (f.x > w + 12) f.x = -12;
        if (f.x < -12) f.x = w + 12;

        const color = `rgba(${tones[f.tone]},${f.alpha})`;
        if (f.crystal) {
          drawCrystal(f, color);
        } else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
          if (!dark && f.tone === 2) {
            // pearl flakes get a whisper of gold so they show on cream
            ctx.strokeStyle = "rgba(184,154,106,0.35)";
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!;
        s.life++;
        s.vy += 0.06;
        s.vx *= 0.985;
        s.x += s.vx;
        s.y += s.vy;
        const t = 1 - s.life / s.max;
        if (t <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        drawStar(s.x, s.y, s.size * (0.6 + t * 0.6), s.color, Math.min(1, t * 1.4));
      }

      if (flakes.length || sparks.length) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const start = () => {
      if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
    };

    const onBurst = (event: Event) => {
      const { x, y, count = 36 } = (event as CustomEvent<{ x: number; y: number; count?: number }>)
        .detail;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 4.5;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 2.5,
          life: 0,
          max: 50 + Math.random() * 40,
          size: 2 + Math.random() * 3.5,
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]!,
        });
      }
      start();
    };

    const onPointer = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = -999;
      pointer.y = -999;
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        lastScroll = window.scrollY;
        start();
      }
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("kay:season-burst", onBurst);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("kay:season-burst", onBurst);
    };
  }, [active, snowing]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="kay-xmas-snow" aria-hidden />;
}
