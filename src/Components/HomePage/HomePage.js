import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./HomePage.css";
import droneBody from "./drone-body.webp";
import droneRotor from "./drone-rotor.webp";

gsap.registerPlugin(ScrollTrigger);

const fx = (name) => `.twin_home_pg_fx_${name}`;

/* The four rotor discs, solved from the perspective of the product photo.
   Each matrix lays a flat 1000 x 1000 disc onto its motor, so the blades turn
   in the true plane of the aircraft. `art` picks the red or black hub. */
const ROTORS = [
  { id: 'rear-left', art: 0, spin: 1, m: [-0.56514, -0.00105955, 0, -0.000211629, 0.09259, -0.0581204, 0, 0.000515602, 0, 0, 1, 0, 638.063, 143.208, 0, 1] },
  { id: 'rear-right', art: 1, spin: -1, m: [-0.206053, -0.0765685, 0, 0.000551347, 0.792143, -0.0322505, 0, 0.000574957, 0, 0, 1, 0, 869.949, 254.728, 0, 1] },
  { id: 'front-left', art: 1, spin: -1, m: [-0.12871, 0.0572774, 0, -0.000522731, -0.551504, -0.00488677, 0, -0.000174737, 0, 0, 1, 0, 425.445, 130.561, 0, 1] },
  { id: 'front-right', art: 0, spin: 1, m: [-0.861754, 0.0406968, 0, -0.000671783, -0.280029, -0.0824824, 0, 0.000571291, 0, 0, 1, 0, 1359.18, 313.688, 0, 1] },
];

/* Clouds the camera flies through: heading (x, y), size, start offset, art. */
const PASSING_CLOUDS = [
  { x: -62, y: 10, size: 62, delay: 0, art: 0 },
  { x: 66, y: -16, size: 54, delay: -2.4, art: 1 },
  { x: -48, y: -26, size: 48, delay: -4.8, art: 2 },
  { x: 58, y: 26, size: 66, delay: -7.2, art: 0 },
  { x: -70, y: 30, size: 58, delay: -9.6, art: 1 },
];

/* Evenly scattered, fixed positions: no randomness, so every load matches. */
const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 61.8) % 100,
  top: 18 + ((i * 38.2) % 74),
  size: 3 + (i % 3) * 2,
  delay: -((i * 1.37) % 6),
  warm: i % 5 === 0,
}));

const TICKS = Array.from({ length: 72 }, (_, i) => i);
const LADDER = Array.from({ length: 25 }, (_, i) => i);

const badges = [
  { label: "Money", x: -400, y: -190, icon: <path d="M15 8.6c-.6-1.1-1.7-1.6-3-1.6-1.8 0-3.1.9-3.1 2.4 0 3.4 6.3 1.7 6.3 5.1 0 1.6-1.4 2.5-3.2 2.5-1.5 0-2.7-.7-3.2-1.9M12 5v14" /> },
  { label: "Time", x: -335, y: 215, icon: <path d="M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 8v4.3l2.8 1.7" /> },
  { label: "Drone pilot skills", x: 345, y: 215, icon: <path d="M5 10h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-3l-2-2h-4l-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM8 10V6M16 10V6M7 14h2M15 14h2" /> },
];

