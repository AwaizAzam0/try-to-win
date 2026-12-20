import type { GhostSample } from './ghost';
import { CLEAR_ADVANCE_DELAY } from './physics';
import { drawRunnerSprite, type PlayerSkinId } from './skins';
import { getFloatingTextStyle, type FloatingText } from './trollText';
import { WORLD_H, WORLD_W, type DoorState, type GamePhase, type LevelRuntime, type Palette, type Particle, type PlayerState, type SawState, type SpikeState, type TileState } from './types';

const FLOATING_TEXT_WIDTH_CACHE = new Map<string, number>();

export interface RenderTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computeRenderTransform(viewW: number, viewH: number, isTouchPortrait: boolean, reserveTop = 60): RenderTransform {
  // Keep full 800x450 logical world visible inside viewport with clean HUD top margin & mobile controls space
  const reserveBottom = isTouchPortrait ? Math.min(130, viewH * 0.19) : 8;
  const availH = Math.max(120, viewH - reserveBottom - reserveTop);
  const scaleX = viewW / WORLD_W;
  const scaleY = availH / WORLD_H;
  const scale = Math.min(scaleX, scaleY);
  const offsetX = (viewW - WORLD_W * scale) / 2;
  const offsetY = reserveTop + (availH - WORLD_H * scale) / 2;
  return { scale, offsetX, offsetY };
}

