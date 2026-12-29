import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./HomePage.css";

gsap.registerPlugin(ScrollTrigger);

const fx = (name) => `.twin_home_pg_fx_${name}`;

/* Clouds the camera flies through: heading (x, y), size, start offset, art. */
const PASSING_CLOUDS = [
  { x: -62, y: 10, size: 62, delay: 0, art: 0 },
  { x: 66, y: -16, size: 54, delay: -2.4, art: 1 },
  { x: -48, y: -26, size: 48, delay: -4.8, art: 2 },
  { x: 58, y: 26, size: 66, delay: -7.2, art: 0 },
  { x: -70, y: 30, size: 58, delay: -9.6, art: 1 },
];

const TICKS = Array.from({ length: 72 }, (_, i) => i);


const badges = [
  { label: "Money", x: -455, y: 20, text: "$$$" },
  { label: "Time", x: -300, y: 275, icon: <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 7.5v4.8l3 1.7" /> },
  { label: "Drone pilot skills", x: 300, y: 275, icon: <path d="M12 3.5a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM5 20v-3.5a4.5 4.5 0 0 1 4.5-4.5h5a4.5 4.5 0 0 1 4.5 4.5V20M8 15.5h8v4H8zM10.5 17.5h.01M13.5 17.5h.01" /> },
];

/* Bars stand on the simulation ring. x = centre, h = height, in ring units. */
const bars = [
  { x: -250, h: 120, tone: 1, lines: ["Savings"], icon: "M-6 -15h12l-4 7h-4zM-3 -8C-13 -2 -15 5 -13 10c2 5 24 5 26 0 2-5 0-12-10-18M4 0c-1-2-8-2-8 1 0 4 8 2 8 6 0 3-7 3-8 0M0 -4V10" },
  { x: 0, h: 195, tone: 2, lines: ["Resource", "utilisation"], icon: "M-8 -14a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM8 -14a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM-17 5c0-9 16-9 17-1 1-8 17-8 17 1M-7 11l5 5L8 7" },
  { x: 250, h: 290, tone: 3, lines: ["Faster to", "market"], icon: "M5 -12a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM5 -6V1l5 3M-19 -6h8M-21 0h8M-19 6h8" },
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/* Repeatable pseudo-random value for item i, so every loop is identical. */
const chance = (i, salt) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/* ---------- Clouds: lit fractal noise, painted once ---------- */

const makeNoise = (period, seed) => {
  let s = seed;
  const grid = Float32Array.from({ length: period * period }, () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  });
  const at = (x, y) =>
    grid[(((y % period) + period) % period) * period + (((x % period) + period) % period)];
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const top = at(xi, yi) * (1 - u) + at(xi + 1, yi) * u;
    const low = at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u;
    return top * (1 - v) + low * v;
  };
};

const paintCloud = (canvas, { w, h, seed, strip }) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = w;
  canvas.height = h;
  const noise = makeNoise(64, seed);
  const density = new Float32Array(w * h);
  /* A strip spans exactly 64 lattice cells at every octave, so it tiles. */
  const cell = strip ? w / 8 : h / 2.6;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let sum = 0;
      let amp = 0.5;
      let f = 1;
      for (let o = 0; o < 6; o += 1) {
        const px = strip ? ((x / cell) * f) % (8 * f) : (x / cell) * f;
        const wrap = strip && f < 8 ? 8 * f : 0;
        const nx = wrap && Math.floor(px) === wrap - 1 ? null : px;
        const ny = (y / cell) * f * (strip ? 1.7 : 1.15) + o * 11;
        if (nx === null) {
          const t = px - Math.floor(px);
          const e = t * t * (3 - 2 * t);
          sum += amp * (noise(wrap - 1, ny) * (1 - e) + noise(0, ny) * e);
        } else {
          sum += amp * noise(nx, ny);
        }
        amp *= 0.52;
        f *= 2;
      }
      const v = y / h;
      const u = (x / w - 0.5) * 2;
      const shape = strip
        ? smooth(0, 0.55, v) * smooth(1, 0.7, v)
        : smooth(1, 0.12, Math.hypot(u, (v - 0.54) * 2.15));
      density[y * w + x] = smooth(0.3, 0.86, sum * (0.42 + shape * 0.95)) * smooth(0, 0.3, shape);
    }
  }
  const image = ctx.createImageData(w, h);
  const step = Math.max(2, Math.round(h / 42));
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      const d = density[i];
      if (d > 0.003) {
        let blocked = 0;
        for (let k = 1; k <= 6; k += 1) {
          const yy = y - k * step;
          if (yy >= 0) blocked += density[yy * w + x];
        }
        const light = Math.exp(-blocked * 0.62);
        const rim = light * light * (1 - d * 0.6);
        image.data[i * 4] = 30 + light * 86 + rim * 74;
        image.data[i * 4 + 1] = 42 + light * 88 + rim * 34;
        image.data[i * 4 + 2] = 88 + light * 104 - rim * 10;
        image.data[i * 4 + 3] = d * 235;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
};

/* ---------- Canvas effects ---------- */

/* Everything the canvases need. GSAP tweens these numbers directly, so the
   animation never touches React state. */
const startState = () => ({
  // drone: place on screen, distance, attitude
  x: 0, y: 0, z: -70, pitch: 0, yaw: 1.3, roll: 0, lookX: 0, lookY: 0, fade: 0,
  rotor: 0, blur: 1, boost: 0, flame: 0, flash: 0,
  // shackles
  globe: 0, spin: 0, fall: 0, wrap: 0, burst: 0, tension: 0,
  hammerX: 16, hammerY: -5.2, hammerTurn: -0.9,
  // world
  reveal: 0, rise: 0, land: 0, flight: 0, travel: 0, turn: 0, rain: 0, launch: 0,
});

const COLS = 46;
const ROWS = 30;

const ground = (x, z) => {
  const ridge =
    Math.sin(x * 0.9 + z * 0.35) * 0.5 +
    Math.sin(x * 1.7 - z * 0.8 + 1.3) * 0.3 +
    Math.sin(z * 1.25 + x * 0.4) * 0.35 +
    Math.sin(x * 3.1 + z * 2.3) * 0.12;
  const valley = smooth(0.8, 4.6, Math.abs(x));
  return (Math.max(0, ridge + 0.42) * 1.25 + 0.12) * valley;
};

const drawTerrain = (ctx, view, s) => {
  if (s.land <= 0.001) return;
  const { w, h, cx, narrow } = view;
  const reach = s.reveal * 19;
  const horizon = h * ((narrow ? 0.44 : 0.55) - s.flight * 0.035);
  const lens = narrow ? w * 0.95 : Math.max(w * 0.62, h * 0.8);
  const drop = narrow ? h * 0.2 : lens * 0.52;
  const eye = 1.5 + s.flight * 0.35;
  const offset = s.travel % 0.5;

  let far = null;
  for (let r = ROWS; r >= 0; r -= 1) {
    const z = 1.5 + r * 0.5 - offset;
    if (z > 0.9) {
      const shown =
        s.land * smooth(0, 3, reach - Math.abs(z - 3.4) * 1.15) *
        smooth(17, 8, z) * smooth(0.9, 1.7, z);
      const row = [];
      for (let c = 0; c <= COLS; c += 1) {
        const x = (c / COLS - 0.5) * 22;
        const y = ground(x, s.travel + z) * s.rise;
        row.push(cx + ((x + z * s.turn) / z) * lens, horizon + ((eye - y) / z) * drop);
      }
      if (far && shown > 0.01) {
        ctx.beginPath();
        ctx.moveTo(far[0], far[1]);
        for (let i = 2; i < far.length; i += 2) ctx.lineTo(far[i], far[i + 1]);
        for (let i = row.length - 2; i >= 0; i -= 2) ctx.lineTo(row[i], row[i + 1]);
        ctx.closePath();
        ctx.fillStyle = `rgba(9, 17, 44, ${shown * 0.8})`;
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i < row.length; i += 2) {
          ctx.moveTo(far[i], far[i + 1]);
          ctx.lineTo(row[i], row[i + 1]);
        }
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = `rgba(84, 118, 240, ${shown * 0.34})`;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(row[0], row[1]);
        for (let i = 2; i < row.length; i += 2) ctx.lineTo(row[i], row[i + 1]);
        ctx.lineWidth = Math.min(1.6, 0.6 + 2 / z);
        ctx.strokeStyle = `rgba(122, 156, 255, ${shown * 0.72})`;
        ctx.stroke();
      }
      far = row;
    }
  }
};

