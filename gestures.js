export const GESTURE_DEFAULTS = {
  pinchOn: 0.4,
  pinchOff: 0.55,
  spreadEase: 0.35,
  spreadMinStep: 0.005,
  spreadMin: 0.25,
  spreadMax: 4,
  clapNear: 0.22,
  clapFar: 0.3,
  clapWindowMs: 400,
  clapCooldownMs: 1200,
  clapSpeed: 0.5,
  clapSampleMs: 350,
  fistCurlRatio: 1.1,
};

const WRIST = 0;
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const CURL_PAIRS = [
  [8, 5],
  [12, 9],
  [16, 13],
  [20, 17],
];

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function createGestures(config = {}) {
  const cfg = { ...GESTURE_DEFAULTS, ...config };
  const hands = new Map();
  let spread = null;
  let clapArmed = false;
  let clapArmedAt = 0;
  let clapPrev = null;
  let clapCooldownUntil = 0;

  function handState(key) {
    let st = hands.get(key);
    if (!st) {
      st = { pinched: false, pinchStart: 0, pinchX: 0, fist: false };
      hands.set(key, st);
    }
    return st;
  }

  function reset() {
    spread = null;
    clapArmed = false;
    clapPrev = null;
  }

  function update(inputs, now, options = {}) {
    const width = options.width || 1000;
    const scale = options.scale ?? 1;
    const events = [];
    const seen = new Set();
    const active = [];

    for (const input of inputs) {
      const pts = input.points;
      if (!pts || pts.length < 21) continue;
      const st = handState(input.key);
      seen.add(input.key);

      const curled = CURL_PAIRS.reduce(
        (n, [tip, mcp]) =>
          n +
          (dist(pts[tip], pts[WRIST]) < dist(pts[mcp], pts[WRIST]) * cfg.fistCurlRatio
            ? 1
            : 0),
        0
      );
      if (!st.fist && curled >= 3) st.fist = true;
      else if (st.fist && curled <= 1) st.fist = false;

      const src = input.world || pts;
      const palm = dist(src[WRIST], src[MIDDLE_MCP]) || 1e-6;
      const ratio = dist(src[THUMB_TIP], src[INDEX_TIP]) / palm;
      active.push({
        key: input.key,
        st,
        ratio,
        palmX: (pts[WRIST].x + pts[MIDDLE_MCP].x) / 2,
        palmY: (pts[WRIST].y + pts[MIDDLE_MCP].y) / 2,
      });
    }

    for (const [key, st] of hands) {
      if (seen.has(key)) continue;
      st.pinched = false;
      st.fist = false;
    }

    for (const hand of active) {
      const st = hand.st;
      if (st.fist) {
        st.pinched = false;
        continue;
      }
      if (!st.pinched && hand.ratio < cfg.pinchOn) {
        st.pinched = true;
        st.pinchStart = now;
        st.pinchX = hand.palmX;
      } else if (st.pinched && hand.ratio > cfg.pinchOff) {
        st.pinched = false;
        const dir = st.pinchX < width / 2 ? -1 : 1;
        if (!events.some((e) => e.type === "cycle")) events.push({ type: "cycle", dir });
      }
    }

    const open = active.filter((hand) => !hand.st.fist && !hand.st.pinched);

    if (open.length >= 2) {
      const [a, b] = open;
      const d = Math.hypot(a.palmX - b.palmX, a.palmY - b.palmY);
      const ids = [a.key, b.key].sort().join("|");
      if (!spread || spread.ids !== ids) {
        spread = { ids, d, value: scale };
      } else {
        const smooth = spread.d + (d - spread.d) * cfg.spreadEase;
        const ratio = smooth / Math.max(spread.d, 1e-6);
        if (Math.abs(ratio - 1) >= cfg.spreadMinStep) {
          const next = clamp(spread.value * ratio, cfg.spreadMin, cfg.spreadMax);
          if (next !== spread.value) {
            spread.value = next;
            spread.d = smooth;
          }
        }
        events.push({ type: "spread", scale: spread.value });
      }
    } else {
      spread = null;
    }

    if (open.length >= 2) {
      const [a, b] = open;
      const d = Math.hypot(a.palmX - b.palmX, a.palmY - b.palmY);
      let approaching = false;
      if (clapPrev && now > clapPrev.t && now - clapPrev.t <= cfg.clapSampleMs) {
        approaching = (clapPrev.d - d) / (now - clapPrev.t) > cfg.clapSpeed;
      }
      if (d > cfg.clapFar * width) {
        clapArmed = true;
        clapArmedAt = now;
      }
      if (
        clapArmed &&
        d < cfg.clapNear * width &&
        approaching &&
        now - clapArmedAt <= cfg.clapWindowMs &&
        now >= clapCooldownUntil
      ) {
        events.push({ type: "reset" });
        clapCooldownUntil = now + cfg.clapCooldownMs;
        reset();
      } else {
        clapPrev = { d, t: now };
      }
    } else {
      clapArmed = false;
      clapPrev = null;
    }

    return events;
  }

  return {
    update,
    reset,
  };
}
