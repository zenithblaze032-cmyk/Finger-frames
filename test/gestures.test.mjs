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
    [1700, 610],
  ]) {
    events.push(...g.update([hand("L", { x, ratio: 0.3 })], t, { width: WIDTH }));
  }
  events.push(...g.update([hand("L", { x: 610 })], 1800, { width: WIDTH }));
  check("long pinch cycles once on release", count(events, "cycle") === 1, JSON.stringify(events));
}

{
  const g = createGestures();
  const ev1 = g.update([hand("L", { fist: true })], 0, { width: WIDTH });
  const ev2 = g.update([hand("L", {})], 100, { width: WIDTH });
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