/* A slowly turning wireframe earth that drops away at launch. */
const drawGlobe = (ctx, view, s) => {
  const alpha = s.globe * (1 - smooth(0.6, 1, s.fall));
  if (alpha <= 0.004) return;
  const { cx, fit, h } = view;
  const cy = view.cy + s.fall * h * 0.95;
  const radius = 335 * fit * (0.8 + s.globe * 0.2);
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
  glow.addColorStop(0, `rgba(58, 92, 220, ${alpha * 0.1})`);
  glow.addColorStop(0.86, `rgba(58, 92, 220, ${alpha * 0.26})`);
  glow.addColorStop(1, `rgba(122, 156, 255, ${alpha * 0.5})`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  const tilt = 0.38;
  const line = (point) => {
    let last = null;
    for (let k = 0; k <= 36; k += 1) {
      const [x, y, z] = point((k / 36) * Math.PI * 2);
      const yy = y * Math.cos(tilt) - z * Math.sin(tilt);
      const zz = y * Math.sin(tilt) + z * Math.cos(tilt);
      const at = [cx + x * radius, cy + yy * radius];
      if (last) {
        ctx.globalAlpha = alpha * (zz > 0 ? 0.62 : 0.16);
        ctx.beginPath();
        ctx.moveTo(last[0], last[1]);
        ctx.lineTo(at[0], at[1]);
        ctx.stroke();
      }
      last = at;
    }
  };
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#8eabff";
  for (let m = 0; m < 6; m += 1) {
    const lon = (m / 6) * Math.PI + s.spin;
    line((a) => [Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)]);
  }
  for (let p = -2; p <= 2; p += 1) {
    const lat = p * 0.5;
    line((a) => [Math.cos(lat) * Math.cos(a), Math.sin(lat), Math.cos(lat) * Math.sin(a)]);
  }
  ctx.globalAlpha = 1;
};

