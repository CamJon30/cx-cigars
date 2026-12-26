"use client";
import { useEffect, useRef } from "react";

// Tune these
const COLOR = "210, 205, 195"; // warm grey (RGB)
const THICKNESS = 0.11;        // opacity of each puff
const LIFE = 170;              // frames before a puff is gone
const PER_MOVE = 3;            // puffs per mouse movement
const SWIRL = 0.09;            // how much the smoke curls and wanders

type Puff = { x: number; y: number; vx: number; vy: number; r: number; age: number; a: number; spin: number };

export default function SmokeCursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // A ragged puff made of many faint blobs, drawn once and reused
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 128;
    const s = sprite.getContext("2d")!;
    for (let i = 0; i < 28; i++) {
      const x = 64 + (Math.random() - 0.5) * 70;
      const y = 64 + (Math.random() - 0.5) * 70;
      const size = 10 + Math.random() * 18;
      const g = s.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, `rgba(${COLOR}, 0.28)`);
      g.addColorStop(1, `rgba(${COLOR}, 0)`);
      s.fillStyle = g;
      s.fillRect(0, 0, 128, 128);
    }

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();

    let puffs: Puff[] = [];
    let frame = 0;
    let last: { x: number; y: number } | null = null;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      puffs = puffs.filter(p => ++p.age < LIFE);
      const t = performance.now() * 0.0006;
      for (const p of puffs) {
        // moving air currents, so neighbouring puffs curl together
        p.vx = p.vx * 0.97 + Math.sin(p.y * 0.012 + t * 2) * SWIRL;
        p.vy = p.vy * 0.97 + Math.cos(p.x * 0.010 - t) * SWIRL * 0.7 - 0.02;
        p.x += p.vx;
        p.y += p.vy;
        p.r += 0.9 * (1 - p.age / LIFE);
        p.a += p.spin;
        const fade = Math.min(1, p.age / 8) * (1 - p.age / LIFE) ** 1.5;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.globalAlpha = THICKNESS * 2 * fade;
        ctx.drawImage(sprite, -p.r, -p.r, p.r * 2, p.r * 2);
        ctx.restore();
      }
      frame = puffs.length ? requestAnimationFrame(draw) : 0;
    };

    const move = (e: { clientX: number; clientY: number; pointerType?: string }) => {
      if (e.pointerType === "touch") return; // fingers are handled below
      const from = last ?? { x: e.clientX, y: e.clientY };
      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;
      last = { x: e.clientX, y: e.clientY };
      for (let i = 0; i < PER_MOVE; i++) {
        const k = i / PER_MOVE; // fill the gap on fast moves
        puffs.push({
          x: from.x + dx * k + (Math.random() - 0.5) * 8,
          y: from.y + dy * k + (Math.random() - 0.5) * 8,
          vx: dx * 0.05 + (Math.random() - 0.5) * 1.6,
          vy: dy * 0.05 + (Math.random() - 0.5) * 1.6,
          r: 10 + Math.random() * 14,
          age: 0,
          a: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.02,
        });
      }
      if (puffs.length > 500) puffs = puffs.slice(-500);
      if (!frame) frame = requestAnimationFrame(draw);
    };

    // Touch events keep firing while the page scrolls
    const touch = (e: TouchEvent) => move(e.touches[0]);
    const touchStart = (e: TouchEvent) => {
      last = null; // no streak from the previous tap
      touch(e);
    };

    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touch, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touch);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 50 }}
    />
  );
}
