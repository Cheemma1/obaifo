import { CanvasTexture, SRGBColorSpace } from "three";
import { hash } from "@/shared/lib/format";

/**
 * Book covers in the forest are painted onto a canvas the same way the 2D
 * <Cover> paints its wall: the slug picks the plaster, an uli coil sits large,
 * a wavy line crosses it and the title is lettered at the foot. Uploaded art
 * replaces the painting once it loads.
 */

const GROUNDS = [
  { bg: "#9c3b1e", fg: "#efeee9", line: "#1a1410", spine: "#7a2c14" },
  { bg: "#1a1410", fg: "#efeee9", line: "#9c3b1e", spine: "#0e0a08" },
  { bg: "#e1dfd7", fg: "#1a1410", line: "#9c3b1e", spine: "#9c3b1e" },
  { bg: "#efeee9", fg: "#7a2c14", line: "#1a1410", spine: "#1a1410" },
  { bg: "#7a2c14", fg: "#efeee9", line: "#1a1410", spine: "#4f1c0c" },
];

export const groundFor = (slug: string) => GROUNDS[hash(slug) % GROUNDS.length]!;

const W = 512;
const H = 712;

function cssFont(variable: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function paint(ctx: CanvasRenderingContext2D, slug: string, title: string, author?: string) {
  const seed = hash(slug);
  const g = groundFor(slug);
  ctx.fillStyle = g.bg;
  ctx.fillRect(0, 0, W, H);

  // the coil, placed per slug like the 2D cover
  const spots = [
    [W * 0.66, H * 0.34],
    [W * 0.36, H * 0.36],
    [W * 0.6, H * 0.24],
  ];
  const [cx, cy] = spots[Math.floor(seed / 5) % spots.length]!;
  ctx.strokeStyle = g.fg;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 9;
  ctx.beginPath();
  const turns = 3.1;
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const a = 0.4 + t * turns * Math.PI * 2;
    const r = 6 + 168 * t;
    const x = cx! + Math.cos(a) * r;
    const y = cy! + Math.sin(a) * r;
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();

  // the wavy line across the wall
  ctx.strokeStyle = g.line;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-4, H * 0.64);
  ctx.bezierCurveTo(W * 0.15, H * 0.6, W * 0.28, H * 0.69, W * 0.44, H * 0.64);
  ctx.bezierCurveTo(W * 0.6, H * 0.59, W * 0.8, H * 0.6, W + 4, H * 0.65);
  ctx.stroke();

  // the small uli mark, top-left
  ctx.strokeStyle = g.fg;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(W * 0.12, H * 0.08, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = g.fg;
  ctx.beginPath();
  ctx.arc(W * 0.12, H * 0.08, 5, 0, Math.PI * 2);
  ctx.fill();

  // lettering, set from the foot upward
  const pad = W * 0.08;
  const serif = cssFont("--font-literata", "Georgia, serif");
  const sans = cssFont("--font-bricolage", "system-ui, sans-serif");
  let size = 58;
  ctx.font = `600 ${size}px ${serif}`;
  let lines = wrap(ctx, title, W - pad * 2);
  while (lines.length > 3 && size > 34) {
    size -= 6;
    ctx.font = `600 ${size}px ${serif}`;
    lines = wrap(ctx, title, W - pad * 2);
  }
  let y = H - pad;
  if (author) {
    ctx.font = `500 24px ${sans}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(author, pad, y);
    ctx.globalAlpha = 1;
    y -= 40;
  }
  ctx.font = `600 ${size}px ${serif}`;
  ctx.fillStyle = g.fg;
  for (let i = lines.length - 1; i >= 0; i--) {
    ctx.fillText(lines[i]!, pad, y);
    y -= size * 1.06;
  }
}

export function makeCoverTexture({
  slug,
  title,
  author,
  coverUrl,
}: {
  slug: string;
  title: string;
  author?: string;
  coverUrl?: string | null;
}) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;

  let artLoaded = false;
  const redraw = () => {
    if (artLoaded) return;
    paint(ctx, slug, title, author);
    texture.needsUpdate = true;
  };
  redraw();

  // Igbo dotted vowels live in a separate font subset; wait for it before lettering.
  const serif = cssFont("--font-literata", "Georgia, serif");
  document.fonts?.load(`600 40px ${serif}`, title).then(redraw, () => {});

  if (coverUrl) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      // object-fit: cover
      const scale = Math.max(W / img.width, H / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      texture.needsUpdate = true;
      artLoaded = true; // art is final; stop font redraws from painting over it
    };
    img.src = coverUrl;
  }

  return texture;
}

/** Page edges: cream with fine lines, shared by every book. */
export function makePagesTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ece4cf";
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = "rgba(90, 70, 50, 0.25)";
  ctx.lineWidth = 1;
  for (let x = 2; x < 64; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 64);
    ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
