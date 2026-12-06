import {
  HandLandmarker,
  FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/vision_bundle.mjs";
import { EFFECTS, getBuffer, drawVideo, drawSheen, resetBuffers } from "./effects.js";
import { createGestures } from "./gestures.js";

const video = document.getElementById("cam");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");
const hint = document.getElementById("hint");
const effectName = document.getElementById("effect-name");
const carousel = document.getElementById("carousel");
const stage = document.getElementById("stage");
const fpsEl = document.getElementById("fps");
const recBadge = document.getElementById("rec-badge");
const btnShot = document.getElementById("btn-shot");
const btnRec = document.getElementById("btn-rec");
const btnFs = document.getElementById("btn-fs");
const btnSettings = document.getElementById("btn-settings");
const settingsPanel = document.getElementById("settings-panel");
const settingsClose = document.getElementById("settings-close");
const setSmooth = document.getElementById("set-smoothing");
const setPinch = document.getElementById("set-pinch");
const setScale = document.getElementById("set-scale");
const setTransition = document.getElementById("set-transition");
const setFps = document.getElementById("set-fps");
const valSmooth = document.getElementById("val-smoothing");
const valPinch = document.getElementById("val-pinch");
const valScale = document.getElementById("val-scale");
const valTransition = document.getElementById("val-transition");

const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const TIP_INDICES = [THUMB_TIP, INDEX_TIP];
const LOST_GRACE_MS = 400;
const PINCH_OFF_GAP = 0.15;
const SETTINGS_KEY = "finger-frame-settings";
const SETTINGS_DEFAULTS = {
  smoothing: 0.04,
  pinch: 0.4,
  scale: 1,
  transitionMs: 300,
  showFps: false,
};

const settings = loadSettings();
const params = { scale: settings.scale, phase: 0, speed: 1 };
const gestures = createGestures();

let landmarker = null;
let lastVideoTime = -1;
let useVideoFrameCallback = false;
let transitionMs = settings.transitionMs;
let recorder = null;
let recording = false;
let recChunks = [];
let fpsFrames = 0;
let fpsSince = 0;
const mirrored = true;
let effect = 0;
let quadAlpha = 0;
let targetAlpha = 0;
let demo = false;
let lostSince = 0;
let lastStamp = 0;
let animTime = 0;
let lastTick = 0;
const slots = [null, null, null, null];
let lastQuad = null;
let transition = null;
const fxA = document.createElement("canvas");
const fxB = document.createElement("canvas");
const recCanvas = document.createElement("canvas");
const recCtx = recCanvas.getContext("2d");

function setHint(text) {
  hint.textContent = text;
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return { ...SETTINGS_DEFAULTS, ...saved };
  } catch {
    return { ...SETTINGS_DEFAULTS };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

function syncSettingInputs() {
  setSmooth.value = String(settings.smoothing);
  setPinch.value = String(settings.pinch);
  setScale.value = String(settings.scale);
  setTransition.value = String(settings.transitionMs);
  setFps.checked = !!settings.showFps;
  valSmooth.textContent = Number(settings.smoothing).toFixed(3);
  valPinch.textContent = Number(settings.pinch).toFixed(2);
  valScale.textContent = Number(settings.scale).toFixed(2);
  valTransition.textContent = String(settings.transitionMs);
}

function applySettings() {
  params.scale = Number(settings.scale);
  transitionMs = Number(settings.transitionMs);
  gestures.configure({
    pinchOn: Number(settings.pinch),
    pinchOff: Number(settings.pinch) + PINCH_OFF_GAP,
  });
  fpsEl.hidden = !settings.showFps;
  syncSettingInputs();
}

function commitSettings() {
  saveSettings();
  applySettings();
}

async function init() {
  applySettings();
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

  if (typeof video.requestVideoFrameCallback === "function") {
    try {
      video.requestVideoFrameCallback(onVideoFrame);
      useVideoFrameCallback = true;
    } catch {}
  }

  video.classList.toggle("mirrored", mirrored);
  video.addEventListener("resize", syncCanvasSize);
  syncCanvasSize();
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

  setHint(HINT_TEXT);
  requestAnimationFrame(loop);
}

function onVideoFrame(now, metadata) {
  try {
    if (landmarker && video.readyState >= 2) {
      lastVideoTime = metadata?.mediaTime ?? lastVideoTime;
      updatePoints(landmarker.detectForVideo(video, now), now);
    }
  } finally {
    try {
      video.requestVideoFrameCallback(onVideoFrame);
    } catch {
      useVideoFrameCallback = false;
    }
  }
}

function syncCanvasSize() {
  if (!video.videoWidth || !video.videoHeight) return;
  if (canvas.width === video.videoWidth && canvas.height === video.videoHeight) return;
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  slots.fill(null);
  lastQuad = null;
}

function layout() {
  const ar = video.videoWidth / video.videoHeight || 16 / 9;
  const w = Math.min(window.innerWidth, window.innerHeight * ar);
  stage.style.width = `${w}px`;
  stage.style.height = `${w / ar}px`;
}

const HINT_TEXT =
  "Show both hands · pinch on the left for previous, right for next";

function loop(now) {
  const dt = lastTick ? Math.min(now - lastTick, 100) : 16.7;
  lastTick = now;
  animTime += dt / 1000;

  fpsFrames++;
  if (!fpsSince) fpsSince = now;
  if (now - fpsSince >= 500) {
    fpsEl.textContent = `${Math.round((fpsFrames * 1000) / (now - fpsSince))} fps`;
    fpsFrames = 0;
    fpsSince = now;
  }

  if (video.readyState >= 2 && landmarker) {
    if (!useVideoFrameCallback && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const result = landmarker.detectForVideo(video, now);
      updatePoints(result, now);
    }
    draw(animTime);
    if (recording) compositeFrame();
  }
  requestAnimationFrame(loop);
}

function updatePoints(result, now) {
  if (demo) return;
  const dt = lastStamp ? Math.min(now - lastStamp, 100) : 16.7;
  lastStamp = now;

  const raw = [];
  const hands = result.landmarks || [];
  const gestureHands = [];
  for (let h = 0; h < hands.length; h++) {
    const hand = hands[h];
    gestureHands.push({
      key: handKey(result, h),
      points: toCanvasPoints(hand),
      world: result.worldLandmarks?.[h],
    });
    for (const idx of TIP_INDICES) {
      const lm = hand[idx];
      if (!lm) continue;
      raw.push({
        x: (mirrored ? 1 - lm.x : lm.x) * canvas.width,
        y: lm.y * canvas.height,
      });
    }
  }

  applyGestureEvents(gestures.update(gestureHands, now, { width: canvas.width }));

  if (raw.length === 4) {
    lostSince = 0;
    targetAlpha = 1;
    const alpha = 1 - Math.pow(1 - Number(settings.smoothing), dt);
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
    setHint(HINT_TEXT);
  }
}

function handKey(result, i) {
  const handedness = result.handednesses || result.handedness;
  const label = handedness?.[i]?.[0]?.categoryName;
  return label || `hand-${i}`;
}

function toCanvasPoints(hand) {
  return hand.map((lm) => ({
    x: (mirrored ? 1 - lm.x : lm.x) * canvas.width,
    y: lm.y * canvas.height,
  }));
}

function applyGestureEvents(events) {
  for (const e of events) {
    if (e.type === "cycle") cycleEffect(e.dir ?? 1);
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
  if (transition) drawTransition(t);
  else drawEffect(t);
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
  EFFECTS[effect].draw({
    ctx,
    w,
    h,
    t,
    scale: params.scale,
    phase: params.phase,
    video,
    mirrored,
    getBuffer,
  });
  drawSheen(ctx, w, h, t);
}

function drawTransition(t) {
  const w = canvas.width;
  const h = canvas.height;
  const raw = transitionMs
    ? Math.min(1, (performance.now() - transition.start) / transitionMs)
    : 1;
  const p = raw * raw * (3 - 2 * raw);

  if (!transition.snap || fxA.width !== w || fxA.height !== h) {
    renderEffect(transition.from, prepareCanvas(fxA, w, h), w, h, t);
    transition.snap = true;
  }
  renderEffect(effect, prepareCanvas(fxB, w, h), w, h, t);

  ctx.globalAlpha = quadAlpha * (1 - p);
  ctx.drawImage(fxA, 0, 0);
  ctx.globalAlpha = quadAlpha * p;
  ctx.drawImage(fxB, 0, 0);
  ctx.globalAlpha = quadAlpha;
  drawSheen(ctx, w, h, t);

  if (raw >= 1) transition = null;
}

function prepareCanvas(c, w, h) {
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c.getContext("2d");
}

function renderEffect(idx, target, w, h, t) {
  target.save();
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.globalAlpha = 1;
  target.globalCompositeOperation = "source-over";
  target.filter = "none";
  target.clearRect(0, 0, w, h);
  EFFECTS[idx].draw({
    ctx: target,
    w,
    h,
    t,
    scale: params.scale,
    phase: params.phase,
    video,
    mirrored,
    getBuffer,
  });
  target.restore();
}

function cycleEffect(dir = 1) {
  selectEffect((effect + dir + EFFECTS.length) % EFFECTS.length);
}

function selectEffect(i) {
  if (i === effect) return;
  transition = { from: effect, start: performance.now() };
  effect = i;
  resetBuffers();
  updateHud();
}

function buildCarousel() {
  EFFECTS.forEach((fx, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "carousel-dot";
    dot.title = fx.name;
    dot.setAttribute("aria-label", `Select ${fx.name}`);
    dot.addEventListener("click", () => selectEffect(i));
    carousel.appendChild(dot);
  });
}

function updateHud() {
  effectName.textContent = EFFECTS[effect].name;
  [...carousel.children].forEach((dot, i) => {
    dot.classList.toggle("active", i === effect);
  });
}

function compositeFrame() {
  const w = canvas.width;
  const h = canvas.height;
  if (recCanvas.width !== w || recCanvas.height !== h) {
    recCanvas.width = w;
    recCanvas.height = h;
  }
  recCtx.save();
  recCtx.setTransform(1, 0, 0, 1, 0, 0);
  recCtx.globalAlpha = 1;
  recCtx.globalCompositeOperation = "source-over";
  recCtx.clearRect(0, 0, w, h);
  drawVideo(recCtx, video, w, h, mirrored);
  recCtx.drawImage(canvas, 0, 0);
  recCtx.restore();
  return recCanvas;
}

function takeScreenshot() {
  if (video.readyState < 2) return;
  const link = document.createElement("a");
  link.download = `finger-frame-${Date.now()}.png`;
  link.href = compositeFrame().toDataURL("image/png");
  link.click();
}

function toggleRecording() {
  if (recording) {
    recorder?.stop();
    return;
  }
  if (typeof MediaRecorder === "undefined" || !recCanvas.captureStream) {
    setHint("Recording is not supported in this browser");
    return;
  }
  const stream = recCanvas.captureStream(30);
  const types = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  const mime = types.find((t) => MediaRecorder.isTypeSupported?.(t)) || "";
  try {
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  } catch {
    setHint("Recording could not start");
    return;
  }
  recChunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) recChunks.push(e.data);
  };
  recorder.onstop = () => {
    const blob = new Blob(recChunks, { type: mime || "video/webm" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `finger-frame-${Date.now()}.webm`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    stream.getTracks().forEach((track) => track.stop());
    recorder = null;
    recording = false;
    recBadge.hidden = true;
    btnRec.classList.remove("active");
  };
  recorder.start();
  recording = true;
  recBadge.hidden = false;
  btnRec.classList.add("active");
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else stage.requestFullscreen?.();
}

function toggleFps() {
  settings.showFps = !settings.showFps;
  commitSettings();
}

function toggleSettings(force) {
  const show = force ?? settingsPanel.hidden;
  settingsPanel.hidden = !show;
  btnSettings.classList.toggle("active", show);
}

window.addEventListener("keydown", (e) => {
  const tag = e.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;

  const key = e.key;
  if (key >= "0" && key <= "9") {
    selectEffect(key === "0" ? 9 : Number(key) - 1);
    e.preventDefault();
    return;
  }

  switch (key.toLowerCase()) {
    case "g":
      cycleEffect();
      break;
    case "[":
    case "arrowleft":
      cycleEffect(-1);
      break;
    case "]":
    case "arrowright":
      cycleEffect(1);
      break;
    case "s":
      takeScreenshot();
      break;
    case "r":
      toggleRecording();
      break;
    case "f":
      toggleFullscreen();
      break;
    case "i":
      toggleFps();
      break;
    case "p":
      toggleSettings();
      break;
    case "escape":
      toggleSettings(false);
      break;
    default:
      return;
  }
  e.preventDefault();
});

btnShot.addEventListener("click", takeScreenshot);
btnRec.addEventListener("click", toggleRecording);
btnFs.addEventListener("click", toggleFullscreen);
btnSettings.addEventListener("click", () => toggleSettings());
settingsClose.addEventListener("click", () => toggleSettings(false));
setSmooth.addEventListener("input", () => {
  settings.smoothing = Number(setSmooth.value);
  commitSettings();
});
setPinch.addEventListener("input", () => {
  settings.pinch = Number(setPinch.value);
  commitSettings();
});
setScale.addEventListener("input", () => {
  settings.scale = Number(setScale.value);
  commitSettings();
});
setTransition.addEventListener("input", () => {
  settings.transitionMs = Number(setTransition.value);
  commitSettings();
});
setFps.addEventListener("change", () => {
  settings.showFps = setFps.checked;
  commitSettings();
});

function applyEffectParam() {
  const fx = new URLSearchParams(location.search).get("effect");
  if (fx == null) return;
  const want = fx.toLowerCase();
  const idx = EFFECTS.findIndex(
    (e) => e.id.toLowerCase() === want || e.name.toLowerCase() === want
  );
  if (idx >= 0) effect = idx;
}

buildCarousel();
applyEffectParam();
updateHud();
init();
