import {
  HandLandmarker,
  FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/vision_bundle.mjs";

const video = document.getElementById("cam");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");
const hint = document.getElementById("hint");
const effectName = document.getElementById("effect-name");
const stage = document.getElementById("stage");

const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const TIP_INDICES = [THUMB_TIP, INDEX_TIP];
const SMOOTHING_PER_MS = 0.04;
const LOST_GRACE_MS = 400;
const PINCH_ON = 0.4;
const PINCH_OFF = 0.55;
const DOUBLE_TAP_MS = 500;
const EFFECTS = ["Vaporwave", "X-Ray", "Pixel", "Thermal"];

const buffer = document.createElement("canvas");
const bctx = buffer.getContext("2d");

let landmarker = null;
let lastVideoTime = -1;
const mirrored = true;
let effect = 0;
let quadAlpha = 0;
let targetAlpha = 0;
let demo = false;
let lostSince = 0;
let lastStamp = 0;
const slots = [null, null, null, null];
const pinchStates = new Map();
let lastEffectToggle = -Infinity;
let lastQuad = null;

function setHint(text) {
  hint.textContent = text;
}

async function init() {
  try {
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
    const options = {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 2,
    };
    try {
      landmarker = await HandLandmarker.createFromOptions(vision, options);
    } catch {
      options.baseOptions.delegate = "CPU";
      landmarker = await HandLandmarker.createFromOptions(vision, options);
    }
  } catch (err) {
    setHint("Could not load hand tracking: " + err.message);
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    setHint("Camera unavailable: " + err.message);
    return;
  }

  video.classList.toggle("mirrored", mirrored);
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  layout();
  window.addEventListener("resize", layout);

  if (new URLSearchParams(location.search).has("demo")) {
    demo = true;
    [[0.32, 0.36], [0.68, 0.3], [0.72, 0.68], [0.28, 0.64]].forEach(([x, y], i) => {
      slots[i] = { x: x * canvas.width, y: y * canvas.height };
    });
    lastQuad = slots.map((s) => ({ ...s }));
    targetAlpha = 1;
  }

  setHint("Show both hands · thumb + index of each · pinch twice to switch effect");
  requestAnimationFrame(loop);
}

function layout() {
  const ar = video.videoWidth / video.videoHeight || 16 / 9;
  const w = Math.min(window.innerWidth, window.innerHeight * ar);
  stage.style.width = `${w}px`;
  stage.style.height = `${w / ar}px`;
}

function loop(now) {
  if (video.readyState >= 2 && landmarker) {
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const result = landmarker.detectForVideo(video, now);
      updatePoints(result, now);
    }
    draw(now / 1000);
  }
  requestAnimationFrame(loop);
}

function updatePoints(result, now) {
  if (demo) return;
  const dt = lastStamp ? Math.min(now - lastStamp, 100) : 16.7;
  lastStamp = now;

  const raw = [];
  const hands = result.landmarks || [];
  for (let h = 0; h < hands.length; h++) {
    const hand = hands[h];
    detectPinch(result.worldLandmarks?.[h] || hand, handKey(result, h), now);
    for (const idx of TIP_INDICES) {
      const lm = hand[idx];
      if (!lm) continue;
      raw.push({
        x: (mirrored ? 1 - lm.x : lm.x) * canvas.width,
        y: lm.y * canvas.height,
      });
    }
  }

  if (raw.length === 4) {
    lostSince = 0;
    targetAlpha = 1;
    const alpha = 1 - Math.pow(1 - SMOOTHING_PER_MS, dt);
    const ordered = matchSlots(raw);
    ordered.forEach((p, i) => {
      const s = slots[i];
      if (!s) {
        slots[i] = { x: p.x, y: p.y };
      } else {
        s.x += (p.x - s.x) * alpha;
        s.y += (p.y - s.y) * alpha;
      }
    });
    lastQuad = slots.map((s) => ({ x: s.x, y: s.y }));
    return;
  }

  if (!lostSince) lostSince = now;
  if (now - lostSince > LOST_GRACE_MS) {
    targetAlpha = 0;
    slots.fill(null);
    lastQuad = null;
    lostSince = 0;
    setHint("Show both hands · thumb + index of each · pinch twice to switch effect");
  }
}

function handKey(result, i) {
  const handedness = result.handednesses || result.handedness;
  const label = handedness?.[i]?.[0]?.categoryName;
  return label || `hand-${i}`;
}

