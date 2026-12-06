export const EFFECTS = [
  { id: "vaporwave", name: "Vaporwave", draw: drawVaporwave },
  { id: "xray", name: "X-Ray", draw: drawXRay },
  { id: "pixel", name: "Pixel", draw: drawPixel },
  { id: "thermal", name: "Thermal", draw: drawThermal },
  { id: "glitch", name: "Glitch", draw: drawGlitch },
  { id: "halftone", name: "Halftone", draw: drawHalftone },
  { id: "sketch", name: "Sketch", draw: drawSketch },
  { id: "neon", name: "Neon", draw: drawNeon },
];

const buffers = new Map();

export function getBuffer(key, w, h) {
  let entry = buffers.get(key);
  if (!entry) {
    const canvas = document.createElement("canvas");
    entry = { canvas, ctx: canvas.getContext("2d") };
    buffers.set(key, entry);
  }
  if (entry.canvas.width !== w || entry.canvas.height !== h) {
    entry.canvas.width = w;
    entry.canvas.height = h;
  }
  return entry;
}

export function drawVideo(ctx, video, w, h, mirrored) {
  if (mirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
}

export function drawSheen(ctx, w, h, t) {
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  const sheen = ctx.createLinearGradient(
    0, h / 2 + Math.sin(t * 0.5) * h * 0.5,
    w, h / 2 + Math.cos(t * 0.4) * h * 0.5
  );
  sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.12)");
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawVaporwave({ ctx, w, h, t, video, mirrored }) {
  ctx.save();
  ctx.filter = "saturate(1.7) contrast(1.08) hue-rotate(95deg)";
  drawVideo(ctx, video, w, h, mirrored);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  const shift = (t * 40) % 360;
  const g = ctx.createLinearGradient(0, 0, w, h);
  for (let i = 0; i <= 3; i++) {
    g.addColorStop(i / 3, `hsl(${(shift + i * 100) % 360} 100% 62%)`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawXRay({ ctx, w, h, t, video, mirrored }) {
  ctx.save();
  ctx.filter = "invert(1) contrast(1.3)";
  drawVideo(ctx, video, w, h, mirrored);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "hue";
  const g = "createConicGradient" in ctx
    ? ctx.createConicGradient(t * 0.5, w / 2, h / 2)
    : ctx.createLinearGradient(0, 0, w, h);
  for (let i = 0; i <= 6; i++) {
    g.addColorStop(i / 6, `hsl(${(i * 60 + t * 70) % 360} 100% 50%)`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawPixel({ ctx, w, h, t, video, mirrored, getBuffer }) {
  const px = 10;
  const sw = Math.max(1, Math.round(w / px));
  const sh = Math.max(1, Math.round(h / px));
  const { canvas: buf, ctx: bctx } = getBuffer("pixel", sw, sh);

  bctx.save();
  if (mirrored) {
    bctx.translate(sw, 0);
    bctx.scale(-1, 1);
  }
  bctx.drawImage(video, 0, 0, sw, sh);
  bctx.restore();

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, w, h);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  const shift = (t * 30) % 360;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, `hsl(${shift} 100% 65%)`);
  g.addColorStop(1, `hsl(${(shift + 140) % 360} 100% 55%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawThermal({ ctx, w, h, video, mirrored }) {
  ctx.save();
  ctx.filter = "grayscale(1) contrast(1.35) brightness(1.1)";
  drawVideo(ctx, video, w, h, mirrored);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "color";
  const g = ctx.createRadialGradient(
    w / 2, h / 2, 0,
    w / 2, h / 2, Math.max(w, h) * 0.75
  );
  g.addColorStop(0, "hsl(55 100% 60%)");
  g.addColorStop(0.35, "hsl(28 100% 52%)");
  g.addColorStop(0.65, "hsl(0 100% 45%)");
  g.addColorStop(1, "hsl(275 90% 30%)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function sobelAlpha(lw, lh, data, strength = 0.9) {
  const gray = new Float32Array(lw * lh);
  for (let i = 0; i < lw * lh; i++) {
    const j = i * 4;
    gray[i] = data[j] * 0.299 + data[j + 1] * 0.587 + data[j + 2] * 0.114;
  }
  const alpha = new Uint8ClampedArray(lw * lh);
  for (let y = 1; y < lh - 1; y++) {
    for (let x = 1; x < lw - 1; x++) {
      const i = y * lw + x;
      const tl = gray[i - lw - 1], tc = gray[i - lw], tr = gray[i - lw + 1];
      const ml = gray[i - 1], mr = gray[i + 1];
      const bl = gray[i + lw - 1], bc = gray[i + lw], br = gray[i + lw + 1];
      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      alpha[i] = Math.min(255, Math.hypot(gx, gy) * strength);
    }
  }
  return alpha;
}

function drawGlitch({ ctx, w, h, t, video, mirrored, scale, getBuffer }) {
  const src = getBuffer("glitchSrc", w, h);
  src.ctx.clearRect(0, 0, w, h);
  src.ctx.save();
  drawVideo(src.ctx, video, w, h, mirrored);
  src.ctx.restore();

  ctx.drawImage(src.canvas, 0, 0);

  const sliceH = Math.max(6, Math.round(14 * scale));
  for (let y = 0; y < h; y += sliceH) {
    if (Math.random() > 0.28) continue;
    const shift = (Math.random() - 0.5) * 60 * scale;
    ctx.drawImage(src.canvas, 0, y, w, sliceH, shift, y, w, sliceH);
  }

  const red = getBuffer("glitchRed", w, h);
  const cyan = getBuffer("glitchCyan", w, h);
  for (const [buf, tint] of [[red, "#ff0000"], [cyan, "#00ffff"]]) {
    buf.ctx.globalCompositeOperation = "source-over";
    buf.ctx.clearRect(0, 0, w, h);
    buf.ctx.drawImage(src.canvas, 0, 0);
    buf.ctx.globalCompositeOperation = "multiply";
    buf.ctx.fillStyle = tint;
    buf.ctx.fillRect(0, 0, w, h);
    buf.ctx.globalCompositeOperation = "source-over";
  }
  const off = Math.round(4 * scale + Math.sin(t * 9) * 2);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.drawImage(red.canvas, -off, 0);
  ctx.drawImage(cyan.canvas, off, 0);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  const gap = Math.max(2, Math.round(3 * scale));
  for (let y = 0; y < h; y += gap) ctx.fillRect(0, y, w, 1);
  ctx.restore();

  const n = Math.round(120 * scale);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.35})`;
    ctx.fillRect(
      Math.random() * w,
      Math.random() * h,
      Math.random() * 8 * scale + 1,
      Math.random() * 3 * scale + 1
    );
  }

  const bandY = ((t * 90) % (h + 80)) - 40;
  const band = ctx.createLinearGradient(0, bandY - 20, 0, bandY + 20);
  band.addColorStop(0, "rgba(255, 255, 255, 0)");
  band.addColorStop(0.5, "rgba(255, 255, 255, 0.12)");
  band.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = band;
  ctx.fillRect(0, bandY - 20, w, 40);
}

function drawHalftone({ ctx, w, h, t, video, mirrored, scale, getBuffer }) {
  const lw = 320;
  const lh = Math.max(1, Math.round((lw * h) / w));
  const low = getBuffer("halftone", lw, lh);
  low.ctx.clearRect(0, 0, lw, lh);
  low.ctx.save();
  drawVideo(low.ctx, video, lw, lh, mirrored);
  low.ctx.restore();
  const data = low.ctx.getImageData(0, 0, lw, lh).data;

  ctx.fillStyle = `hsl(${(t * 8) % 360} 45% 94%)`;
  ctx.fillRect(0, 0, w, h);

  low.ctx.clearRect(0, 0, lw, lh);
  const step = Math.max(3, Math.round(4 / scale));
  low.ctx.fillStyle = `hsl(${(200 + t * 20) % 360} 70% 18%)`;
  for (let y = 0; y < lh; y += step) {
    for (let x = 0; x < lw; x += step) {
      const i = (y * lw + x) * 4;
      const lum =
        (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255;
      const r = Math.pow(1 - lum, 0.65) * step * 0.8;
      if (r < 0.3) continue;
      low.ctx.beginPath();
      low.ctx.arc(x + step / 2, y + step / 2, r, 0, Math.PI * 2);
      low.ctx.fill();
    }
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(low.canvas, 0, 0, w, h);

  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, `hsl(${(t * 30) % 360} 90% 85%)`);
  g.addColorStop(1, `hsl(${(t * 30 + 120) % 360} 90% 85%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawSketch({ ctx, w, h, t, video, mirrored, getBuffer }) {
  const lw = 320;
  const lh = Math.max(1, Math.round((lw * h) / w));
  const low = getBuffer("sketch", lw, lh);
  low.ctx.clearRect(0, 0, lw, lh);
  low.ctx.save();
  drawVideo(low.ctx, video, lw, lh, mirrored);
  low.ctx.restore();
  const data = low.ctx.getImageData(0, 0, lw, lh).data;
  const alpha = sobelAlpha(lw, lh, data, 1.8);

  ctx.fillStyle = "#f7f4ec";
  ctx.fillRect(0, 0, w, h);

  const out = low.ctx.createImageData(lw, lh);
  for (let i = 0; i < lw * lh; i++) {
    const j = i * 4;
    out.data[j] = 42;
    out.data[j + 1] = 52;
    out.data[j + 2] = 74;
    out.data[j + 3] = alpha[i];
  }
  low.ctx.clearRect(0, 0, lw, lh);
  low.ctx.putImageData(out, 0, 0);

  const jitter = Math.sin(t * 1.7) * 1.5;
  ctx.drawImage(low.canvas, jitter, 0, w, h);
  ctx.globalAlpha = 0.35;
  ctx.drawImage(low.canvas, -jitter, 1, w, h);
  ctx.globalAlpha = 1;
}

function drawNeon({ ctx, w, h, t, video, mirrored, getBuffer }) {
  ctx.save();
  ctx.filter = "brightness(0.35) contrast(1.15) saturate(0.6)";
  drawVideo(ctx, video, w, h, mirrored);
  ctx.restore();
  ctx.fillStyle = "rgba(2, 8, 20, 0.45)";
  ctx.fillRect(0, 0, w, h);

  const lw = 320;
  const lh = Math.max(1, Math.round((lw * h) / w));
  const low = getBuffer("neon", lw, lh);
  low.ctx.clearRect(0, 0, lw, lh);
  low.ctx.save();
  drawVideo(low.ctx, video, lw, lh, mirrored);
  low.ctx.restore();
  const data = low.ctx.getImageData(0, 0, lw, lh).data;
  const alpha = sobelAlpha(lw, lh, data, 1.6);

  const out = low.ctx.createImageData(lw, lh);
  for (let i = 0; i < lw * lh; i++) {
    const j = i * 4;
    out.data[j] = 255;
    out.data[j + 1] = 255;
    out.data[j + 2] = 255;
    out.data[j + 3] = alpha[i];
  }
  low.ctx.clearRect(0, 0, lw, lh);
  low.ctx.putImageData(out, 0, 0);

  const tint = getBuffer("neonTint", lw, lh);
  tint.ctx.globalCompositeOperation = "source-over";
  tint.ctx.clearRect(0, 0, lw, lh);
  tint.ctx.drawImage(low.canvas, 0, 0);
  tint.ctx.globalCompositeOperation = "source-in";
  const tg = tint.ctx.createLinearGradient(0, 0, lw, lh);
  tg.addColorStop(0, "#00f0ff");
  tg.addColorStop(1, "#ff00e0");
  tint.ctx.fillStyle = tg;
  tint.ctx.fillRect(0, 0, lw, lh);
  tint.ctx.globalCompositeOperation = "source-over";

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.shadowColor = "rgba(0, 240, 255, 0.8)";
  ctx.shadowBlur = 18;
  ctx.drawImage(tint.canvas, 0, 0, w, h);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(0, 240, 255, 0.14)";
  ctx.lineWidth = 1;
  const gap = 48;
  const off = (t * 30) % gap;
  ctx.beginPath();
  for (let y = -gap + off; y < h; y += gap) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  for (let x = -gap + off; x < w; x += gap) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  ctx.stroke();
  ctx.restore();

  const scanY = ((t * 120) % (h + 60)) - 30;
  const sg = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
  sg.addColorStop(0, "rgba(0, 240, 255, 0)");
  sg.addColorStop(0.5, "rgba(0, 240, 255, 0.22)");
  sg.addColorStop(1, "rgba(0, 240, 255, 0)");
  ctx.fillStyle = sg;
  ctx.fillRect(0, scanY - 24, w, 48);
}