/* Bars stand on the simulation ring. x = centre, h = height, in ring units. */
const bars = [
  { x: -230, h: 110, lines: ["Savings"], icon: "M6 -9c-1.5-3-4-4-6.5-4-4 0-7 2-7 5.2 0 7.4 14 3.7 14 11 0 3.5-3 5.5-7 5.5-3.3 0-6-1.5-7-4.2M-.5 -17V13" },
  { x: 0, h: 190, lines: ["Resource", "utilisation"], icon: "M-12 0l8 9L13 -10" },
  { x: 230, h: 290, lines: ["Faster to", "market"], icon: "M0 -14a14 14 0 1 0 0 28 14 14 0 0 0 0-28zM0 -8V1l6 4" },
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
  globe: 0, spin: 0, wrap: 0, burst: 0, tension: 0, scale: 0.6,
  reveal: 0, rise: 0, land: 0, flight: 0, travel: 0, turn: 0, speed: 0,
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

/* A slowly turning wireframe earth that flies apart when the chains break. */
const drawGlobe = (ctx, view, s) => {
  const alpha = s.globe * (1 - smooth(0, 0.62, s.burst));
  if (alpha <= 0.004) return;
  const { cx, cy, fit } = view;
  const radius = 305 * fit * (0.8 + s.globe * 0.2) * (1 + s.burst * 1.5);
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

/* Two steel link sprites: one seen face on, one seen edge on. */
const makeLinks = () =>
  [false, true].map((edge) => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 80;
    const c = canvas.getContext("2d");
    if (!c) return canvas;
    const steel = c.createLinearGradient(0, 8, 0, 72);
    steel.addColorStop(0, "#f3f6ff");
    steel.addColorStop(0.3, "#97a3c6");
    steel.addColorStop(0.55, "#46527a");
    steel.addColorStop(0.8, "#7f8cb4");
    steel.addColorStop(1, "#d8935a");
    const oval = (inset, width, style) => {
      const r = 27 - inset;
      c.beginPath();
      c.arc(37, 40, r, Math.PI / 2, -Math.PI / 2);
      c.arc(91, 40, r, -Math.PI / 2, Math.PI / 2);
      c.closePath();
      c.lineWidth = width;
      c.strokeStyle = style;
      c.stroke();
    };
    c.lineCap = "round";
    if (edge) {
      const bar = (width, style, y) => {
        c.beginPath();
        c.moveTo(16, y);
        c.lineTo(112, y);
        c.lineWidth = width;
        c.strokeStyle = style;
        c.stroke();
      };
      bar(21, "#0a1024", 40);
      const thin = c.createLinearGradient(0, 30, 0, 50);
      thin.addColorStop(0, "#eef2ff");
      thin.addColorStop(0.45, "#7d89b0");
      thin.addColorStop(1, "#2f3a5e");
      bar(16, thin, 40);
      bar(2.5, "rgba(255,255,255,.75)", 35.5);
    } else {
      oval(0, 19, "#0a1024");
      oval(0, 14, steel);
      oval(-3.5, 2, "rgba(255,255,255,.6)");
    }
    return canvas;
  });

/* Three loops of chain in 3D. Each link knows its place, depth and blast path. */
const PER_CHAIN = 44;
const CHAIN = [0, 56, -56].flatMap((tilt, n) =>
  Array.from({ length: PER_CHAIN }, (_, i) => {
    const id = n * PER_CHAIN + i;
    return {
      n, i, id,
      lean: (tilt * Math.PI) / 180,
      radius: [430, 358, 358][n],
      vx: (chance(id, 1) - 0.5) * 1500,
      vy: (chance(id, 2) - 0.56) * 1100,
      vz: 0.4 + chance(id, 3) * 3.4,
      roll: (chance(id, 4) - 0.5) * 15,
    };
  })
);

const placeLink = (link, turn, tension) => {
  const at = (step) => {
    const a = ((link.i + step) / PER_CHAIN) * Math.PI * 2 + turn;
    const r = link.radius * (1 - tension * 0.05);
    const flatY = Math.sin(a) * r * 0.3;
    const flatX = Math.cos(a) * r;
    return [
      flatX * Math.cos(link.lean) - flatY * Math.sin(link.lean),
      flatX * Math.sin(link.lean) + flatY * Math.cos(link.lean),
      Math.sin(a),
    ];
  };
  const p = at(0);
  const q = at(0.5);
  return { x: p[0], y: p[1], z: p[2], angle: Math.atan2(q[1] - p[1], q[0] - p[0]) };
};

const drawChains = (ctx, view, s, art, front) => {
  if (s.wrap <= 0 || s.burst >= 1) return;
  const { cx, cy, fit } = view;
  const size = (s.scale / 0.72) * fit;
  CHAIN.forEach((link) => {
    const arrive = clamp01(s.wrap * 1.5 - (link.i / PER_CHAIN) * 0.42 - link.n * 0.04);
    if (arrive <= 0) return;
    const p = placeLink(link, link.n * 0.7 + (1 - arrive) * 1.6, s.tension);
    const inFront = p.z > 0 || (s.burst > 0.05 && link.vz > 2);
    if (inFront !== front) return;
    const b = s.burst;
    const out = 1 + (1 - arrive) * 1.1;
    const near = (1 + p.z * 0.2) * (1 + b * link.vz);
    const x = cx + (p.x * out + link.vx * b) * size;
    const y = cy + (p.y * out + link.vy * b + 620 * b * b) * size;
    const k = size * near * 0.5;
    ctx.globalAlpha = arrive * (p.z > 0 ? 1 : 0.6) * (1 - smooth(0.55, 1, b));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.angle + link.roll * b);
    ctx.scale(k, k * (b ? Math.max(0.25, Math.abs(Math.cos(b * link.roll))) : 1));
    ctx.drawImage(art[link.i % 2], -64, -40);
    ctx.restore();
  });
  ctx.globalAlpha = 1;
};

