import { useEffect, useRef } from 'react';

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  doubleRing: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

const COLORS = ['#FACC15', '#22D3EE', '#F472B6', '#4ADE80', '#38BDF8', '#FB923C', '#FFFFFF'];

interface VictoryFireworksProps {
  /** Extra-intense rapid-fire display when cleared with active superpower boosts */
  supercharged: boolean;
  onBurst?: (pitchScale: number) => void;
}

export function VictoryFireworks({ supercharged, onBurst }: VictoryFireworksProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onBurstRef = useRef(onBurst);

  useEffect(() => {
    onBurstRef.current = onBurst;
  }, [onBurst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let width = 1;
    let height = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets: FireworkRocket[] = [];
    const sparks: FireworkSpark[] = [];
    const MAX_SPARKS = supercharged ? 420 : 220;

    let soundCount = 0;
    const maxSounds = supercharged ? 10 : 5;

    const launchRocket = () => {
      const margin = Math.max(40, width * 0.08);
      const x = margin + Math.random() * Math.max(80, width - margin * 2);
      const targetY = height * (0.12 + Math.random() * 0.36);
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 70,
        vy: -(height * 0.85 + Math.random() * 140),
        targetY,
        color,
        doubleRing: supercharged && Math.random() > 0.35,
      });
    };

    const explode = (r: FireworkRocket) => {
      const count = supercharged ? 34 : 22;
      const baseSpeed = supercharged ? 210 : 155;
      for (let i = 0; i < count && sparks.length < MAX_SPARKS; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = baseSpeed * (0.45 + Math.random() * 0.65);
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: supercharged ? 3 + Math.random() * 3 : 2.5 + Math.random() * 2,
          life: 0.9 + Math.random() * 0.55,
          maxLife: 1.35,
          color: Math.random() > 0.2 ? r.color : '#FFFFFF',
          gravity: 210,
        });
      }

      if (r.doubleRing) {
        const innerColor = COLORS[Math.floor(Math.random() * COLORS.length)];
        const innerCount = 16;
        for (let i = 0; i < innerCount && sparks.length < MAX_SPARKS; i++) {
          const angle = (Math.PI * 2 * i) / innerCount;
          const speed = baseSpeed * 0.38;
          sparks.push({
            x: r.x,
            y: r.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2.5,
            life: 0.7 + Math.random() * 0.3,
            maxLife: 1.0,
            color: innerColor,
            gravity: 160,
          });
        }
      }

      if (soundCount < maxSounds) {
        soundCount += 1;
        onBurstRef.current?.(0.85 + Math.random() * 0.45);
      }
    };

    // Opening salvo so fireworks feel immediately celebratory
    const initialBurst = supercharged ? 4 : 2;
    for (let i = 0; i < initialBurst; i++) {
      launchRocket();
    }

    let spawnTimer = supercharged ? 0.32 : 0.78;
    let lastTs = performance.now();
    let rafId = 0;

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.clearRect(0, 0, width, height);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        launchRocket();
        if (supercharged && Math.random() > 0.45) {
          launchRocket();
        }
        spawnTimer = supercharged ? 0.38 + Math.random() * 0.25 : 0.8 + Math.random() * 0.45;
      }

      // Update rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 320 * dt;

        // Glowing trail pixel
        ctx.fillStyle = r.color;
        ctx.fillRect(Math.round(r.x - 2), Math.round(r.y - 2), 4, 8);
        ctx.globalAlpha = 0.45;
        ctx.fillRect(Math.round(r.x - 1.5), Math.round(r.y + 6), 3, 10);
        ctx.globalAlpha = 1;

        if (r.y <= r.targetY || r.vy >= -40) {
          explode(r);
          rockets.splice(i, 1);
        }
      }

      // Update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        sp.vy += sp.gravity * dt;
        sp.vx *= 0.985;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;

        const alpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        const sz = Math.round(sp.size);
        ctx.fillRect(Math.round(sp.x - sz / 2), Math.round(sp.y - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [supercharged]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
