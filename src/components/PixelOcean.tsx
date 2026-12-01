import { useEffect, useRef } from 'react';

/** Grid cell size in CSS pixels. */
const CELL = 4;
/** The boat is drawn a little chunkier than the sea. */
const BOAT_CELL = 6;

/** 4×4 ordered-dither (Bayer) thresholds, 0..1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Small pixel sailboat, drawn in cells. "#" hull/mast (navy), "s" sail (white). */
const BOAT = [
  '....#.....',
  '....#s....',
  '....#ss...',
  '....#sss..',
  '....#ssss.',
  '....#.....',
  '##########',
  '.########.',
  '..######..',
];

/** Stable per-cell noise in 0..1. */
function hash(i: number, j: number) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Colours for open water (deep → near the surface), the spray, the grid mesh and the boat. */
const PALETTES = {
  deep: {
    water: ['#033ea5', '#0a47b4', '#1553c2'],
    sprayFaint: 'rgba(48, 105, 196, 0.38)',
    spray: 'rgba(21, 83, 194, 0.7)',
    mesh: 'rgba(255, 255, 255, 0.07)',
    hull: '#0b1f4b',
    sail: '#ffffff',
  },
  pale: {
    water: ['#e9f1fd', '#deebfc', '#d0e3fb'],
    sprayFaint: 'rgba(160, 194, 240, 0.32)',
    spray: 'rgba(160, 194, 240, 0.6)',
    mesh: 'rgba(255, 255, 255, 0.6)',
    hull: '#033ea5',
    sail: '#6f98e0',
  },
  night: {
    water: ['#0c1630', '#101d3c', '#14244a'],
    sprayFaint: 'rgba(63, 126, 240, 0.16)',
    spray: 'rgba(63, 126, 240, 0.3)',
    mesh: 'rgba(255, 255, 255, 0.035)',
    hull: '#78a6f7',
    sail: '#c5defc',
  },
} as const;

interface Props {
  className?: string;
  /** "deep" royal-blue water, "pale" ice-blue wash behind dark text, "night" for the dark theme. */
  tone?: keyof typeof PALETTES;
  /** Where the boat sails, as a share of the width (0..1). */
  boatAt?: number;
}

/**
 * A field of Unitly blue (deep or pale) at the top that breaks up into dithered pixels along a slow
 * wave, fading into the page below, with a small boat riding the wave. Canvas-drawn;
 * pauses offscreen and holds still under reduced motion.
 */
export function PixelOcean({ className = '', boatAt = 0.4, tone = 'deep' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = PALETTES[tone];
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let frame = 0;
    let visible = true;
    let last = 0;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
    };

    /**
     * Height of the wave's surface (in px) at column fraction xn and time t. The shore is
     * anchored a fixed distance from the bottom, in the space the page leaves under its
     * content, rising toward the right on wide screens.
     */
    const surface = (xn: number, t: number) => {
      const wide = w >= 768;
      const rise = wide ? Math.min(170, h * 0.22) : 24;
      const amp = Math.min(1, h / 700);
      return (
        h -
        (wide ? 105 : 95) -
        rise * xn +
        amp *
          (26 * Math.sin(xn * 4.2 + t * 0.55) +
            13 * Math.sin(xn * 11.5 - t * 0.8) +
            6 * Math.sin(xn * 27 + t * 1.3))
      );
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const band = w >= 768 ? 170 : 140; // depth of the dithered shore

      const snap = (y: number) => Math.max(0, Math.floor(y / CELL)) * CELL;

      for (let i = 0; i < cols; i++) {
        const xn = i / Math.max(1, cols - 1);
        const top = surface(xn, t);
        const x = i * CELL;

        // Open water (fully blue) as three rectangles: deep, mid, near the surface.
        const solidEnd = snap(top - band * 0.5);
        const mid = Math.min(solidEnd, snap(top * 0.55));
        const near = Math.min(solidEnd, snap(top * 0.85));
        ctx.fillStyle = pal.water[0];
        ctx.fillRect(x, 0, CELL, mid);
        ctx.fillStyle = pal.water[1];
        ctx.fillRect(x, mid, CELL, near - mid);
        ctx.fillStyle = pal.water[2];
        ctx.fillRect(x, near, CELL, solidEnd - near);

        // The shore: dither cell by cell.
        for (let j = solidEnd / CELL; j < rows; j++) {
          const y = j * CELL;
          // 1 deep in the water, 0 well past the shore.
          const p = 1 - smooth(top - band * 0.5, top + band * 0.5, y);
          if (p <= 0) break;
          const threshold = 0.62 * BAYER[(j % 4) * 4 + (i % 4)] + 0.38 * hash(i, j);
          if (p < threshold) continue;
          // Royal blue at the top, a touch brighter toward the surface; lighter specks in the spray.
          const depth = y / Math.max(1, top);
          ctx.fillStyle =
            p < 0.3
              ? pal.sprayFaint
              : p < 0.55
                ? pal.spray
                : depth < 0.55
                  ? pal.water[0]
                  : depth < 0.85
                    ? pal.water[1]
                    : pal.water[2];
          ctx.fillRect(i * CELL, y, CELL, CELL);
        }
      }

      // Fine mesh over the water, like a printed grid.
      ctx.fillStyle = pal.mesh;
      for (let i = 1; i < cols; i++) ctx.fillRect(i * CELL, 0, 1, h);
      for (let j = 1; j < rows; j++) ctx.fillRect(0, j * CELL, w, 1);

      // The boat rides the surface (sitting a little into the spray), bobbing and tilting with it.
      const bw = BOAT[0].length * BOAT_CELL;
      const bh = BOAT.length * BOAT_CELL;
      const sea = surface(boatAt, t) - band * 0.08;
      const bob = Math.sin(t * 1.6) * 2;
      const slope = (surface(boatAt + 0.01, t) - surface(boatAt - 0.01, t)) / (0.02 * w);
      ctx.save();
      ctx.translate(boatAt * w, sea + bob);
      ctx.rotate(Math.atan(slope) * 0.6);
      ctx.translate(-bw / 2, -bh + BOAT_CELL * 2);
      BOAT.forEach((line, r) =>
        [...line].forEach((ch, c) => {
          if (ch === '.') return;
          ctx.fillStyle = ch === '#' ? pal.hull : pal.sail;
          ctx.fillRect(c * BOAT_CELL, r * BOAT_CELL, BOAT_CELL, BOAT_CELL);
        }),
      );
      ctx.restore();
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (now - last < 1000 / 30) return; // 30fps is plenty for a slow sea
      last = now;
      draw(now / 1000);
    };

    resize();
    draw(0);

    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now() / 1000);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    if (!still) frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, [boatAt, tone]);

  // Fade the last stretch so stray spray never ends in a hard line.
  const fade = 'linear-gradient(to bottom, #000 calc(100% - 70px), transparent 100%)';
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={className}
      style={{ maskImage: fade, WebkitMaskImage: fade }}
    />
  );
}