const drawSparks = (ctx, view, s) => {
  const { cx, cy, fit, w, h } = view;
  if (s.burst > 0 && s.burst < 0.95) {
    const b = s.burst;
    ctx.lineCap = "round";
    for (let i = 0; i < 110; i += 1) {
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
  }
  if (s.speed > 0.01) {
    const long = Math.hypot(w, h);
    for (let i = 0; i < 70; i += 1) {
      const a = chance(i, 21) * Math.PI * 2;
      const run = (chance(i, 22) + s.travel * 0.32) % 1;
      const r1 = long * (0.16 + run * run * 0.75);
      const r2 = r1 + long * (0.03 + run * 0.16) * s.speed;
      ctx.globalAlpha = s.speed * run * 0.5;
      ctx.lineWidth = 0.8 + run * 1.8;
      ctx.strokeStyle = i % 4 ? "#a9beff" : "#ffc68a";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
};

/* ---------- Pieces ---------- */

const Drone = () => {
  const rotor = ({ id, art, spin, m }) => (
    <div className="twin_home_pg_fx_rotor" key={id} style={{ transform: `matrix3d(${m.join(",")})` }}>
      <div
        className="twin_home_pg_fx_blades twin_home_pg_fx_still"
        style={{ backgroundImage: `url("${droneRotor}")`, "--frame": art }}
      />
      <div className="twin_home_pg_fx_spin">
        <div
          className={`twin_home_pg_fx_blades twin_home_pg_fx_turning${spin < 0 ? " twin_home_pg_fx_reverse" : ""}`}
          style={{ backgroundImage: `url("${droneRotor}")`, "--frame": art + 2 }}
        />
        <i />
      </div>
    </div>
  );
  return (
    <div className="twin_home_pg_fx_drone" style={{ "--body": `url("${droneBody}")` }}>
      {ROTORS.slice(0, 2).map(rotor)}
      <img src={droneBody} alt="" width="1000" height="541" draggable="false" />
      <div className="twin_home_pg_fx_light twin_home_pg_fx_night" />
      <div className="twin_home_pg_fx_light twin_home_pg_fx_warm" />
      <div className="twin_home_pg_fx_light twin_home_pg_fx_holo" />
      <div className="twin_home_pg_fx_mounts"><i /><i /><i /><i /></div>
      <div className="twin_home_pg_fx_lens" />
      {ROTORS.slice(2).map(rotor)}
    </div>
  );
};

const Hammer = () => (
  <svg className="twin_home_pg_fx_hammer" viewBox="0 0 460 760">
    <defs>
      <linearGradient id="twinHammerHead" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a56c4" /><stop offset=".22" stopColor="#1b2b7e" />
        <stop offset=".75" stopColor="#101a56" /><stop offset="1" stopColor="#0a1038" />
      </linearGradient>
      <linearGradient id="twinHammerSteel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" /><stop offset=".3" stopColor="#aab6d8" />
        <stop offset=".6" stopColor="#56628a" /><stop offset="1" stopColor="#c08a58" />
      </linearGradient>
      <linearGradient id="twinHammerGrip" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a85a1c" /><stop offset=".35" stopColor="#ffc07a" />
        <stop offset=".7" stopColor="#e08a35" /><stop offset="1" stopColor="#7d3f10" />
      </linearGradient>
    </defs>
    <rect x="208" y="170" width="44" height="580" rx="20" fill="url(#twinHammerGrip)" />
    <path d="M208 560h44M208 590h44M208 620h44M208 650h44" stroke="#7d3f10" strokeWidth="6" opacity=".7" />
    <rect x="52" y="30" width="356" height="170" rx="16" fill="url(#twinHammerHead)" />
    <path d="M66 42H394" stroke="#9db4ff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
    <rect x="8" y="14" width="62" height="202" rx="18" fill="url(#twinHammerSteel)" />
    <rect x="390" y="14" width="62" height="202" rx="18" fill="url(#twinHammerSteel)" />
    <text x="230" y="138" textAnchor="middle">{"tw\u0131nsky"}</text>
    <path d="M178 74h14M200 74h14" stroke="#f9a23e" strokeWidth="9" strokeLinecap="round" />
  </svg>
);

const Growth = () => (
  <svg className="twin_home_pg_fx_growth" viewBox="-500 -500 1000 600">
    <defs>
      <linearGradient id="twinBarFront" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7f9dff" stopOpacity=".95" /><stop offset="1" stopColor="#2f4cc8" stopOpacity=".62" />
      </linearGradient>
      <linearGradient id="twinBarSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4562d8" /><stop offset="1" stopColor="#1a2b80" stopOpacity=".7" />
      </linearGradient>
      <linearGradient id="twinArrow" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#f9a23e" stopOpacity=".2" /><stop offset=".5" stopColor="#f9a23e" /><stop offset="1" stopColor="#ffd3a0" />
      </linearGradient>
    </defs>
    {bars.map(({ x, h, lines, icon }) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <g className="twin_home_pg_fx_bar">
          <path d={`M65 0l34 -20V${-h - 20}L65 ${-h}z`} fill="url(#twinBarSide)" />
          <path d={`M-65 ${-h}l34 -20H99L65 ${-h}z`} fill="#b9caff" />
          <path d={`M-65 0V${-h}H65V0z`} fill="url(#twinBarFront)" stroke="#c4d2ff" strokeWidth="2" />
        </g>
        <g className="twin_home_pg_fx_info">
          <circle cy={-h / 2} r="34" fill="#0c1431" />
          <path d={icon} transform={`translate(0 ${-h / 2})`} fill="none" stroke="#f9a23e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <text textAnchor="middle">
            {lines.map((line, i) => (
              <tspan key={line} x="0" dy={i ? "1.15em" : "1.7em"}>{line}</tspan>
            ))}
          </text>
        </g>
      </g>
    ))}
    <path className="twin_home_pg_fx_arrow" d="M-400 -165Q60 -200 205 -392" pathLength="1" fill="none" stroke="url(#twinArrow)" strokeWidth="13" strokeLinecap="round" />
    <path className="twin_home_pg_fx_head" d="M228 -424l-52 25 41 32z" fill="#ffd3a0" />
    <text className="twin_home_pg_fx_earn" x="120" y="-392" textAnchor="end">Earnings</text>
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

      <div className="twin_home_pg_fx_rig">
        <div className="twin_home_pg_fx_look">
          <div className="twin_home_pg_fx_approach">
            <div className="twin_home_pg_fx_halo" />
            <div className="twin_home_pg_fx_yaw">
              <div className="twin_home_pg_fx_pitch">
                <div className="twin_home_pg_fx_bob"><Drone /></div>
              </div>
            </div>
            <div className="twin_home_pg_fx_particles">
              {PARTICLES.map((p) => (
                <i
                  key={`${p.left}-${p.top}`}
                  className={p.warm ? "twin_home_pg_fx_orange" : undefined}
                  style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s` }}
                />
              ))}
            </div>
            <svg className="twin_home_pg_fx_lock" viewBox="0 0 1000 620">
              <path d="M40 90V30H100M900 30H960V90M960 530V590H900M100 590H40V530" />
            </svg>
          </div>
        </div>
      </div>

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
        <div className="twin_home_pg_fx_strike"><Hammer /></div>
        <div className="twin_home_pg_fx_wave" />
        <div className="twin_home_pg_fx_flash" />
      </div>

      {badges.map((b) => (
        <div key={b.label} className="twin_home_pg_fx_badge" style={{ "--x": b.x, "--y": b.y }}>
          <div>
            <svg viewBox="0 0 24 24">{b.icon}</svg>
            <span>{b.label}</span>
          </div>
        </div>
      ))}
    </div>

    <div className="twin_home_pg_fx_ladder">
      <svg viewBox="0 0 40 480">
        {LADDER.map((i) => <line key={i} x1={i % 4 ? 26 : 12} x2="40" y1={i * 20} y2={i * 20} />)}
      </svg>
      <i />
    </div>
    <div className="twin_home_pg_fx_vignette" />
    <p className="twin_home_pg_fx_title">Physical testing shackles drones worldwide</p>
  </div>
);

/* ---------- Timelines ---------- */

/* One 26 second loop. It ends on exactly the values it starts with.
   0 emerge · 2.4 chained · 6.6 smash · 8.4 launch · 10 simulate · 17 grow · 22.6 return */
const buildStory = (s, draw, reduce) => {
  gsap.set(fx("approach"), { x: 0, y: 40, scale: 0.18, opacity: 0.08 });
  gsap.set(fx("yaw"), { transformPerspective: 1800, rotationY: -9, rotationZ: 1.2 });
  gsap.set(fx("pitch"), { transformPerspective: 1800, rotationX: 0 });
  gsap.set(fx("plane"), { transformPerspective: 1500, rotationX: 75, scale: 0.3, opacity: 0 });
  gsap.set(fx("strike"), { x: 900, y: 130, rotation: 62, opacity: 0, transformOrigin: "50% 96%" });
  gsap.set(fx("still"), { opacity: 0 });
  gsap.set([fx("title"), fx("holo"), fx("particles"), fx("ladder"), fx("lock"), fx("growth"), fx("flash"), fx("wave")], { opacity: 0 });
  gsap.set(`${fx("badge")} > div`, { opacity: 0, scale: 0.2 });
  gsap.set(fx("passing"), { opacity: 0.6 });
  gsap.set(fx("dawn"), { opacity: 0.45, scale: 0.94 });
  gsap.set(fx("bar"), { scaleY: 0, transformOrigin: "50% 100%" });
  gsap.set([fx("info"), fx("head"), fx("earn")], { opacity: 0 });
  gsap.set(fx("arrow"), { strokeDasharray: 1, strokeDashoffset: 1 });

  const tl = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: "sine.inOut" }, onUpdate: draw });
  const HIT = 6.6;

  // Emerge from the distance
  tl.to(fx("approach"), { scale: 0.72, y: 0, duration: 4.2, ease: "power2.out" }, 0)
    .to(fx("approach"), { opacity: 1, duration: 1.8 }, 0.1)
    .to(fx("dawn"), { opacity: 1, scale: 1, duration: 4 }, 0)
    .to(fx("passing"), { opacity: 0.15, duration: 3 }, 0.6)
    .to(fx("yaw"), { rotationY: 6, rotationZ: -1, duration: 5.4 }, 0)
    .to(s, { spin: 3.2, duration: 10, ease: "none" }, 0)

    // Shackled: earth, chains, burdens. The propellers are forced to a stop.
    .to(fx("title"), { opacity: 1, duration: 0.8 }, 1.6)
    .to(s, { globe: 1, duration: 1.5 }, 2)
    .set(s, { scale: 0.72 }, 2.4)
    .to(s, { wrap: 1, duration: 2.1, ease: "power2.inOut" }, 2.5)
    .to(`${fx("badge")} > div`, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.4, ease: "back.out(2.2)" }, 3.7)
    .to(fx("spin"), { opacity: 0, duration: 0.5 }, 4.3)
    .to(fx("still"), { opacity: 1, duration: 0.5 }, 4.3)
    .to(s, { tension: 1, duration: 0.5, ease: "power3.in" }, 4.4)
    .to(fx("pitch"), { x: 7, rotationX: -4, duration: 0.09, repeat: 13, yoyo: true, ease: "none" }, 4.9)

    // The TwinSky hammer
    .to(fx("strike"), { opacity: 1, duration: 0.3 }, 5.1)
    .to(fx("strike"), { x: 470, y: 60, rotation: 48, duration: 1, ease: "power3.out" }, 5.1)
    .to(fx("camera"), { scale: 1.06, duration: 1.2 }, 5.3)
    .to(fx("strike"), { x: 300, y: 20, rotation: -30, duration: 0.3, ease: "power4.in" }, HIT - 0.3)

    // Impact, then a slow-motion breath while the propellers wake
    .fromTo(fx("flash"), { opacity: 1, scale: 0.5 }, { opacity: 0, scale: 1.7, duration: 1, ease: "power2.out", immediateRender: false }, HIT)
    .fromTo(fx("wave"), { opacity: 0.95, scale: 0.05 }, { opacity: 0, scale: 1, duration: 1.3, ease: "power3.out", immediateRender: false }, HIT)
    .to(fx("camera"), { keyframes: { x: [0, -22, 17, -12, 8, -4, 0], y: [0, 14, -11, 8, -5, 2, 0] }, duration: 0.6, ease: "none" }, HIT)
    .to(s, { burst: 0.26, duration: 0.22, ease: "power3.out" }, HIT)
    .to(s, { burst: 0.42, duration: 1.1, ease: "none" }, HIT + 0.22)
    .to(s, { burst: 1, duration: 0.9, ease: "power1.in" }, HIT + 1.32)
    .to(`${fx("badge")} > div`, { opacity: 0, scale: 2.1, duration: 0.45, ease: "power2.out" }, HIT)
    .to(fx("title"), { opacity: 0, duration: 0.35 }, HIT)
    .to(fx("strike"), { x: 760, y: 200, rotation: 20, opacity: 0, duration: 1.2, ease: "power2.inOut" }, HIT + 0.35)
    .to(fx("still"), { opacity: 0, duration: 0.7 }, HIT + 0.5)
    .to(fx("spin"), { opacity: 1, duration: 0.7 }, HIT + 0.5)
    .to(fx("approach"), { y: 26, scale: 0.68, duration: 1.4 }, HIT + 0.2)

    // Launch straight at the viewer
    .to(fx("approach"), { y: -20, scale: 1.4, duration: 1.1, ease: "power3.in" }, 8.1)
    .to(fx("pitch"), { rotationX: 15, duration: 1.1 }, 8.1)
    .to(fx("yaw"), { rotationY: -7, rotationZ: 3, duration: 1.5 }, 8)
    .to(fx("camera"), { scale: 1.12, duration: 1.1, ease: "power2.in" }, 8.1)
    .to(fx("passing"), { opacity: 1, duration: 0.7 }, 8)
    .to(s, { speed: 1, duration: 0.9, ease: "power2.in" }, 8.1)
    .to(s, { travel: 11, duration: 4.4, ease: "power2.out" }, 8.1)
    .to(s, { speed: 0, duration: 1.5 }, 9.3)
    .to(fx("approach"), { y: 0, scale: 0.94, duration: 2.3, ease: "power2.out" }, 9.25)
    .to(fx("camera"), { scale: 1, duration: 2.6 }, 9.25)

    // Simulation: ring, terrain, particles, targeting frame
    .to(fx("plane"), { opacity: 1, scale: 1, duration: 1.7, ease: "power3.out" }, 9.9)
    .to(s, { land: 1, duration: 0.6 }, 10)
    .to(s, { reveal: 1, duration: 3, ease: "power1.inOut" }, 10)
    .to(s, { rise: 1, duration: 3 }, 10.6)
    .to(fx("holo"), { opacity: 1, duration: 2 }, 10.2)
    .to([fx("particles"), fx("ladder")], { opacity: 0.8, duration: 1.4 }, 10.8)
    .fromTo(fx("lock"), { opacity: 0, scale: 1.16 }, { opacity: 0.7, scale: 1, duration: 1, ease: "power3.out", immediateRender: false }, 11.4)
    .to(fx("dawn"), { opacity: 0.7, duration: 2.4 }, 10.4)

    // Cinematic flight
    .to(s, { travel: 25, duration: 10.6, ease: "sine.inOut" }, 12.5)
    .to(s, { flight: 1, duration: 2.4 }, 12.4)
    .to(s, { turn: 0.05, duration: 3 }, 12)
    .to(fx("pitch"), { rotationX: 7, duration: 3 }, 9.6)
    .to(fx("yaw"), { rotationY: 9, rotationZ: -2.2, duration: 4.2 }, 10.4)
    .to(fx("dawn"), { opacity: 1, scale: 1.1, duration: 3 }, 13)
    .to(fx("passing"), { opacity: 0.75, duration: 1.6 }, 11.8)
    .to(fx("passing"), { opacity: 0.16, duration: 1.6 }, 15.4)

    // Growth rises out of the simulation
    .to([fx("lock"), fx("particles"), fx("ladder")], { opacity: 0, duration: 0.7 }, 16.2)
    .to(fx("approach"), { x: 290, y: -165, scale: 0.55, duration: 2.6, ease: "power2.inOut" }, 16.5)
    .to(fx("yaw"), { rotationY: -5, rotationZ: -4, duration: 2.6 }, 16.4)
    .set(fx("growth"), { opacity: 1 }, 17.2)
    .to(fx("bar"), { scaleY: 1, duration: 1, stagger: 0.45, ease: "back.out(1.4)" }, 17.2)
    .to(fx("info"), { opacity: 1, duration: 0.5, stagger: 0.45 }, 17.8)
    .to(fx("arrow"), { strokeDashoffset: 0, duration: 1.9, ease: "power1.inOut" }, 17.6)
    .to([fx("head"), fx("earn")], { opacity: 1, duration: 0.4 }, 19.4)

    // Return to the horizon and start again
    .to(fx("growth"), { opacity: 0, duration: 1 }, 22.4)
    .to([fx("plane"), fx("holo")], { opacity: 0, duration: 1.4 }, 22.6)
    .to(s, { land: 0, rise: 0, duration: 2 }, 22.8)
    .to(fx("approach"), { x: 0, y: 40, scale: 0.18, duration: 3.4 }, 22.6)
    .to(fx("approach"), { opacity: 0.08, duration: 1.6, ease: "sine.in" }, 24.4)
    .to(fx("yaw"), { rotationY: -9, rotationZ: 1.2, duration: 3.4 }, 22.6)
    .to(fx("pitch"), { rotationX: 0, x: 0, duration: 3 }, 22.6)
    .to(fx("dawn"), { opacity: 0.45, scale: 0.94, duration: 3.3 }, 22.7)
    .to(fx("passing"), { opacity: 0.6, duration: 2.6 }, 23.4);

  if (reduce) tl.time(14.6);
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
    const linkArt = makeLinks();

    const draw = () => {
      if (!back || !front) return;
      [back, front].forEach((c) => {
        c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
        c.clearRect(0, 0, view.w, view.h);
      });
      drawTerrain(back, view, state);
      drawGlobe(back, view, state);
      drawChains(back, view, state, linkArt, false);
      drawChains(front, view, state, linkArt, true);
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
      [backCanvas, frontCanvas].forEach((canvas) => {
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
        gsap.set(fx("look"), { transformPerspective: 1600 });
        const lookY = gsap.quickTo(fx("look"), "rotationY", { duration: 1.2, ease: "power3" });
        const lookX = gsap.quickTo(fx("look"), "rotationX", { duration: 1.2, ease: "power3" });
        const onPointer = (event) => {
          lookY((event.clientX / window.innerWidth - 0.5) * 9);
          lookX((event.clientY / window.innerHeight - 0.5) * -6);
        };
        window.addEventListener("pointermove", onPointer, { passive: true });
        removePointer = () => window.removeEventListener("pointermove", onPointer);
      }
    }, main);

    return () => {
      ctx.revert();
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
          <h1 className="twin_home_pg_reveal twin_home_pg_heading">Simulate First.<br />Fly with Confidence.</h1>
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
