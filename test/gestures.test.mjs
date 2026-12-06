import { createGestures } from "../gestures.js";

const WIDTH = 1000;

function makeHand({ x = 500, y = 300, ratio = 0.8, fist = false } = {}) {
  const palm = 100;
  const pts = Array.from({ length: 21 }, () => ({ x, y }));
  pts[0] = { x: x - palm / 2, y };
  pts[9] = { x: x + palm / 2, y };
  pts[4] = { x: x - 10, y };
  pts[8] = { x: x - 10 + ratio * palm, y };
  const pairs = [
    [8, 5],
    [12, 9],
    [16, 13],
    [20, 17],
  ];
  pairs.forEach(([tip, mcp], i) => {
    const mx = x + palm / 2;
    const my = y + (i + 1) * 8;
    pts[mcp] = { x: mx, y: my };
    pts[tip] = fist ? { x, y: y + 6 } : { x: mx + palm * 0.5, y: my };
  });
  pts[8] = fist ? { x, y: y + 6 } : { x: x - 10 + ratio * palm, y };
  return pts;
}

const hand = (key, opts) => ({ key, points: makeHand(opts) });
const count = (events, type) => events.filter((e) => e.type === type).length;
const open = (lx, rx) => [hand("L", { x: lx }), hand("R", { x: rx })];

let passed = 0;
const failures = [];

function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    return;
  }
  failures.push(`${name}${detail ? ` (${detail})` : ""}`);
}

{
  const g = createGestures();
  const events = [];
  events.push(...g.update([hand("L", { x: 300 })], 0, { width: WIDTH }));
  events.push(...g.update([hand("L", { x: 300, ratio: 0.3 })], 100, { width: WIDTH }));
  events.push(...g.update([hand("L", { x: 300 })], 250, { width: WIDTH }));
  check("quick pinch cycles once", count(events, "cycle") === 1, JSON.stringify(events));
  check("pinch on the left goes back", events.find((e) => e.type === "cycle")?.dir === -1);
}

{
  const g = createGestures();
  const events = [];
  events.push(...g.update([hand("R", { x: 700 })], 0, { width: WIDTH }));
  events.push(...g.update([hand("R", { x: 700, ratio: 0.3 })], 100, { width: WIDTH }));
  events.push(...g.update([hand("R", { x: 700 })], 250, { width: WIDTH }));
  check("pinch on the right goes forward", events.find((e) => e.type === "cycle")?.dir === 1);
}

{
  const g = createGestures();
  const events = [];
  g.update([hand("L", { x: 300, ratio: 0.3 })], 1000, { width: WIDTH });
  for (const [t, x] of [
    [1200, 520],
    [1500, 550],
    [1600, 560],
    [1700, 610],
  ]) {
    events.push(...g.update([hand("L", { x, ratio: 0.3 })], t, { width: WIDTH }));
  }
  events.push(...g.update([hand("L", { x: 610 })], 1800, { width: WIDTH }));
  check("hold produces no tune events", count(events, "tune") === 0, JSON.stringify(events));
  check("hold still cycles on release", count(events, "cycle") === 1);
}

{
  const g = createGestures();
  g.update(open(300, 700), 0, { width: WIDTH, scale: 1 });
  const events = [];
  for (let i = 1; i <= 20; i++) {
    const half = 200 + i * 10;
    events.push(
      ...g.update(open(500 - half, 500 + half), i * 30, { width: WIDTH, scale: 1 })
    );
  }
  const spreads = events.filter((e) => e.type === "spread");
  check("open hands spread without pinching", spreads.length > 0);
  const last = spreads.at(-1)?.scale;
  check("spread zooms in", last > 1.8 && last <= 2.01, String(last));
  check("spread does not cycle", count(events, "cycle") === 0);
}

{
  const g = createGestures();
  g.update(open(450, 550), 0, { width: WIDTH, scale: 2 });
  let last = null;
  for (let i = 1; i <= 40; i++) {
    const half = 50 + i * 20;
    const ev = g.update(open(500 - half, 500 + half), i * 30, { width: WIDTH, scale: 2 });
    const s = ev.find((e) => e.type === "spread");
    if (s) last = s.scale;
  }
  check("spread clamps to 4", last === 4, String(last));
}

{
  const g = createGestures();
  g.update(open(100, 900), 0, { width: WIDTH, scale: 1 });
  const events = [];
  for (let i = 1; i <= 20; i++) {
    const half = 400 - i * 10;
    events.push(
      ...g.update(open(500 - half, 500 + half), i * 100, { width: WIDTH, scale: 1 })
    );
  }
  const last = events.filter((e) => e.type === "spread").at(-1)?.scale;
  check("spread zooms out", last < 0.6 && last > 0.4, String(last));
  check("slow zoom-out does not clap", count(events, "reset") === 0, JSON.stringify(events));
}

{
  const g = createGestures();
  g.update(open(200, 800), 0, { width: WIDTH });
  const ev = g.update(open(450, 550), 200, { width: WIDTH });
  check("clap resets", count(ev, "reset") === 1, JSON.stringify(ev));
  g.update(open(200, 800), 400, { width: WIDTH });
  const ev2 = g.update(open(450, 550), 600, { width: WIDTH });
  check("clap honors cooldown", count(ev2, "reset") === 0);
  g.update(open(200, 800), 1500, { width: WIDTH });
  const ev3 = g.update(open(450, 550), 1600, { width: WIDTH });
  check("clap fires after cooldown", count(ev3, "reset") === 1);
}

{
  const g = createGestures();
  const ev1 = g.update([hand("L", { fist: true })], 0, { width: WIDTH });
  const ev2 = g.update([hand("L", {})], 100, { width: WIDTH });
  check("no freeze events exist", count([...ev1, ...ev2], "freeze") === 0);
  check("fist does not cycle", count([...ev1, ...ev2], "cycle") === 0);
}

{
  const g = createGestures();
  const ev = [];
  ev.push(...g.update([hand("L", { ratio: 0.45 })], 0, { width: WIDTH }));
  ev.push(...g.update([hand("L", { ratio: 0.45 })], 50, { width: WIDTH }));
  ev.push(...g.update([hand("L", { ratio: 0.3 })], 100, { width: WIDTH }));
  ev.push(...g.update([hand("L", { ratio: 0.45 })], 150, { width: WIDTH }));
  ev.push(...g.update([hand("L", { ratio: 0.6 })], 300, { width: WIDTH }));
  check("pinch hysteresis cycles on release", count(ev, "cycle") === 1, JSON.stringify(ev));
}

console.log(`\n${passed} checks passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAIL ${f}`);
if (failures.length) process.exitCode = 1;
