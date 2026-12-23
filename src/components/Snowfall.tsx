import { useEffect, useRef, useState } from "react";
import { APP_PROFILE_EVENT, getStudentProfile } from "@/lib/app-profile";

type Flake = {
  x: number;
  y: number;
  size: number;
  vy: number;
  vx: number;
  driftPhase: number;
  driftSpeed: number;
  swayAmp: number;
  rotation: number;
  spin: number;
  alpha: number;
  variant: 0 | 1 | 2 | 3;
};

type SnowfallProps = {
  color?: string;
  maxFlakes?: number;
};

const SPRITE_SIZE = 64;

/**
 * Pre-render crisp 6-fold crystalline snowflake variants + soft bokeh frost dust
 * to offscreen canvases once per theme so 60fps canvas animation stays lightweight.
 */
function buildSnowSprites(rgb: string): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  for (let variant = 0; variant < 4; variant++) {
    const offscreen = document.createElement("canvas");
    offscreen.width = SPRITE_SIZE;
    offscreen.height = SPRITE_SIZE;
    const sctx = offscreen.getContext("2d");
    if (!sctx) {
      sprites.push(offscreen);
      continue;
    }

    const cx = SPRITE_SIZE / 2;
    const cy = SPRITE_SIZE / 2;

    if (variant === 3) {
      // Soft atmospheric bokeh snow grain for far/depth layer
      const grad = sctx.createRadialGradient(cx, cy, 1, cx, cy, 24);
      grad.addColorStop(0, `rgba(${rgb}, 0.95)`);
      grad.addColorStop(0.45, `rgba(${rgb}, 0.45)`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(cx, cy, 24, 0, Math.PI * 2);
      sctx.fill();
      sprites.push(offscreen);
      continue;
    }

    sctx.save();
    sctx.translate(cx, cy);
    sctx.strokeStyle = `rgba(${rgb}, 1)`;
    sctx.fillStyle = `rgba(${rgb}, 0.85)`;
    sctx.lineCap = "round";
    sctx.lineJoin = "round";
    sctx.shadowColor = `rgba(${rgb}, 0.45)`;
    sctx.shadowBlur = 3;

    const armLen = variant === 1 ? 23 : 25;

    for (let arm = 0; arm < 6; arm++) {
      sctx.save();
      sctx.rotate((arm * Math.PI) / 3);

      // Main radial spine
      sctx.lineWidth = variant === 2 ? 1.8 : 2.1;
      sctx.beginPath();
      sctx.moveTo(0, 0);
      sctx.lineTo(0, -armLen);
      sctx.stroke();

      if (variant === 0) {
        // Classic dendritic crystal: two chevron branch pairs
        sctx.lineWidth = 1.7;
        sctx.beginPath();
        sctx.moveTo(0, -9);
        sctx.lineTo(-5.5, -14);
        sctx.moveTo(0, -9);
        sctx.lineTo(5.5, -14);

        sctx.moveTo(0, -16.5);
        sctx.lineTo(-4.2, -21);
        sctx.moveTo(0, -16.5);
        sctx.lineTo(4.2, -21);
        sctx.stroke();
      } else if (variant === 1) {
        // Stellar plate crystal: inner hexagonal ring + outer forked tips
        sctx.lineWidth = 1.6;
        sctx.beginPath();
        sctx.moveTo(0, -8);
        sctx.lineTo(6.9, -4);
        sctx.moveTo(0, -14.5);
        sctx.lineTo(-4.8, -19.2);
        sctx.moveTo(0, -14.5);
        sctx.lineTo(4.8, -19.2);
        sctx.stroke();
      } else {
        // Fine triple-branched alpine crystal
        sctx.lineWidth = 1.5;
        sctx.beginPath();
        sctx.moveTo(0, -7);
        sctx.lineTo(-4, -10.5);
        sctx.moveTo(0, -7);
        sctx.lineTo(4, -10.5);

        sctx.moveTo(0, -13);
        sctx.lineTo(-5.2, -17.8);
        sctx.moveTo(0, -13);
        sctx.lineTo(5.2, -17.8);

        sctx.moveTo(0, -19.5);
        sctx.lineTo(-3, -22.8);
        sctx.moveTo(0, -19.5);
        sctx.lineTo(3, -22.8);
        sctx.stroke();
      }

      sctx.restore();
    }

    // Crisp center crystal core
    sctx.beginPath();
    sctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();

    sprites.push(offscreen);
  }

  return sprites;
}

export function Snowfall({ color, maxFlakes = 95 }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState<boolean>(() => getStudentProfile().snowEnabled);

  useEffect(() => {
    const syncSnow = () => setEnabled(getStudentProfile().snowEnabled);
    window.addEventListener(APP_PROFILE_EVENT, syncSnow);
    return () => window.removeEventListener(APP_PROFILE_EVENT, syncSnow);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let frameId = 0;
    let windClock = 0;
    let flakes: Flake[] = [];

    const resolveColor = () => {
      if (color) return color;
      return document.documentElement.classList.contains("dark")
        ? "255, 255, 255"
        : "100, 130, 175";
    };

    let sprites = buildSnowSprites(resolveColor());
    const themeObserver = new MutationObserver(() => {
      sprites = buildSnowSprites(resolveColor());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const createFlake = (randomY: boolean): Flake => {
      const roll = Math.random();
      const variant: 0 | 1 | 2 | 3 =
        roll < 0.24 ? 0 : roll < 0.46 ? 1 : roll < 0.68 ? 2 : 3;
      const isDust = variant === 3;
      const size = isDust ? 4 + Math.random() * 5 : 9 + Math.random() * 14;
      const depthScale = size / 22;

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -size - Math.random() * 24,
        size,
        vy: (0.45 + Math.random() * 0.85) * (0.55 + depthScale * 0.7),
        vx: -0.18 + Math.random() * 0.36,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.012,
        swayAmp: 0.22 + Math.random() * 0.45,
        rotation: Math.random() * Math.PI * 2,
        spin: isDust ? 0 : (Math.random() - 0.5) * 0.02,
        alpha: isDust ? 0.25 + Math.random() * 0.35 : 0.45 + Math.random() * 0.45,
        variant,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(
        maxFlakes,
        Math.max(28, Math.floor((width * height) / 18000))
      );
      flakes = Array.from({ length: targetCount }, () => createFlake(true));
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      if (document.hidden) {
        frameId = window.requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      windClock += 0.004;
      const breeze = Math.sin(windClock) * 0.16;

      for (const f of flakes) {
        f.driftPhase += f.driftSpeed;
        f.x += f.vx + breeze + Math.sin(f.driftPhase) * f.swayAmp;
        f.y += f.vy;
        f.rotation += f.spin;

        if (f.y > height + f.size) {
          Object.assign(f, createFlake(false));
        }
        if (f.x > width + f.size) f.x = -f.size;
        if (f.x < -f.size) f.x = width + f.size;

        const sprite = sprites[f.variant];
        if (!sprite) continue;

        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.translate(f.x, f.y);
        if (f.rotation !== 0) ctx.rotate(f.rotation);
        ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      frameId = window.requestAnimationFrame(draw);
    };

    frameId = window.requestAnimationFrame(draw);

    return () => {
      themeObserver.disconnect();
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
    };
  }, [color, maxFlakes, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 40,
      }}
    />
  );
}