const drawSparks = (ctx, view, s) => {
  if (s.burst <= 0 || s.burst >= 0.95) return;
  const { cy, fit } = view;
  const cx = view.cx + 330 * fit; // where the hammer lands
  const b = s.burst;
  ctx.lineCap = "round";
  for (let i = 0; i < 120; i += 1) {
    const a = chance(i, 7) * Math.PI * 2;
    const v = (240 + chance(i, 8) * 1500) * fit;
    const head = v * b;
    const tail = v * Math.max(0, b - 0.05 - chance(i, 9) * 0.05);
    const fall = 460 * b * b * fit;
    ctx.globalAlpha = (1 - b) * (0.4 + chance(i, 10) * 0.6);
    ctx.lineWidth = (1 + chance(i, 11) * 2.6) * Math.max(0.6, fit);
    ctx.strokeStyle = i % 3 ? "#ffb562" : "#fff3df";
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * tail, cy + Math.sin(a) * tail + fall * 0.8);
    ctx.lineTo(cx + Math.cos(a) * head, cy + Math.sin(a) * head + fall);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

/* The climb: rain streaking past, and smoke and embers left below. */
const drawClimb = (ctx, view, s) => {
  const { w, h, cx, cy, fit } = view;
  if (s.rain > 0.01) {
    ctx.lineCap = "round";
    for (let i = 0; i < 90; i += 1) {
      const deep = chance(i, 31);
      const long = h * (0.06 + deep * 0.2);
      const y = ((chance(i, 32) + s.travel * (0.16 + deep * 0.3)) % 1) * (h + long * 2) - long;
      const x = chance(i, 33) * w;
      ctx.globalAlpha = s.rain * (0.16 + deep * 0.5);
      ctx.lineWidth = 0.8 + deep * 2;
      ctx.strokeStyle = "#7f92e6";
      ctx.beginPath();
      ctx.moveTo(x, y - long);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  if (s.launch > 0 && s.launch < 1) {
    const time = s.launch * 3.4;
    for (let i = 0; i < 84; i += 1) {
      const age = time - (i / 84) * 2.3;
      if (age > 0 && age < 1.5) {
        const side = i % 2 ? 1 : -1;
        const drift = (chance(i, 41) - 0.5) * 230 * age;
        const x = cx + (side * 200 + drift) * fit;
        const y = cy + (330 + age * 640 + chance(i, 42) * 60) * fit;
        const r = (34 + age * 100 * (0.6 + chance(i, 43) * 0.8)) * fit;
        const young = Math.max(0, 1 - age * 2.2);
        const puff = ctx.createRadialGradient(x - r * 0.25, y - r * 0.35, r * 0.1, x, y, r);
        const a = (1 - age / 1.5) * 0.5;
        puff.addColorStop(0, `rgba(${150 + young * 105}, ${160 - young * 10}, ${205 - young * 140}, ${a})`);
        puff.addColorStop(0.6, `rgba(${86 + young * 120}, ${98 - young * 10}, ${150 - young * 100}, ${a * 0.62})`);
        puff.addColorStop(1, "rgba(60, 72, 120, 0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = puff;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (i % 2) {
          ctx.globalAlpha = (1 - age / 1.5) * 0.9;
          ctx.fillStyle = i % 3 ? "#ffc55e" : "#ffffff";
          ctx.beginPath();
          ctx.arc(x + drift * fit * 0.8, y + 40 * fit, (3 + chance(i, 44) * 4) * fit, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.globalAlpha = 1;
};

/* ---------- 3D model kit: the drone, chains and hammer are pure geometry ---------- */

/* 4 matches the TwinSky video. Set it to 6 for a six-arm aircraft. */
const ARMS = 4;
const EYE = 16; // camera distance; 1 unit = 100 scene units

const mul = (a, b) => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
const chainOf = (...list) => list.reduce(mul);
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const size = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
const turnX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const turnY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const turnZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
/* Stretch a unit-tall, y-up shape between two points. */
const between = (a, b, r) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...d);
  return chainOf(move(...a), turnY(Math.atan2(d[0], d[2])), turnX(Math.acos(d[1] / len)), size(r, len, r));
};

/* Every shape is a grid of [position, normal, uv]. */
const grid = (nu, nv, point) => {
  const data = [];
  const index = [];
  for (let v = 0; v <= nv; v += 1)
    for (let u = 0; u <= nu; u += 1) data.push(...point(u / nu, v / nv), u / nu, v / nv);
  for (let v = 0; v < nv; v += 1)
    for (let u = 0; u < nu; u += 1) {
      const i = v * (nu + 1) + u;
      index.push(i, i + 1, i + nu + 1, i + 1, i + nu + 2, i + nu + 1);
    }
  return { data, index };
};
const join = (parts) => parts.reduce((all, p) => {
  const base = all.data.length / 8;
  p.data.forEach((v) => all.data.push(v));
  p.index.forEach((v) => all.index.push(v + base));
  return all;
}, { data: [], index: [] });

const bend = (v, e) => Math.sign(v) * Math.abs(v) ** e;
/* A soft-cornered solid: e = 1 is an ellipsoid, small e is a rounded box. */
const pebble = (e1, e2, nu = 40, nv = 24) => grid(nu, nv, (u, v) => {
  const a = u * Math.PI * 2;
  const b = (v - 0.5) * Math.PI;
  const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
  const p = [bend(cb, e1) * bend(ca, e2), bend(sb, e1), bend(cb, e1) * bend(sa, e2)];
  const n = [bend(cb, 2 - e1) * bend(ca, 2 - e2), bend(sb, 2 - e1), bend(cb, 2 - e1) * bend(sa, 2 - e2)];
  const l = Math.hypot(...n) || 1;
  return [...p, n[0] / l, n[1] / l, n[2] / l];
});
/* Spin a [radius, height] outline around the y axis, with crisp edges. */
const lathe = (outline, nu = 28) => join(outline.slice(1).map((b, i) => {
  const a = outline[i];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nr = (b[1] - a[1]) / l;
  const ny = -(b[0] - a[0]) / l;
  return grid(nu, 1, (u, v) => {
    const t = u * Math.PI * 2;
    const r = a[0] + (b[0] - a[0]) * v;
    return [Math.cos(t) * r, a[1] + (b[1] - a[1]) * v, Math.sin(t) * r, Math.cos(t) * nr, ny, Math.sin(t) * nr];
  });
}));
/* One chain link: a round bar swept around a stadium. */
const linkShape = () => grid(28, 10, (u, v) => {
  const t = u * Math.PI * 2;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const q = v * Math.PI * 2;
  const n = [c * Math.cos(q), s * Math.cos(q), Math.sin(q)];
  return [Math.sign(c) * 0.17 + c * 0.155 + n[0] * 0.058, s * 0.155 + n[1] * 0.058, n[2] * 0.058, ...n];
});
/* One propeller blade: swept, tapered and twisted along its length. */
const bladeShape = () => grid(18, 12, (u, v) => {
  const q = u * Math.PI * 2;
  const wide = (0.075 + 0.17 * Math.sin(Math.min(1, v * 1.25 + 0.1) * Math.PI * 0.86) ** 0.8) * (v > 0.94 ? 1 - ((v - 0.94) / 0.06) ** 2 * 0.75 : 1);
  const twist = 0.5 - v * 0.36;
  const x = Math.cos(q) * wide + 0.05 * Math.sin(v * Math.PI);
  const y = Math.sin(q) * 0.022;
  const n = [Math.cos(q) * 0.15, Math.sin(q)];
  return [
    0.1 + v * 1.5, x * Math.sin(twist) + y * Math.cos(twist), x * Math.cos(twist) - y * Math.sin(twist),
    0, n[0] * Math.sin(twist) + n[1] * Math.cos(twist), n[0] * Math.cos(twist) - n[1] * Math.sin(twist),
  ];
});

const SHAPES = {
  hull: () => pebble(0.62, 0.72),
  ball: () => pebble(1, 1, 28, 18),
  block: () => pebble(0.16, 0.16, 48, 32),
  tube: () => lathe([[0, 0], [1, 0], [1, 1], [0, 1]], 20),
  cone: () => lathe([[0, 0], [1, 0], [0.72, 1], [0, 1]], 20),
  motor: () => lathe([[0, 0], [0.8, 0], [1, 0.14], [1, 0.72], [0.84, 0.86], [0.42, 0.9], [0.42, 1.06], [0, 1.1]], 28),
  ring: () => grid(36, 12, (u, v) => {
    const [a, q] = [u * Math.PI * 2, v * Math.PI * 2];
    const n = [Math.cos(a) * Math.cos(q), Math.sin(a) * Math.cos(q), Math.sin(q)];
    return [Math.cos(a) + n[0] * 0.2, Math.sin(a) + n[1] * 0.2, n[2] * 0.2, ...n];
  }),
  nozzle: () => lathe([[0.2, 0.62], [0.24, 0.5], [0.24, 0.3], [0.4, -0.34], [0.34, -0.34], [0.2, 0.2], [0, 0.2]], 24),
  flame: () => grid(24, 16, (u, v) => {
    const t = u * Math.PI * 2;
    const r = Math.sin(Math.min(1, v * 0.86 + 0.26) * Math.PI) ** 0.75 * (1 - v * 0.2);
    return [Math.cos(t) * r, -v, Math.sin(t) * r, Math.cos(t), 0, Math.sin(t)];
  }),
  disc: () => grid(48, 1, (u, v) => {
    const t = u * Math.PI * 2;
    return [Math.cos(t) * v, 0, Math.sin(t) * v, 0, 1, 0];
  }),
  sheet: () => grid(1, 1, (u, v) => [u * 2 - 1, v * 2 - 1, 0, 0, 0, 1]),
  link: linkShape,
  blade: bladeShape,
};

const VERTEX = `
attribute vec3 aPos; attribute vec3 aNormal; attribute vec2 aUv;
uniform mat4 uModel; uniform vec4 uView; uniform vec2 uCentre;
varying vec3 vPos; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal;
void main() {
  vec4 p = uModel * vec4(aPos, 1.0);
  vPos = p.xyz; vUv = aUv; vLocal = aPos;
  vNormal = mat3(uModel) * aNormal;
  float w = uView.w - p.z;
  gl_Position = vec4(p.xy * uView.w * uView.xy + uCentre * w, w * 1.02 - 2.02, w);
}`;

/* uKind: 0 solid, 1 flame, 2 spinning propeller, 3 printed label */
const FRAGMENT = `
precision highp float;
varying vec3 vPos; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal;
uniform vec3 uColor; uniform vec4 uFinish; uniform float uKind; uniform float uFade;
uniform vec4 uGlow; uniform float uEye; uniform sampler2D uPrint;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vec3(0.0, 0.0, uEye) - vPos);
  if (uKind > 2.5) {
    float ink = texture2D(uPrint, vUv).a;
    vec3 c = texture2D(uPrint, vUv).rgb;
    gl_FragColor = vec4(c, ink) * uFade; return;
  }
  if (uKind > 1.5) {
    float r = length(vLocal.xz);
    float a = atan(vLocal.z, vLocal.x) - uFinish.x;
    float lobe = pow(abs(cos(a)), 5.0);
    float shape = smoothstep(0.05, 0.2, r) * smoothstep(1.0, 0.965, r);
    float lit = 0.8 + 0.5 * pow(abs(cos(atan(vLocal.z, vLocal.x) + 0.7)), 6.0);
    float alpha = shape * (0.3 + 0.52 * lobe + 0.22 * smoothstep(0.86, 0.96, r)) * uFinish.y;
    gl_FragColor = vec4(uColor * lit * alpha, alpha) * uFade; return;
  }
  if (abs(uKind - 1.0) < 0.5) {
    float face = abs(dot(N, V));
    float body = pow(face, 1.4) * pow(1.0 - vUv.y, 0.7) * smoothstep(0.0, 0.05, vUv.y);
    gl_FragColor = vec4(uColor * body, body * uFinish.x) * uFade; return;
  }
  if (dot(N, V) < 0.0) N = -N;
  float gloss = uFinish.x; float metal = uFinish.y; float light = uFinish.z;
  vec3 key = normalize(vec3(-0.5, 0.78, 0.62));
  float d = max(dot(N, key), 0.0);
  vec3 sky = mix(vec3(0.09, 0.13, 0.34), vec3(0.4, 0.47, 0.74), N.y * 0.5 + 0.5);
  vec3 col = uColor * (sky * 0.78 + vec3(1.0, 0.96, 0.9) * d * 0.86);
  vec3 R = reflect(-V, N);
  float studio = smoothstep(-0.15, 0.55, R.y) * 0.5 + smoothstep(0.62, 0.7, R.y) * smoothstep(0.96, 0.84, R.y) * 0.9;
  vec3 mirror = mix(vec3(0.05, 0.08, 0.2), vec3(0.86, 0.91, 1.0), studio);
  col = mix(col, mirror * (uColor * 0.85 + 0.12), metal);
  float edge = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += mirror * edge * gloss * 0.45;
  col += vec3(1.0, 0.98, 0.94) * pow(max(dot(N, normalize(key + V)), 0.0), 70.0) * gloss;
  col += vec3(1.0, 0.56, 0.2) * edge * smoothstep(-0.1, 0.8, N.x * 0.8 + N.y * 0.45) * 0.95;
  col += vec3(0.28, 0.44, 1.0) * edge * smoothstep(0.0, 0.9, -N.x * 0.8 - N.y * 0.3) * 0.7;
  vec3 toGlow = uGlow.xyz - vPos;
  float reach = uGlow.w / (1.0 + dot(toGlow, toGlow) * 0.09);
  col += (uColor * 0.7 + 0.2) * vec3(1.0, 0.55, 0.18) * max(dot(N, normalize(toGlow)), 0.0) * reach;
  col = mix(col, uColor * 1.25, light);
  gl_FragColor = vec4(min(col, 1.0), 1.0) * uFade;
}`;

const WHITE = [0.95, 0.96, 1];
const GREY = [0.62, 0.67, 0.8];
const DARK = [0.075, 0.095, 0.18];
const ORANGE = [0.96, 0.6, 0.24];
const STEEL = [0.79, 0.83, 0.94];
const NAVY = [0.07, 0.11, 0.42];
/* finish = [gloss, metal, self-lit, -] */
const PAINT = [0.75, 0, 0, 0];
const SATIN = [0.35, 0, 0, 0];
const METAL = [0.8, 0.85, 0, 0];
const LAMP = [0.4, 0, 0.85, 0];

const arms = Array.from({ length: ARMS }, (_, i) => {
  const a = ((i + 0.5) / ARMS) * Math.PI * 2;
  return { x: Math.cos(a) * 3.35, z: Math.sin(a) * 2.9, spin: i % 2 ? -1 : 1 };
});
const PROP_Y = 0.92;

/* The airframe: [shape, placement, colour, finish] */
const AIRFRAME = [
  ["hull", chainOf(move(0, 0.12, 0), size(1.32, 0.62, 1.62)), WHITE, PAINT],
  ["hull", chainOf(move(0, -0.1, 0), size(1.36, 0.17, 1.66)), DARK, SATIN],
  ["hull", chainOf(move(0, -0.24, 0), size(1.12, 0.36, 1.4)), GREY, SATIN],
  ["hull", chainOf(move(0, 0.62, -0.2), size(0.62, 0.16, 0.86)), WHITE, PAINT],
  ["block", chainOf(move(0, 0.7, -0.55), size(0.2, 0.1, 0.3)), DARK, SATIN],
  // two orange lights on the brow, like the dots in the TwinSky name
  ["hull", chainOf(move(-0.32, 0.3, 1.52), size(0.2, 0.065, 0.1)), ORANGE, LAMP],
  ["hull", chainOf(move(0.32, 0.3, 1.52), size(0.2, 0.065, 0.1)), ORANGE, LAMP],
  // gimbal and camera eye
  ["tube", chainOf(move(0, -0.72, 0.95), size(0.2, 0.3, 0.2)), DARK, SATIN],
  ["ball", chainOf(move(0, -0.86, 1.02), size(0.52)), WHITE, PAINT],
  ["ring", chainOf(move(0, -0.86, 1.42), size(0.33, 0.33, 0.33)), DARK, PAINT],
  ["ball", chainOf(move(0, -0.86, 1.36), size(0.32, 0.32, 0.2)), ORANGE, LAMP],
  ["ball", chainOf(move(0, -0.86, 1.5), size(0.15, 0.15, 0.09)), [0.35, 0.13, 0.03], PAINT],
  ["ball", chainOf(move(-0.09, -0.77, 1.58), size(0.045)), [1, 1, 1], LAMP],
  ...arms.flatMap(({ x, z }) => {
    const at = (k, y) => [x * k, y, z * k];
    return [
      ["cone", between(at(0.24, 0.05), at(0.97, 0.2), 0.25), WHITE, PAINT],
      ["tube", between(at(0.55, 0.115), at(0.61, 0.127), 0.232), ORANGE, PAINT],
      ["motor", chainOf(move(x, -0.06, z), size(0.4, 0.42, 0.4)), WHITE, PAINT],
      ["motor", chainOf(move(x, 0.33, z), size(0.33, 0.42, 0.33)), DARK, METAL],
      ["tube", chainOf(move(x, 0.7, z), size(0.07, 0.24, 0.07)), STEEL, METAL],
    ];
  }),
  // landing gear
  ...[-1, 1].flatMap((s) => [
    ["tube", between([s * 0.7, -0.35, 0.62], [s * 1.42, -1.72, 0.78], 0.1), WHITE, PAINT],
    ["tube", between([s * 0.7, -0.35, -0.62], [s * 1.42, -1.72, -0.78], 0.1), WHITE, PAINT],
    ["tube", between([s * 1.42, -1.74, -1.35], [s * 1.42, -1.74, 1.35], 0.11), WHITE, PAINT],
    ["ball", chainOf(move(s * 1.42, -1.74, 1.38), size(0.15)), ORANGE, PAINT],
    ["ball", chainOf(move(s * 1.42, -1.74, -1.38), size(0.15)), ORANGE, PAINT],
  ]),
];
const BOOSTERS = [-1, 1].map((s) => [s * 2.08, -0.62, 0]);

/* Three loops of chain. Each link knows its place and its blast path. */
const PER_CHAIN = 46;
const CHAIN = [[0.12, 0, 4.2], [0.98, 0.45, 3.65], [-0.98, -0.45, 3.65]].flatMap(([lean, yaw, radius], n) => {
  const plane = chainOf(turnX(0.3), turnY(yaw), turnZ(lean));
  return Array.from({ length: PER_CHAIN }, (_, i) => {
    const id = n * PER_CHAIN + i;
    return {
      n, i, plane, radius,
      vx: (chance(id, 1) - 0.72) * 17, vy: (chance(id, 2) - 0.36) * 13, vz: (chance(id, 3) - 0.35) * 15,
      rx: (chance(id, 4) - 0.5) * 22, ry: (chance(id, 5) - 0.5) * 22,
    };
  });
});

/* A tiny WebGL renderer. Returns null where WebGL is unavailable. */
const makeModels = (canvas) => {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl || gl.isContextLost()) return null;
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const u = {};
  ["uModel", "uView", "uCentre", "uColor", "uFinish", "uKind", "uFade", "uGlow", "uEye", "uPrint"].forEach((n) => {
    u[n] = gl.getUniformLocation(program, n);
  });
  const buffers = [];
  const shapes = {};
  Object.entries(SHAPES).forEach(([name, make]) => {
    const { data, index } = make();
    const points = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    const faces = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    buffers.push(points, faces);
    shapes[name] = { points, faces, count: index.length };
  });
  const slots = [["aPos", 3, 0], ["aNormal", 3, 12], ["aUv", 2, 24]].map(([n, count, offset]) => {
    const slot = gl.getAttribLocation(program, n);
    gl.enableVertexAttribArray(slot);
    return [slot, count, offset];
  });

  // The hammer's printed name
  const print = gl.createTexture();
  const paintPrint = () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const pen = c.getContext("2d");
    if (!pen) return;
    pen.fillStyle = "#ffffff";
    pen.textAlign = "center";
    pen.font = "700 118px Sora, sans-serif";
    pen.fillText("tw\u0131nsky", 256, 166);
    const before = pen.measureText("tw").width;
    const middle = 256 - pen.measureText("tw\u0131nsky").width / 2 + before + pen.measureText("\u0131").width / 2;
    pen.fillStyle = "#f9a23e";
    pen.fillRect(middle - 27, 76, 23, 13);
    pen.fillRect(middle + 4, 76, 23, 13);
    gl.bindTexture(gl.TEXTURE_2D, print);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };
  paintPrint();

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let bound = "";
  const put = (shape, model, color, finish, kind = 0) => {
    const s = shapes[shape];
    if (bound !== shape) {
      gl.bindBuffer(gl.ARRAY_BUFFER, s.points);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.faces);
      slots.forEach(([slot, count, offset]) => gl.vertexAttribPointer(slot, count, gl.FLOAT, false, 32, offset));
      bound = shape;
    }
    gl.uniformMatrix4fv(u.uModel, false, model);
    gl.uniform3fv(u.uColor, color);
    gl.uniform4fv(u.uFinish, finish);
    gl.uniform1f(u.uKind, kind);
    gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_SHORT, 0);
  };

  const draw = (view, s) => {
    const { w, h, cx, cy, fit } = view;
    bound = "";
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const unit = fit * 100;
    gl.uniform4f(u.uView, (2 * unit) / w, (2 * unit) / h, 1, EYE);
    gl.uniform2f(u.uCentre, (cx / w) * 2 - 1, 1 - (cy / h) * 2);
    gl.uniform1f(u.uEye, EYE);

    // x and y are where the drone appears on screen, whatever its distance
    const far = (EYE - s.z) / EYE;
    const place = [s.x * far, s.y * far, s.z];
    const drone = chainOf(
      move(...place), turnX(0.26 + s.pitch + s.lookX), turnY(s.yaw + s.lookY), turnZ(s.roll)
    );
    const hot = Math.max(s.flame * 1.5, s.flash * 5);
    const glowAt = s.flash > s.flame ? [4.4, 0.6, 2.5] : [place[0], place[1] - 3.2, place[2] + 0.6];
    gl.uniform4f(u.uGlow, ...glowAt, hot);
    gl.uniform1f(u.uFade, s.fade);

    if (s.fade > 0.004) {
      AIRFRAME.forEach(([shape, at, color, finish]) => put(shape, mul(drone, at), color, finish));
      if (s.boost > 0.01) {
        BOOSTERS.forEach((p) => {
          put("nozzle", chainOf(drone, move(p[0], p[1] + (1 - s.boost) * 0.5, p[2]), size(1.25 * s.boost)), STEEL, METAL);
        });
      }
      arms.forEach(({ x, z, spin }, i) => {
        const hub = chainOf(drone, move(x, PROP_Y, z), turnY(spin * s.rotor + i));
        put("motor", chainOf(hub, move(0, -0.05, 0), size(0.15, 0.17, 0.15)), ORANGE, PAINT);
        if (s.blur < 0.98) {
          put("blade", hub, ORANGE, PAINT);
          put("blade", mul(hub, turnY(Math.PI)), ORANGE, PAINT);
        }
      });
    }

    gl.uniform1f(u.uFade, 1);
    if (s.wrap > 0 && s.burst < 1) {
      const b = s.burst;
      const gone = 1 - smooth(0.6, 1, b);
      CHAIN.forEach((link) => {
        const arrive = clamp01(s.wrap * 1.5 - (link.i / PER_CHAIN) * 0.42 - link.n * 0.04);
        if (arrive <= 0) return;
        const a = (link.i / PER_CHAIN) * Math.PI * 2 + link.n * 0.7 + (1 - arrive) * 1.7;
        const r = link.radius * (1 - s.tension * 0.04) * (1 + (1 - arrive) * 1.3);
        const at = chainOf(
          move(link.vx * b, link.vy * b - 15 * b * b, link.vz * b),
          link.plane, turnY(-a), move(r, 0, 0), turnY(Math.PI / 2),
          turnX((link.i % 2 ? Math.PI / 2 : 0) + 0.5 + link.rx * b), turnZ(link.ry * b), size(1.06)
        );
        gl.uniform1f(u.uFade, arrive * gone);
        put("link", at, STEEL, METAL);
      });
      gl.uniform1f(u.uFade, 1);
    }

    if (s.hammerX < 15) {
      const hammer = chainOf(move(s.hammerX, s.hammerY, 1.2), turnZ(s.hammerTurn), turnY(-0.42), size(0.86), move(0, 6.2, 0));
      put("block", mul(hammer, size(1.75, 0.95, 0.85)), NAVY, PAINT);
      [-1, 1].forEach((side) => put("block", chainOf(hammer, move(side * 1.86, 0, 0), size(0.3, 1.16, 1.04)), STEEL, METAL));
      put("tube", chainOf(hammer, move(0, -6.6, 0), size(0.25, 5.8, 0.25)), ORANGE, PAINT);
      put("tube", chainOf(hammer, move(0, -6.7, 0), size(0.32, 1.7, 0.32)), DARK, SATIN);
      put("tube", chainOf(hammer, move(0, -1.08, 0), size(0.34, 0.22, 0.34)), STEEL, METAL);
      put("sheet", chainOf(hammer, move(0, 0, 0.87), size(1.5, 0.75, 1)), WHITE, PAINT, 3);
    }

    // see-through parts last
    gl.depthMask(false);
    gl.uniform1f(u.uFade, s.fade);
    if (s.fade > 0.004 && s.blur > 0.01) {
      arms
        .map((arm) => ({ ...arm, m: chainOf(drone, move(arm.x, PROP_Y, arm.z), size(1.62)) }))
        .sort((a, b) => a.m[14] - b.m[14])
        .forEach(({ m, spin }) => put("disc", m, ORANGE, [-spin * s.rotor, s.blur, 0, 0], 2));
    }
    if (s.flame > 0.01) {
      const flick = 1 + Math.sin(s.travel * 61) * 0.06 + Math.sin(s.travel * 97) * 0.05;
      BOOSTERS.forEach((p) => {
        [[0.62, 5.4, [0.95, 0.2, 0.08], 0.55], [0.44, 4, [1, 0.52, 0.1], 0.4], [0.27, 2.5, [1, 0.86, 0.45], 0.3], [0.15, 1.5, [1, 1, 0.92], 0.2]]
          .forEach(([wide, long, color, solid]) => put(
            "flame",
            chainOf(drone, move(p[0], p[1] - 0.36, p[2]), size(wide * (0.6 + s.flame * 0.4), long * s.flame * flick, wide)),
            color, [solid, 0, 0, 0], 1
          ));
      });
    }
  };

  const dispose = () => {
    buffers.forEach((b) => gl.deleteBuffer(b));
    gl.deleteTexture(print);
    gl.deleteProgram(program);
  };
  return { draw, dispose, paintPrint };
};

/* ---------- Pieces ---------- */

const Growth = () => (
  <svg className="twin_home_pg_fx_growth" viewBox="-500 -500 1000 600">
    <defs>
      {[["#5273e6", "#2c46b4"], ["#6c8bf5", "#3c5ad0"], ["#92abff", "#5674ea"]].map(([top, low], i) => (
        <linearGradient key={top} id={`twinBar${i + 1}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} /><stop offset="1" stopColor={low} stopOpacity=".88" />
        </linearGradient>
      ))}
      <linearGradient id="twinBarSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4562d8" /><stop offset="1" stopColor="#1a2b80" stopOpacity=".7" />
      </linearGradient>
      <linearGradient id="twinArrow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f9a23e" stopOpacity=".2" /><stop offset=".5" stopColor="#f9a23e" /><stop offset="1" stopColor="#ffd3a0" />
      </linearGradient>
    </defs>
    {bars.map(({ x, h, tone, lines, icon }) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <g className="twin_home_pg_fx_bar">
          <path d={`M65 0l34 -20V${-h - 20}L65 ${-h}z`} fill="url(#twinBarSide)" />
          <path d={`M-65 ${-h}l34 -20H99L65 ${-h}z`} fill="#b9caff" />
          <path d={`M-65 0V${-h}H65V0z`} fill={`url(#twinBar${tone})`} stroke="#c4d2ff" strokeWidth="2" />
        </g>
        <g className="twin_home_pg_fx_info">
          <circle cy={-h / 2} r="38" fill="#0c1431" />
          <path d={icon} transform={`translate(0 ${-h / 2})`} fill="none" stroke="#f9a23e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <text textAnchor="middle">
            {lines.map((line, i) => (
              <tspan key={line} x="0" dy={i ? "1.15em" : "1.7em"}>{line}</tspan>
            ))}
          </text>
        </g>
      </g>
    ))}
    <path className="twin_home_pg_fx_arrow" d="M-420 -165Q-60 -205 196 -372" pathLength="1" fill="none" stroke="url(#twinArrow)" strokeWidth="13" strokeLinecap="round" />
    <path className="twin_home_pg_fx_head" d="M226 -394l-56 14 30 42z" fill="#ffd3a0" />
    <text className="twin_home_pg_fx_earn" x="250" y="-346">Earnings</text>
  </svg>
);

const Story = () => (
  <div
    className="twin_home_pg_fx_scene"
    role="img"
    aria-label="TwinSky breaks the limits of physical drone testing and helps earnings grow"
  >
    <div className="twin_home_pg_fx_camera">
      <div className="twin_home_pg_fx_sky" />
      <div className="twin_home_pg_fx_dawn" />
      {["far", "near"].map((depth) => (
        <div key={depth} className={`twin_home_pg_fx_drift twin_home_pg_fx_${depth}`}>
          <canvas data-cloud="strip" />
          <canvas data-cloud="strip" />
        </div>
      ))}

      <canvas className="twin_home_pg_fx_layer twin_home_pg_fx_back" />

      <div className="twin_home_pg_fx_ring">
        <div className="twin_home_pg_fx_plane">
          <div className="twin_home_pg_fx_pool" />
          <div className="twin_home_pg_fx_sweep" />
          <div className="twin_home_pg_fx_pulse" />
          <svg viewBox="-500 -500 1000 1000" className="twin_home_pg_fx_dial">
            {TICKS.map((i) => (
              <line
                key={i} x1="0" x2="0" y1={i % 6 ? -462 : -446} y2="-480"
                transform={`rotate(${i * 5})`}
                className={i % 18 ? undefined : "twin_home_pg_fx_orange"}
              />
            ))}
            <circle r="430" />
          </svg>
          <svg viewBox="-500 -500 1000 1000" className="twin_home_pg_fx_dial twin_home_pg_fx_reverse">
            <circle r="372" className="twin_home_pg_fx_arc" />
            <circle r="300" className="twin_home_pg_fx_dotted" />
          </svg>
          <div className="twin_home_pg_fx_shadow" />
        </div>
      </div>
      <div className="twin_home_pg_fx_stand"><Growth /></div>

      <canvas className="twin_home_pg_fx_layer twin_home_pg_fx_model" />

      <div className="twin_home_pg_fx_passing">
        {PASSING_CLOUDS.map((c) => (
          <div
            key={c.delay} className="twin_home_pg_fx_pass"
            style={{ "--x": `${c.x}vmax`, "--y": `${c.y}vmax`, "--size": `${c.size}vmax`, animationDelay: `${c.delay}s` }}
          >
            <canvas data-cloud={c.art} />
          </div>
        ))}
      </div>

      <canvas className="twin_home_pg_fx_layer twin_home_pg_fx_front" />

      <div className="twin_home_pg_fx_rig">
        <div className="twin_home_pg_fx_wave" />
        <div className="twin_home_pg_fx_flash" />
      </div>

      {badges.map((b) => (
        <div key={b.label} className="twin_home_pg_fx_badge" style={{ "--x": b.x, "--y": b.y }}>
          <div>
            {b.text ? <b>{b.text}</b> : <svg viewBox="0 0 24 24">{b.icon}</svg>}
            <span>{b.label}</span>
          </div>
        </div>
      ))}
    </div>

    <div className="twin_home_pg_fx_vignette" />
    <p className="twin_home_pg_fx_title">Physical testing shackles drones worldwide</p>
    <p className="twin_home_pg_fx_title twin_home_pg_fx_tagline">Smash the shackles. Grow your earnings.</p>
  </div>
);

/* ---------- Timelines ---------- */

/* One 17 second loop, following the TwinSky film. It ends as it starts.
   0 arrive | 1.4 chained | 5.6 smash | 6.4 launch | 9.2 grow | 14.6 return */
const buildStory = (s, draw, reduce) => {
  const pins = `${fx("badge")} > div`;
  gsap.set(fx("plane"), { transformPerspective: 1500, rotationX: 75, scale: 0.3, opacity: 0 });
  gsap.set([fx("title"), fx("growth"), fx("flash"), fx("wave"), fx("info"), fx("head"), fx("earn")], { opacity: 0 });
  gsap.set(pins, { opacity: 0, scale: 0.2 });
  gsap.set(fx("passing"), { opacity: 0.4 });
  gsap.set(fx("dawn"), { opacity: 0.22, scale: 0.94 });
  gsap.set(fx("bar"), { scaleY: 0, transformOrigin: "50% 100%" });
  gsap.set(fx("arrow"), { strokeDasharray: 1, strokeDashoffset: 1 });

  const title = `${fx("title")}:not(${fx("tagline")})`;
  const tl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: "sine.inOut" }, onUpdate: draw });
  const HIT = 5.6;

  // Arrive out of the distance, turning to face the viewer
  tl.to(s, { z: 0, duration: 2.4, ease: "power3.out" }, 0)
    .to(s, { fade: 1, duration: 0.7 }, 0)
    .to(s, { yaw: -0.38, duration: 3, ease: "power2.out" }, 0)
    .to(s, { rotor: 130, duration: 3.5, ease: "none" }, 0)
    .to(s, { spin: 2.6, duration: 8, ease: "none" }, 0)
    .to(fx("dawn"), { opacity: 0.5, scale: 1, duration: 3 }, 0)
    .to(fx("passing"), { opacity: 0.1, duration: 2 }, 0.4)
    .to(title, { opacity: 1, duration: 0.6 }, 0.6)

    // Shackled: earth, chains, burdens. The propellers are forced to a stop.
    .to(s, { globe: 1, duration: 1.2 }, 0.8)
    .to(s, { wrap: 1, duration: 2, ease: "power2.inOut" }, 1.5)
    .to(pins, { opacity: 1, scale: 1, duration: 0.45, stagger: 0.45, ease: "back.out(2.2)" }, 2)
    .to(s, { blur: 0, duration: 0.45 }, 3.1)
    .to(s, { rotor: 137.5, duration: 1.1, ease: "power2.out" }, 3.5)
    .to(s, { tension: 1, duration: 0.35, ease: "power3.in" }, 3.4)
    .to(s, { yaw: 0.3, duration: 1.9 }, 3.3)
    .to(s, { roll: 0.075, y: 0.05, duration: 0.11, repeat: 13, yoyo: true }, 3.8)

    // The TwinSky hammer
    .to(s, { hammerX: 4.7, hammerY: -5.2, hammerTurn: -0.36, duration: 0.9, ease: "power3.out" }, 4)
    .to(s, { hammerX: 5.2, hammerTurn: -0.62, duration: 0.45, ease: "power2.inOut" }, 4.95)
    .to(s, { hammerX: 5.5, hammerY: -5.2, hammerTurn: 0.12, duration: 0.2, ease: "power3.in" }, HIT - 0.2)

    // Impact, then a slow-motion breath while the propellers wake
    .fromTo(fx("flash"), { opacity: 1, scale: 0.35 }, { opacity: 0, scale: 1.3, duration: 0.8, ease: "power2.out", immediateRender: false }, HIT)
    .fromTo(fx("wave"), { opacity: 1, scale: 0.05 }, { opacity: 0, scale: 0.9, duration: 1.2, ease: "power3.out", immediateRender: false }, HIT)
    .fromTo(s, { flash: 1 }, { flash: 0, duration: 0.9, ease: "power2.out", immediateRender: false }, HIT)
    .to(fx("camera"), { scale: 1.06, duration: 0.25 }, HIT - 0.25) // spare edge for the shake
    .to(fx("camera"), { keyframes: { xPercent: [0, -1.6, 1.2, -0.8, 0.5, -0.3, 0], yPercent: [0, 1.6, -1.3, 0.9, -0.6, 0.2, 0] }, duration: 0.6, ease: "none" }, HIT)
    .to(s, { burst: 0.2, duration: 0.2, ease: "power3.out" }, HIT)
    .to(s, { burst: 0.34, duration: 0.8, ease: "none" }, HIT + 0.2)
    .to(s, { burst: 1, duration: 1.1, ease: "power1.in" }, HIT + 1)
    .to(pins, { x: () => -120, y: (i) => [-60, 90, 160][i], rotation: -70, opacity: 0, duration: 0.8, ease: "power2.out" }, HIT)
    .to(title, { opacity: 0, duration: 0.35 }, HIT)
    .to(s, { roll: 0.22, x: -0.25, duration: 0.2, ease: "power3.out" }, HIT)
    .to(s, { roll: 0, x: 0, duration: 0.9, ease: "back.out(2)" }, HIT + 0.2)
    .to(s, { hammerTurn: -0.1, duration: 0.7 }, HIT + 0.2)
    .to(s, { hammerX: 16, hammerTurn: -0.7, duration: 1, ease: "power2.in" }, HIT + 0.95)
    .to(s, { blur: 1, duration: 0.5 }, HIT + 0.3)
    .to(s, { rotor: 660, duration: 11.1, ease: "none" }, HIT + 0.3)
    .to(s, { boost: 1, duration: 0.4, ease: "back.out(2)" }, HIT + 0.3)

    // Launch: the world drops away, the camera swings beneath the drone
    .to(s, { y: -0.35, duration: 0.5 }, HIT + 0.35)
    .to(s, { flame: 1, duration: 0.3, ease: "power2.out" }, 6.35)
    .to(s, { launch: 1, duration: 3.4, ease: "none" }, 6.35)
    .to(s, { fall: 1, duration: 1.5, ease: "power2.in" }, 6.3)
    .to(s, { rain: 1, duration: 0.5 }, 6.4)
    .to(s, { travel: 11, duration: 3.6, ease: "power1.out" }, 6.35)
    .to(s, { y: 1, z: 3.6, duration: 1.2, ease: "power3.out" }, 6.5)
    .to(s, { pitch: -0.5, duration: 1.3 }, 6.4)
    .to(s, { yaw: -0.55, duration: 2.2 }, 6.4)
    .to(fx("camera"), { xPercent: 0.2, yPercent: -0.4, duration: 0.06, repeat: 25, yoyo: true, ease: "none" }, 6.5)
    .to(fx("camera"), { scale: 1, duration: 1.4 }, 8.4)
    .to(fx("passing"), { opacity: 0.8, duration: 0.6 }, 6.6)
    .to(fx("dawn"), { opacity: 0.75, scale: 1.1, duration: 1.6 }, 6.4)
    .to(s, { flame: 0, duration: 0.5 }, 8.4)
    .to(s, { boost: 0, duration: 0.5, ease: "back.in(1.6)" }, 8.9)
    .to(s, { rain: 0, duration: 0.8 }, 8.3)
    .to(fx("passing"), { opacity: 0.12, duration: 1.4 }, 8.4)

    // The simulation forms, and growth rises out of it
    .to(fx("plane"), { opacity: 1, scale: 1, duration: 1.3, ease: "power3.out" }, 8.5)
    .to(s, { land: 1, duration: 0.5 }, 8.5)
    .to(s, { reveal: 1, duration: 2.2, ease: "power1.inOut" }, 8.5)
    .to(s, { rise: 1, duration: 2.6 }, 8.8)
    .to(s, { flight: 1, duration: 2.4 }, 9)
    .to(s, { travel: 19, duration: 6.8, ease: "sine.out" }, 9.95)
    .to(s, { pitch: 0.02, duration: 1.6 }, 8.3)
    .to(s, { x: 3.1, y: 1.65, z: -9.5, duration: 2.5, ease: "power2.inOut" }, 9)
    .to(s, { yaw: 0.45, roll: -0.16, duration: 1.3 }, 8.8)
    .to(s, { yaw: -0.4, roll: 0, duration: 1.7 }, 10.2)
    .set(fx("growth"), { opacity: 1 }, 9.4)
    .to(fx("bar"), { scaleY: 1, duration: 0.85, stagger: 0.5, ease: "back.out(1.5)" }, 9.5)
    .to(fx("info"), { opacity: 1, duration: 0.4, stagger: 0.5 }, 10.1)
    .to(fx("arrow"), { strokeDashoffset: 0, duration: 2, ease: "power1.inOut" }, 9.7)
    .to([fx("head"), fx("earn")], { opacity: 1, duration: 0.35 }, 11.6)
    .to(fx("tagline"), { opacity: 1, duration: 0.6 }, 11.8)
    .to(s, { y: 1.78, duration: 0.75, repeat: 3, yoyo: true }, 11.55)
    .to(s, { yaw: 0.25, duration: 3 }, 11.9)
    .to(fx("dawn"), { opacity: 0.5, duration: 2 }, 9.4)

    // Fly on, and begin again
    .to([fx("growth"), fx("tagline")], { opacity: 0, duration: 0.8 }, 14.6)
    .to(fx("plane"), { opacity: 0, duration: 1.1 }, 14.8)
    .to(s, { land: 0, duration: 1.3 }, 14.9)
    .to(s, { z: -70, x: 0, y: 0, duration: 2.3, ease: "power2.in" }, 14.7)
    .to(s, { yaw: 1.3, pitch: 0, duration: 2.2 }, 14.8)
    .to(s, { fade: 0, duration: 0.7 }, 16.3)
    .to(fx("dawn"), { opacity: 0.22, scale: 0.94, duration: 2.2 }, 14.8)
    .to(fx("passing"), { opacity: 0.4, duration: 2 }, 15);

  if (reduce) tl.time(13.4);
  return tl;
};

const HomePage = ({ registerUrl = "#webinar" }) => {
  const root = useRef(null);

  useLayoutEffect(() => {
    const main = root.current;
    const header = main.previousElementSibling;
    const overlap = () => { 
      const height = header ? header.offsetHeight : 0;
      main.style.marginTop = `-${height}px`;
      main.style.setProperty("--header", `${height}px`); // the scene starts below this
    };
    overlap();
    window.addEventListener("resize", overlap);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Canvases
    const scene = main.querySelector(fx("scene"));
    const backCanvas = scene.querySelector(fx("back"));
    const frontCanvas = scene.querySelector(fx("front"));
    const back = backCanvas.getContext("2d");
    const front = frontCanvas.getContext("2d");
    const view = { w: 1, h: 1, cx: 0, cy: 0, fit: 1, dpr: 1, narrow: false };
    const state = startState();
    const modelCanvas = scene.querySelector(fx("model"));
    let models = makeModels(modelCanvas);

    const draw = () => {
      if (!back || !front) return;
      [back, front].forEach((c) => {
        c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
        c.clearRect(0, 0, view.w, view.h);
      });
      drawTerrain(back, view, state);
      drawGlobe(back, view, state);
      drawClimb(back, view, state);
      if (models) models.draw(view, state);
      drawSparks(front, view, state);
    };

    const puffs = [11, 47, 83].map((seed) => {
      const canvas = document.createElement("canvas");
      paintCloud(canvas, { w: 320, h: 180, seed, strip: false });
      return canvas;
    });
    const strip = document.createElement("canvas");
    paintCloud(strip, { w: 1024, h: 224, seed: 29, strip: true });
    scene.querySelectorAll("[data-cloud]").forEach((canvas) => {
      const source = canvas.dataset.cloud === "strip" ? strip : puffs[Number(canvas.dataset.cloud)];
      canvas.width = source.width;
      canvas.height = source.height;
      const pen = canvas.getContext("2d");
      if (pen) pen.drawImage(source, 0, 0);
    });

    const layout = () => {
      const w = scene.clientWidth || 1;
      const h = scene.clientHeight || 1;
      const narrow = w < 1024 || w / h < 0.9; // same test as the CSS media query
      // Fit the globe, drone and ring into the space under the header and title.
      const title = scene.querySelector(fx("title"));
      const top = title.offsetTop + title.offsetHeight + 14;
      const floor = h * (narrow ? 0.5 : 0.8);
      const size = Math.min(w * (narrow ? 0.8 : 0.46), h * (narrow ? 0.5 : 0.92), (floor - top) / 0.7);
      Object.assign(view, {
        w, h, narrow,
        cx: w * (narrow ? 0.5 : 0.69),
        cy: Math.max(h * (narrow ? 0.3 : 0.45), top + size * 0.33),
        fit: size / 1000,
        dpr: Math.min(window.devicePixelRatio || 1, narrow ? 2 : 1.5),
      });
      [backCanvas, frontCanvas, modelCanvas].forEach((canvas) => {
        canvas.width = Math.round(w * view.dpr);
        canvas.height = Math.round(h * view.dpr);
      });
      scene.style.setProperty("--fit", view.fit.toFixed(4));
      scene.style.setProperty("--cy", `${view.cy.toFixed(1)}px`);
      draw();
    };
    layout();
    const resizeWatch = new ResizeObserver(layout);
    resizeWatch.observe(scene);
    resizeWatch.observe(scene.querySelector(fx("title"))); // re-fit when the font arrives

    // The hammer's name is redrawn once the page font has loaded
    let alive = true;
    if (document.fonts && document.fonts.load) {
      document.fonts.load("700 118px Sora", "tw\u0131nsky").then(() => {
        if (alive && models) { models.paintPrint(); draw(); }
      }).catch(() => {});
    }
    const onLost = (event) => { event.preventDefault(); models = null; };
    const onRestored = () => { models = makeModels(modelCanvas); draw(); };
    modelCanvas.addEventListener("webglcontextlost", onLost);
    modelCanvas.addEventListener("webglcontextrestored", onRestored);

    let removePointer = () => {};

    const ctx = gsap.context(() => {
      const story = buildStory(state, draw, reduce);
      draw();
      if (reduce) return;

      story.play();
      gsap.from(".twin_home_pg_reveal", { y: 40, opacity: 0, duration: 0.8, stagger: 0.12, delay: 0.2, ease: "power3.out" });

      ScrollTrigger.create({
        trigger: ".twin_home_pg_hero", start: "top bottom", end: "bottom top",
        onToggle: (self) => {
          story.paused(!self.isActive);
          scene.classList.toggle("twin_home_pg_fx_paused", !self.isActive);
        },
      });

      gsap.utils.toArray(".twin_home_pg_scene_title").forEach((title) => {
        gsap.from(title, { y: 70, opacity: 0, scrollTrigger: { trigger: title, start: "top 90%", end: "top 55%", scrub: true } });
      });

      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const lookY = gsap.quickTo(state, "lookY", { duration: 1.2, ease: "power3" });
        const lookX = gsap.quickTo(state, "lookX", { duration: 1.2, ease: "power3" });
        const onPointer = (event) => {
          lookY((event.clientX / window.innerWidth - 0.5) * 0.5);
          lookX((event.clientY / window.innerHeight - 0.5) * 0.24);
        };
        window.addEventListener("pointermove", onPointer, { passive: true });
        removePointer = () => window.removeEventListener("pointermove", onPointer);
      }
    }, main);

    return () => {
      alive = false;
      ctx.revert();
      modelCanvas.removeEventListener("webglcontextlost", onLost);
      modelCanvas.removeEventListener("webglcontextrestored", onRestored);
      if (models) models.dispose();
      removePointer();
      resizeWatch.disconnect();
      window.removeEventListener("resize", overlap);
    };
  }, []);

  return (
    <main ref={root} className="twin_home_pg_main">

      <section id="home" className="twin_home_pg_hero">
        <div className="twin_home_pg_visual"><Story /></div>
        <div className="twin_home_pg_content">
          <p className="twin_home_pg_reveal twin_home_pg_eyebrow">ZUPPA | DRONE SIMULATION PLATFORM</p>
          <h1 className="twin_home_pg_reveal twin_home_pg_heading">Physical testing shackles drones worldwide.</h1>
          <p className="twin_home_pg_reveal twin_home_pg_text">Experience smarter drone testing with TwinSky. Simulate, test and validate before real-world flight.</p>
          <div className="twin_home_pg_reveal twin_home_pg_buttons">
            <a href="#about" className="twin_home_pg_btn">Explore TwinSky</a>
          </div>
        </div>
      </section>

    </main>
  );
};

export default HomePage;