export interface PlayerAura {
  godMode?: boolean;
  counterShield?: boolean;
  speedBoost?: boolean;
  skin?: PlayerSkinId;
  customColor?: string | null;
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  rt: LevelRuntime,
  particles: Particle[],
  phase: GamePhase,
  timeSec: number,
  isTouchPortrait: boolean,
  paletteOverride?: Palette,
  ghost?: GhostSample | null,
  floatingTexts?: FloatingText[],
  aura?: PlayerAura
): void {
  const pal = paletteOverride ?? rt.def.palette;

  // Seamless full-bleed background fill matching level sky
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, viewW, viewH);

  // Reserve clean HUD band on playing/paused/victory; center vertically on title screen
  const reserveTop = phase === 'title' ? 0 : isTouchPortrait ? 60 : viewH <= 460 && viewW > viewH ? 48 : 62;
  const tr = computeRenderTransform(viewW, viewH, isTouchPortrait, reserveTop);

  ctx.save();
  // Camera shake (trauma^2 scaled smoothly)
  const shakeMag = rt.shakeTrauma * rt.shakeTrauma * 9;
  const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
  const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

  ctx.translate(tr.offsetX + shakeX * tr.scale, tr.offsetY + shakeY * tr.scale);
  ctx.scale(tr.scale, tr.scale);

  // Apply smooth 180° room spin transform for Motion-Sickness Slaughter levels
  if (Math.abs(rt.roomRotationDeg) > 0.1) {
    ctx.translate(WORLD_W / 2, WORLD_H / 2);
    ctx.rotate((rt.roomRotationDeg * Math.PI) / 180);
    ctx.translate(-WORLD_W / 2, -WORLD_H / 2);
  }

  // 1. Decorative level-back pattern (very subtle architectural framing lines)
  drawSubtleBackdrop(ctx, pal.tile, phase === 'title');

  // 2b. Distant Hill Climb-style sunrise & layered hills behind Level 100 (The Summit)
  if (rt.def.index === 99) {
    drawSummitBackdrop(ctx, pal);
  }

  // 2c. Special in-world milestone message placard (Levels 99 & 100)
  if (rt.def.message && phase !== 'title') {
    drawMessagePlacard(ctx, rt.def.message.title, rt.def.message.body, pal);
  }

  // 3. Draw retracted/popping spikes behind tiles so they emerge seamlessly from floors/walls
  for (const sp of rt.spikes) {
    if (!sp.active || sp.popProgress <= 0.02) continue;
    drawSpike(ctx, sp, pal.spike);
  }

  // 4. Draw sawblades (behind floor edge slightly when embedded, matching Video 1 & 4 look)
  for (const s of rt.saws) {
    if (!s.active) continue;
    drawSaw(ctx, s, pal.saw, pal.sawCore);
  }

  // 4b. Draw teleporter portals
  for (const pt of rt.portals) {
    if (!pt.active) continue;
    drawPortal(ctx, pt.x, pt.y, pt.w, pt.h, pt.color ?? '#7C3AED', timeSec);
  }

  // 5. Draw doors
  for (const d of rt.doors) {
    if (!d.visible) continue;
    drawDoor(ctx, d, pal.doorFrame, pal.doorFill, pal.player, timeSec, rt.player.cleared);
  }

  // 6. Draw pressure buttons
  for (const b of rt.buttons) {
    const pressOffset = b.pressAnim * 5;
    ctx.fillStyle = b.color ?? pal.tileAccent;
    ctx.fillRect(Math.round(b.x), Math.round(b.y + pressOffset), Math.round(b.w), Math.round(Math.max(3, b.h - pressOffset)));
    ctx.fillStyle = pal.tileDark;
    ctx.fillRect(Math.round(b.x - 4), Math.round(b.y + b.h - 2), Math.round(b.w + 8), 3);
  }

  // 6b. Draw booby-trapped launchpad springs
  for (const sp of rt.springs) {
    drawSpring(ctx, sp.x, sp.y, sp.w, sp.h, sp.color ?? '#DC2626', pal.tileDark, sp.anim);
  }

  // 6c. Draw rigged golden bait coins
  for (const c of rt.coins) {
    if (c.collected) continue;
    drawBaitCoin(ctx, c.x, c.y, c.r, timeSec);
  }

  // 7. Draw solid / fake / ice / falling tiles
  for (const t of rt.tiles) {
    if (!t.visible) continue;
    drawTile(ctx, t, pal.tile, pal.tileDark, pal.tileAccent);
  }

  // 7b. Draw directional cannons & live projectiles
  for (const cn of rt.cannons) {
    drawCannon(ctx, cn.x, cn.y, cn.w, cn.h, cn.dirX, cn.dirY, cn.color ?? pal.tileDark);
  }
  for (const pr of rt.projectiles) {
    if (!pr.active) continue;
    ctx.save();
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(Math.round(pr.x), Math.round(pr.y), pr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(Math.round(pr.x - pr.r * 0.28), Math.round(pr.y - pr.r * 0.28), Math.max(1.5, pr.r * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Subtle spawn direction chevron during first moments of gameplay
  if (phase === 'playing' && rt.elapsed < 2.2 && !rt.player.dead && rt.def.spawnArrow) {
    const alpha = Math.max(0, 1 - rt.elapsed / 2.2) * 0.45;
    drawSpawnArrow(ctx, rt.def.spawn.x, rt.def.spawn.y, rt.def.spawnArrow, pal.tileDark, alpha, timeSec);
  }

  // 8b. Semi-transparent ghost run replay (rendered behind live player so player stays crisp)
  if (ghost && phase !== 'title') {
    drawGhost(ctx, ghost, pal);
  }

  // 8c. Evil shadow doppelgänger clone (mirror-image killer!)
  if (rt.clone && phase !== 'title') {
    drawShadowClone(ctx, rt.clone, timeSec);
  }

  // 9. Draw player character
  if (!rt.player.dead) {
    drawPlayer(ctx, rt.player, aura?.customColor ?? pal.player, phase === 'title', timeSec, aura);
  }

  // 10. Draw pooled death/jump particles
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i];
    if (!pt.active) continue;
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    const sz = Math.round(pt.size);
    ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
  }
  ctx.globalAlpha = 1;

  // 10b. Floating troll commentary callouts on saw/spike/pit deaths
  if (floatingTexts && floatingTexts.length > 0 && phase !== 'title') {
    drawFloatingTexts(ctx, floatingTexts, pal);
  }

  // 11. Subtle hit flash overlay on death (very brief, crisp)
  if (rt.flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.45, rt.flashTimer * 6)})`;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  // 11b. Glitch screen-tear horizontal slices for 500% apocalyptic moments
  if (rt.glitchTimer > 0) {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const bandY = Math.floor(((Math.sin(timeSec * 41 + i * 7.3) + 1) * 0.5) * WORLD_H);
      const bandH = 4 + (i % 3) * 4;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220,38,38,0.22)' : 'rgba(255,255,255,0.26)';
      ctx.fillRect(0, bandY, WORLD_W, bandH);
    }
    ctx.restore();
  }

  ctx.restore();

  // Crisp subtle floor edge seam beneath the arena on tall portrait viewports
  if (isTouchPortrait && tr.offsetY > 12) {
    const bottomEdge = Math.round(tr.offsetY + WORLD_H * tr.scale);
    if (bottomEdge < viewH) {
      ctx.fillStyle = pal.tileDark;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(0, bottomEdge, viewW, 3);
      ctx.globalAlpha = 0.06;
      ctx.fillRect(0, bottomEdge + 3, viewW, viewH - bottomEdge - 3);
      ctx.globalAlpha = 1;
    }
  }
}

function drawSubtleBackdrop(ctx: CanvasRenderingContext2D, tileColor: string, isTitle: boolean): void {
  ctx.globalAlpha = isTitle ? 0.05 : 0.035;
  ctx.fillStyle = tileColor;
  // Crisp minimalist architectural grid ticks for subtle depth without visual clutter
  const step = 64;
  for (let x = step; x < WORLD_W; x += step) {
    for (let y = step; y < WORLD_H; y += step) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.globalAlpha = 1;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  t: TileState,
  fill: string,
  dark: string,
  accent: string
): void {
  const jitter = t.shakeTimer > 0 ? Math.sin(t.shakeTimer * 70) * 2.2 : 0;
  const x = Math.round(t.x + jitter);
  const y = Math.round(t.y);
  const w = Math.round(t.w);
  const h = Math.round(t.h);

  ctx.fillStyle = t.color ?? fill;
  ctx.fillRect(x, y, w, h);

  // Subtle top lip highlight for grounded platformer readability (no heavy bevels)
  if (h >= 12 && w >= 12) {
    ctx.fillStyle = t.color ? 'rgba(255,255,255,0.22)' : accent;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(x, y, w, 3);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = dark;
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.globalAlpha = 1;
  }

  // Subtle hairline dash hint on fake tiles (barely noticeable so trolls stay sneaky yet fair!)
  if (t.kind === 'fake') {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = dark;
    for (let dx = 6; dx < w - 6; dx += 14) {
      ctx.fillRect(x + dx, y + h / 2 - 1, 6, 2);
    }
    ctx.restore();
  }

  // Crisp glossy frost sheen on slippery ice tiles
  if (t.kind === 'ice') {
    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.58)';
    ctx.fillRect(x, y, w, Math.min(8, h));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let dx = 12; dx < w - 10; dx += 36) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + Math.min(18, h - 2));
      ctx.lineTo(x + dx + 10, y + 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBaitCoin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, timeSec: number): void {
  const bob = Math.sin(timeSec * 5.2) * 3;
  const spinW = Math.max(0.32, Math.abs(Math.cos(timeSec * 3.8)));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.scale(spinW, 1);
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(-2, -r * 0.45, 4, r * 0.9);
  ctx.restore();
}

function drawSpring(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  capColor: string,
  dark: string,
  anim: number
): void {
  const lift = anim * 8;
  ctx.save();
  // Coils
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + h);
  ctx.lineTo(x + w - 5, y + h - (h * 0.45 + lift * 0.4));
  ctx.lineTo(x + 5, y + h - (h * 0.75 + lift * 0.8));
  ctx.stroke();
  // Top launch cap
  ctx.fillStyle = capColor;
  ctx.fillRect(Math.round(x), Math.round(y - lift), Math.round(w), 6);
  ctx.fillStyle = dark;
  ctx.fillRect(Math.round(x), Math.round(y + h - 3), Math.round(w), 3);
  ctx.restore();
}

function drawPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  timeSec: number
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pulse = 1 + Math.sin(timeSec * 6) * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.46, h * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.25;
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.24, timeSec * 4, timeSec * 4 + Math.PI * 1.4);
  ctx.stroke();
  ctx.restore();
}

function drawCannon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dirX: number,
  dirY: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  // Dark muzzle port indicating fire direction
  ctx.fillStyle = '#0F0F12';
  const mx = x + w / 2 + dirX * (w * 0.28) - 4;
  const my = y + h / 2 + dirY * (h * 0.28) - 4;
  ctx.fillRect(Math.round(mx), Math.round(my), 8, 8);
  ctx.restore();
}

function drawShadowClone(
  ctx: CanvasRenderingContext2D,
  c: { x: number; y: number; w: number; h: number; facing: 1 | -1; grounded: boolean; walkDist: number },
  timeSec: number
): void {
  const cx = c.x + c.w / 2;
  const footY = c.y + c.h;
  const flicker = 0.78 + Math.sin(timeSec * 14) * 0.14;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY));
  ctx.scale(c.facing, 1);
  ctx.globalAlpha = flicker;
  ctx.fillStyle = '#2B0A0A';
  ctx.fillRect(-5, -19, 10, 11);
  ctx.fillRect(-4, -9, 3, 9);
  ctx.fillRect(1, -9, 3, 9);
  ctx.fillRect(-4, -26, 8, 7);
  // Glowing crimson eyes
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(0, -24, 2, 2);
  ctx.fillRect(-3, -24, 2, 2);
  ctx.restore();
}


function drawSaw(ctx: CanvasRenderingContext2D, s: SawState, color: string, coreColor: string): void {
  const cx = Math.round(s.x);
  const cy = Math.round(s.y);
  const r = s.r;
  const teeth = r >= 30 ? 14 : 10;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(s.angle);

  ctx.fillStyle = s.color ?? color;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const rad = i % 2 === 0 ? r * 1.18 : r * 0.82;
    const a = (i * Math.PI) / teeth;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Inner spinning hub
  ctx.fillStyle = s.coreColor ?? coreColor;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, r * 0.24), 0, Math.PI * 2);
  ctx.fill();

  // Center axle dot
  ctx.fillStyle = s.color ?? color;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.5, r * 0.09), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSpike(ctx: CanvasRenderingContext2D, sp: SpikeState, defaultColor: string): void {
  const p = sp.popProgress;
  ctx.save();
  ctx.fillStyle = sp.color ?? defaultColor;

  if (sp.style === 'thorn') {
    // Organic curved thorn cluster inspired by Video 2!
    const h = sp.h * p;
    const baseY = sp.y + sp.h;
    const count = 4;
    for (let i = 0; i < count; i++) {
      const fx = sp.x + (i / (count - 1)) * sp.w;
      const lean = (i - 1.5) * 9;
      ctx.beginPath();
      ctx.moveTo(fx - 6, baseY);
      ctx.quadraticCurveTo(fx + lean * 0.3, baseY - h * 0.7, fx + lean, baseY - h);
      ctx.quadraticCurveTo(fx + lean * 0.2 + 5, baseY - h * 0.55, fx + 6, baseY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Crisp classic triangular spikes
  const toothSize = 14;
  if (sp.dir === 'up' || sp.dir === 'down') {
    const count = Math.max(1, Math.round(sp.w / toothSize));
    const tw = sp.w / count;
    const h = sp.h * p;
    for (let i = 0; i < count; i++) {
      const x0 = sp.x + i * tw;
      ctx.beginPath();
      if (sp.dir === 'up') {
        ctx.moveTo(x0, sp.y + sp.h);
        ctx.lineTo(x0 + tw / 2, sp.y + sp.h - h);
        ctx.lineTo(x0 + tw, sp.y + sp.h);
      } else {
        ctx.moveTo(x0, sp.y);
        ctx.lineTo(x0 + tw / 2, sp.y + h);
        ctx.lineTo(x0 + tw, sp.y);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const count = Math.max(1, Math.round(sp.h / toothSize));
    const th = sp.h / count;
    const w = sp.w * p;
    for (let i = 0; i < count; i++) {
      const y0 = sp.y + i * th;
      ctx.beginPath();
      if (sp.dir === 'left') {
        ctx.moveTo(sp.x + sp.w, y0);
        ctx.lineTo(sp.x + sp.w - w, y0 + th / 2);
        ctx.lineTo(sp.x + sp.w, y0 + th);
      } else {
        ctx.moveTo(sp.x, y0);
        ctx.lineTo(sp.x + w, y0 + th / 2);
        ctx.lineTo(sp.x, y0 + th);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawDoor(
  ctx: CanvasRenderingContext2D,
  d: DoorState,
  frameColor: string,
  fillColor: string,
  playerColor: string,
  timeSec: number,
  playerCleared: boolean
): void {
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const w = Math.round(d.w);
  const h = Math.round(d.h);
  const archR = w / 2;

  ctx.save();

  // Outer arched door frame (matches iconic Level Devil grey arched door)
  ctx.fillStyle = frameColor;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + archR);
  ctx.arc(x + archR, y + archR, archR, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Inner door fill
  const pad = 4;
  ctx.fillStyle = playerCleared ? playerColor : fillColor;
  ctx.beginPath();
  ctx.moveTo(x + pad, y + h);
  ctx.lineTo(x + pad, y + archR + 1);
  ctx.arc(x + archR, y + archR + 1, archR - pad, Math.PI, 0, false);
  ctx.lineTo(x + w - pad, y + h);
  ctx.closePath();
  ctx.fill();

  // Subtle vertical light shimmer inside real exit door
  const shimmer = 0.08 + Math.sin(timeSec * 3.2) * 0.04;
  ctx.fillStyle = `rgba(255, 255, 255, ${playerCleared ? 0 : shimmer})`;
  ctx.fillRect(x + pad + 3, y + archR, 4, h - archR - 2);

  // Subtle pixel crack hint on fake doors
  if (d.fake) {
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + 12);
    ctx.lineTo(x + w * 0.38, y + 20);
    ctx.lineTo(x + w * 0.56, y + 28);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  color: string,
  isTitle: boolean,
  timeSec: number,
  aura?: PlayerAura
): void {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const footY = p.gravityDir === 1 ? p.y + p.h : p.y;
  const idleBob = isTitle ? Math.sin(timeSec * 4) * 1.1 : 0;

  if (aura && (aura.godMode || aura.counterShield || aura.speedBoost)) {
    const pulse = 1 + Math.sin(timeSec * 9) * 0.1;
    const baseR = Math.max(p.w, p.h) * 0.68 * pulse;
    ctx.save();
    if (aura.godMode) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy + idleBob, baseR, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (aura.counterShield) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy + idleBob, baseR + (aura.godMode ? 4 : 0), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (aura.speedBoost && Math.abs(p.vx) > 30) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2;
      const trailDir = -Math.sign(p.vx);
      for (let i = 0; i < 3; i++) {
        const yOff = -8 + i * 8;
        ctx.beginPath();
        ctx.moveTo(cx + trailDir * (p.w * 0.55), cy + yOff);
        ctx.lineTo(cx + trailDir * (p.w * 0.55 + 14), cy + yOff);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY + idleBob));
  const sz = p.sizeScale || 1;
  ctx.scale(p.facing * p.scaleX * sz, p.gravityDir * p.scaleY * sz);

  // Slight shrink when swallowed into the exit door
  if (p.cleared) {
    const s = Math.max(0.1, p.clearTimer / CLEAR_ADVANCE_DELAY);
    ctx.scale(s, s);
  }

  const moving = p.grounded && Math.abs(p.vx) > 20;
  const air = !p.grounded;

  drawRunnerSprite(ctx, {
    skin: aura?.skin ?? 'classic',
    color,
    moving,
    air,
    walkDist: p.walkDist,
    timeSec,
  });

  ctx.restore();

  // Crisp ⇄ cue above head when controls are inverted
  if (p.invertedPermanent || p.invertedTimer > 0) {
    ctx.save();
    ctx.font = '700 11px "Silkscreen", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#DC2626';
    ctx.fillText('⇄', Math.round(cx), Math.round(p.y - 8));
    ctx.restore();
  }
}

function drawGhost(ctx: CanvasRenderingContext2D, g: GhostSample, pal: Palette): void {
  const baseAlpha = Math.max(0, Math.min(1, g.alpha));
  if (baseAlpha <= 0.02) return;

  // Use a crisp ghostly tone that contrasts with the active theme background
  const ghostColor = g.completed ? pal.uiAccent : pal.player;

  ctx.save();

  // Subtle fading breadcrumb trail showing the recorded trajectory
  for (let i = 0; i < g.trail.length; i++) {
    const pt = g.trail[i];
    const falloff = 1 - i / (g.trail.length + 1);
    ctx.globalAlpha = baseAlpha * 0.2 * falloff;
    ctx.fillStyle = ghostColor;
    const sz = i < 2 ? 4 : 3;
    ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
  }

  // Ghost figure matching exact pixel stick-figure proportions at semi-transparent alpha
  const cx = g.x + 8;
  const footY = g.gravityDir === 1 ? g.y + 26 : g.y;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(footY));
  ctx.scale(g.facing, g.gravityDir);
  ctx.globalAlpha = baseAlpha * 0.38;
  ctx.fillStyle = ghostColor;

  const stride = g.moving ? Math.sin(g.walkDist * 0.24) : 0;
  const air = !g.grounded;

  if (air) {
    ctx.fillRect(-5, -9, 4, 7);
    ctx.fillRect(2, -7, 4, 6);
  } else if (g.moving) {
    const lOff = Math.round(stride * 3.5);
    const rOff = -lOff;
    ctx.fillRect(-4 + lOff, -9, 4, 9);
    ctx.fillRect(1 + rOff, -9, 4, 9);
  } else {
    ctx.fillRect(-4, -9, 3, 9);
    ctx.fillRect(1, -9, 3, 9);
  }

  const lean = g.moving ? 1 : 0;
  ctx.fillRect(-5 + lean, -19, 10, 11);

  if (air) {
    ctx.fillRect(-8, -20, 3, 6);
    ctx.fillRect(5, -20, 3, 6);
  } else if (g.moving) {
    const armSwing = Math.round(stride * 2.5);
    ctx.fillRect(-7 - armSwing, -18, 2, 7);
    ctx.fillRect(5 + armSwing, -18, 2, 7);
  } else {
    ctx.fillRect(-7, -18, 2, 7);
    ctx.fillRect(5, -18, 2, 7);
  }

  ctx.fillRect(-4 + lean, -26, 8, 7);

  // Subtle dashed outline ring on head for instant ghost distinction
  ctx.globalAlpha = baseAlpha * 0.62;
  ctx.strokeStyle = pal.bg;
  ctx.lineWidth = 1;
  ctx.strokeRect(-4 + lean - 0.5, -26 - 0.5, 9, 8);
  ctx.restore();

  // Tiny PB / BEST label above ghost head (crisp single-pass fill with theme-aware contrast)
  const label = g.completed ? 'PB' : 'BEST';
  const labelY = g.gravityDir === 1 ? g.y - 7 : g.y + 37;
  const isDarkBg = pal.bg.toLowerCase() === '#0e1015' || pal.bg.toLowerCase() === '#121418';
  const labelColor = g.completed
    ? isDarkBg
      ? '#F2C94C'
      : '#B45309'
    : pal.uiText;
  ctx.globalAlpha = baseAlpha * 0.78;
  ctx.font = '700 8px "Silkscreen", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = labelColor;
  ctx.fillText(label, Math.round(cx), Math.round(labelY));

  ctx.restore();
}

function drawSpawnArrow(
  ctx: CanvasRenderingContext2D,
  spawnX: number,
  spawnY: number,
  dir: 'left' | 'right',
  color: string,
  alpha: number,
  timeSec: number
): void {
  const bob = Math.sin(timeSec * 6) * 3;
  const x = dir === 'right' ? spawnX + 34 + bob : spawnX - 18 - bob;
  const y = spawnY + 13;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'square';
  ctx.beginPath();
  if (dir === 'right') {
    ctx.moveTo(x - 6, y - 5);
    ctx.lineTo(x, y);
    ctx.lineTo(x - 6, y + 5);
  } else {
    ctx.moveTo(x + 6, y - 5);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 6, y + 5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawSummitBackdrop(ctx: CanvasRenderingContext2D, pal: Palette): void {
  ctx.save();
  // Soft rising sun behind the summit peak
  ctx.fillStyle = pal.tileAccent;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(620, 215, 96, 0, Math.PI * 2);
  ctx.fill();

  // Far layered Hill Climb-style rolling hills
  ctx.fillStyle = pal.tile;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.moveTo(0, 340);
  ctx.quadraticCurveTo(180, 220, 360, 290);
  ctx.quadraticCurveTo(560, 150, 800, 270);
  ctx.lineTo(800, WORLD_H);
  ctx.lineTo(0, WORLD_H);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.quadraticCurveTo(220, 310, 420, 340);
  ctx.quadraticCurveTo(640, 195, 800, 305);
  ctx.lineTo(800, WORLD_H);
  ctx.lineTo(0, WORLD_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMessagePlacard(
  ctx: CanvasRenderingContext2D,
  title: string,
  body: string,
  pal: Palette
): void {
  const cardW = 620;
  const cardH = 88;
  const x = (WORLD_W - cardW) / 2;
  const y = 78;

  ctx.save();
  // Solid opaque backing so text is crisp in every theme
  ctx.fillStyle = pal.uiBg;
  ctx.fillRect(x, y, cardW, cardH);
  ctx.strokeStyle = pal.tileDark;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, cardW, cardH);

  // Subtle hard offset shadow
  ctx.fillStyle = pal.tileDark;
  ctx.globalAlpha = 0.18;
  ctx.fillRect(x + 5, y + cardH, cardW, 5);
  ctx.fillRect(x + cardW, y + 5, 5, cardH);
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.uiText;
  ctx.font = '700 20px "Silkscreen", "Courier New", monospace';
  ctx.fillText(title, WORLD_W / 2, y + 36);

  ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
  ctx.fillText(body, WORLD_W / 2, y + 66);
  ctx.restore();
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, list: FloatingText[], pal: Palette): void {
  const isDarkBg = pal.bg.toLowerCase() === '#0e1015' || pal.bg.toLowerCase() === '#121418';

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const { alpha, scale } = getFloatingTextStyle(item);
    if (alpha <= 0.02) continue;

    ctx.save();
    ctx.translate(Math.round(item.x), Math.round(item.y));
    ctx.rotate(item.tilt);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    ctx.font = '700 13px "Silkscreen", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let textW = FLOATING_TEXT_WIDTH_CACHE.get(item.text);
    if (textW === undefined) {
      textW = ctx.measureText(item.text).width;
      if (FLOATING_TEXT_WIDTH_CACHE.size > 120) {
        FLOATING_TEXT_WIDTH_CACHE.clear();
      }
      FLOATING_TEXT_WIDTH_CACHE.set(item.text, textW);
    }
    const padX = 10;
    const boxW = Math.round(textW + padX * 2);
    const boxH = 26;

    const accentBg =
      item.cause === 'saw'
        ? '#B91C1C'
        : item.cause === 'spike'
          ? isDarkBg
            ? '#F2C94C'
            : pal.tileDark
          : pal.tile;
    const textCol = item.cause === 'spike' && isDarkBg ? '#121418' : '#FFFFFF';

    // Crisp retro hard drop shadow
    ctx.fillStyle = isDarkBg ? '#000000' : pal.tileDark;
    ctx.globalAlpha = alpha * 0.42;
    ctx.fillRect(-boxW / 2 + 3, -boxH / 2 + 3, boxW, boxH);

    // Solid callout backing + border
    ctx.globalAlpha = alpha;
    ctx.fillStyle = accentBg;
    ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    ctx.strokeStyle = isDarkBg ? '#FFFFFF' : pal.tileDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);

    // Little speech pointer triangle at the bottom center
    ctx.fillStyle = accentBg;
    ctx.beginPath();
    ctx.moveTo(-5, boxH / 2 - 1);
    ctx.lineTo(5, boxH / 2 - 1);
    ctx.lineTo(0, boxH / 2 + 6);
    ctx.closePath();
    ctx.fill();

    // Bold pixel commentary text
    ctx.fillStyle = textCol;
    ctx.fillText(item.text, 0, 1);

    ctx.restore();
  }
}

