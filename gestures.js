export const GESTURE_DEFAULTS = {
  pinchOn: 0.4,
  pinchOff: 0.55,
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

export function createGestures(config = {}) {
  const cfg = { ...GESTURE_DEFAULTS, ...config };
  const hands = new Map();

  function handState(key) {
    let st = hands.get(key);
    if (!st) {
      st = { pinched: false, pinchStart: 0, pinchX: 0, fist: false };
      hands.set(key, st);
    }
    return st;
  }

  function update(inputs, now, options = {}) {
    const width = options.width || 1000;
    const events = [];
    const seen = new Set();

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

      if (st.fist) {
        st.pinched = false;
        continue;
      }

      const src = input.world || pts;
      const palm = dist(src[WRIST], src[MIDDLE_MCP]) || 1e-6;
      const ratio = dist(src[THUMB_TIP], src[INDEX_TIP]) / palm;
      const palmX = (pts[WRIST].x + pts[MIDDLE_MCP].x) / 2;

      if (!st.pinched && ratio < cfg.pinchOn) {
        st.pinched = true;
        st.pinchStart = now;
        st.pinchX = palmX;
      } else if (st.pinched && ratio > cfg.pinchOff) {
        st.pinched = false;
        const dir = st.pinchX < width / 2 ? -1 : 1;
        if (!events.some((e) => e.type === "cycle")) events.push({ type: "cycle", dir });
      }
    }

    for (const [key, st] of hands) {
      if (seen.has(key)) continue;
      st.pinched = false;
      st.fist = false;
    }

    return events;
  }

  function configure(next = {}) {
    Object.assign(cfg, next);
  }

  return { update, configure };
}