function detectPinch(hand, key, now) {
  const thumb = hand[THUMB_TIP];
  const index = hand[INDEX_TIP];
  const wrist = hand[WRIST];
  const mcp = hand[MIDDLE_MCP];
  if (!thumb || !index || !wrist || !mcp) return;

  const palm = Math.hypot(wrist.x - mcp.x, wrist.y - mcp.y) || 1e-6;
  const ratio = Math.hypot(thumb.x - index.x, thumb.y - index.y) / palm;

  let state = pinchStates.get(key);
  if (!state) {
    state = { pinched: false, lastTap: -Infinity };
    pinchStates.set(key, state);
  }

  if (!state.pinched && ratio < PINCH_ON) {
    state.pinched = true;
    if (now - state.lastTap < DOUBLE_TAP_MS && now - lastEffectToggle > DOUBLE_TAP_MS) {
      state.lastTap = 0;
      lastEffectToggle = now;
      cycleEffect();
    } else {
      state.lastTap = now;
    }
  } else if (state.pinched && ratio > PINCH_OFF) {
    state.pinched = false;
  }
}

function matchSlots(points) {
  const out = new Array(4);
  const usedPoints = new Set();

  slots.forEach((s, i) => {
    if (!s) return;
    let best = -1;
    let bestDist = Infinity;
    points.forEach((p, j) => {
      if (usedPoints.has(j)) return;
      const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = j;
      }
    });
    usedPoints.add(best);
    out[i] = points[best];
  });

  const remaining = points.filter((_, j) => !usedPoints.has(j));
  if (remaining.length) {
    const sorted = sortClockwise(remaining);
    let k = 0;
    slots.forEach((s, i) => {
      if (!s && k < sorted.length) out[i] = sorted[k++];
    });
  }
  return out;
}

function sortClockwise(points) {
  const cx = points.reduce((a, p) => a + p.x, 0) / points.length;
  const cy = points.reduce((a, p) => a + p.y, 0) / points.length;
  return [...points].sort(
    (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
  );
}

function draw(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  quadAlpha += (targetAlpha - quadAlpha) * 0.12;

  if (quadAlpha < 0.01) {
    hint.style.opacity = "1";
    return;
  }
  hint.style.opacity = String(Math.max(0, 1 - quadAlpha * 1.6));

  const source = slots.every(Boolean) ? slots : lastQuad;
  if (!source) return;
  const pts = sortClockwise(source);

  const path = new Path2D();
  path.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i].x, pts[i].y);
  path.closePath();

  ctx.save();
  ctx.globalAlpha = quadAlpha;
  ctx.clip(path);
  drawEffect(t);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = quadAlpha;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 3;
  ctx.shadowColor = "rgba(180, 120, 255, 0.9)";
  ctx.shadowBlur = 24;
  ctx.stroke(path);

  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 16;
    ctx.fill();
  }
  ctx.restore();
}

function drawEffect(t) {
  const w = canvas.width;
  const h = canvas.height;

  switch (effect) {
    case 0: {
      ctx.save();
      ctx.filter = "saturate(1.7) contrast(1.08) hue-rotate(95deg)";
      drawVideo(w, h);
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
      break;
    }
    case 1: {
      ctx.save();
      ctx.filter = "invert(1) contrast(1.3)";
      drawVideo(w, h);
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
      break;
    }
    case 2: {
      const px = 10;
      const sw = Math.max(1, Math.round(w / px));
      const sh = Math.max(1, Math.round(h / px));
      if (buffer.width !== sw || buffer.height !== sh) {
        buffer.width = sw;
        buffer.height = sh;
      }
      bctx.save();
      if (mirrored) {
        bctx.translate(sw, 0);
        bctx.scale(-1, 1);
      }
      bctx.drawImage(video, 0, 0, sw, sh);
      bctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buffer, 0, 0, w, h);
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
      break;
    }
    default: {
      ctx.save();
      ctx.filter = "grayscale(1) contrast(1.35) brightness(1.1)";
      drawVideo(w, h);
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
  }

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

function drawVideo(w, h) {
  if (mirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
}

function cycleEffect() {
  effect = (effect + 1) % EFFECTS.length;
  effectName.textContent = EFFECTS[effect];
}

window.addEventListener("keydown", (e) => {
  if (e.key === "g" || e.key === "G") cycleEffect();
});

init();
