// Hero: a small network drawn in 3D. Packets take the shortest live route between nodes.
// Take a node down and its traffic is rerouted; every packet is accounted for in the counters.
{
  const cv = document.getElementById("net"), hero = document.querySelector(".hero"), g = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = 96, PACKETS = 46, DOWN = 5;
  const out = { sent: 0, ok: 0, moved: 0 };
  const put = (id, v) => { document.getElementById(id).textContent = v.toLocaleString("en-US"); };

  const nodes = Array.from({ length: N }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    return { i, x: Math.cos(a) * r, y, z: Math.sin(a) * r, near: new Set(), down: 0, hit: 0, sx: 0, sy: 0, d: 0 };
  });
  const gap = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
  for (const a of nodes)
    for (const b of nodes.filter((n) => n !== a).sort((p, q) => gap(a, p) - gap(a, q)).slice(0, 4)) { a.near.add(b); b.near.add(a); }
  const edges = nodes.flatMap((a) => [...a.near].filter((b) => b.i > a.i).map((b) => [a, b]));

  function route(from, to) { // breadth-first search over live nodes
    const prev = new Map([[from, null]]), q = [from];
    for (const n of q) {
      if (n === to) { const path = []; for (let c = n; c !== from; c = prev.get(c)) path.unshift(c); return path; }
      for (const m of n.near) if (!m.down && !prev.has(m)) { prev.set(m, n); q.push(m); }
    }
    return null;
  }
  const any = () => { const up = nodes.filter((n) => !n.down); return up.length ? up[Math.random() * up.length | 0] : null; };

  const packets = [];
  function send() {
    const at = any(), to = any();
    if (!at || at === to) return;
    out.sent++;
    packets.push({ at, to, path: route(at, to), t: 0, v: 1.1 + Math.random() * 0.9, turned: false });
  }
  function move(p, dt) {
    if (p.to.down) { p.to = [...p.to.near].find((n) => !n.down) ?? p.to; p.path = null; p.turned = true; } // fail over to a neighbour
    if (p.path?.length && p.path.some((n) => n.down)) { p.path = null; p.turned = true; }
    if (!p.path) {
      p.t = 0;
      p.path = p.at.down || p.to.down ? null : route(p.at, p.to);
      if (!p.path) return true;                       // no route yet: the packet waits, it is not dropped
      if (p.turned) { out.moved++; p.turned = false; p.hot = 1.6; }
    }
    if (p.hot) p.hot = Math.max(0, p.hot - dt);
    if (!p.path.length) { p.to.hit = 1; out.ok++; return false; }
    p.t += dt * p.v;
    if (p.t >= 1) { p.at = p.path.shift(); p.t = 0; if (!p.path.length) { p.at.hit = 1; out.ok++; return false; } }
    return true;
  }
  const kill = (n) => { if (!n.down) n.down = DOWN; };

  let W = 0, H = 0, cx = 0, cy = 0, R = 0, spin = 0.5, tilt = -0.35, px = 0, py = 0;
  function size() {
    const k = Math.min(2, devicePixelRatio || 1);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    const slot = document.querySelector(".stage").getBoundingClientRect(), top = hero.getBoundingClientRect();
    cx = slot.left - top.left + slot.width / 2; cy = slot.top - top.top + slot.height / 2;
    R = Math.min(slot.width * 0.5, slot.height * 0.47);
    draw();
  }
  const dust = Array.from({ length: 1100 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 1100, r = Math.sqrt(1 - y * y), a = i * 2.399963 + 1;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const glow = (rgb) => {
    const c = document.createElement("canvas"); c.width = c.height = 96;
    const q = c.getContext("2d"), f = q.createRadialGradient(48, 48, 0, 48, 48, 48);
    f.addColorStop(0, `rgba(${rgb},.95)`); f.addColorStop(0.18, `rgba(${rgb},.42)`); f.addColorStop(1, `rgba(${rgb},0)`);
    q.fillStyle = f; q.fillRect(0, 0, 96, 96); return c;
  };
  const cool = glow("92,122,255"), warm = glow("255,96,48"), pale = glow("255,214,150");
  const spark = (img, x, y, r, a) => { g.globalAlpha = Math.min(1, a); g.drawImage(img, x - r, y - r, r * 2, r * 2); };
  const bend = (m, n) => { const x = (m.sx + n.sx) / 2, y = (m.sy + n.sy) / 2; return [x + (x - cx) * 0.13, y + (y - cy) * 0.13]; }; // lift links off the surface

  function draw() {
    g.clearRect(0, 0, W, H);
    const haze = g.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.75);
    haze.addColorStop(0, "rgba(47,75,255,.30)"); haze.addColorStop(0.55, "rgba(47,75,255,.13)"); haze.addColorStop(1, "rgba(47,75,255,0)");
    g.fillStyle = haze; g.fillRect(0, 0, W, H);
    const a = spin + px * 0.35, b = tilt + py * 0.25, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    for (const n of nodes) {
      const x = n.x * ca + n.z * sa, z = n.z * ca - n.x * sa, y = n.y * cb - z * sb, zz = z * cb + n.y * sb;
      const f = 3 / (3 - zz);
      n.sx = cx + x * R * f * 0.94; n.sy = cy + y * R * f * 0.94; n.d = (zz + 1) / 2;
    }
    g.globalCompositeOperation = "lighter";
    g.fillStyle = "#7f97ff";
    for (const [dx, dy, dz] of dust) {
      const x = dx * ca + dz * sa, z = dz * ca - dx * sa, y = dy * cb - z * sb, zz = z * cb + dy * sb, f = 3 / (3 - zz) * R * 0.94, s = zz > 0 ? 1.7 : 1.1;
      g.globalAlpha = zz > 0 ? 0.16 + zz * 0.5 : 0.1; g.fillRect(cx + x * f, cy + y * f, s, s);
    }
    g.globalAlpha = 1;
    for (const [m, n] of edges) {
      const bad = m.down || n.down, d = (m.d + n.d) / 2;
      g.strokeStyle = bad ? `rgba(255,107,61,${0.08 + d * 0.3})` : `rgba(126,152,255,${0.05 + d * d * 0.5})`;
      g.lineWidth = 0.6 + d * 0.9; g.setLineDash(bad ? [3, 5] : []);
      const [ex, ey] = bend(m, n); g.beginPath(); g.moveTo(m.sx, m.sy); g.quadraticCurveTo(ex, ey, n.sx, n.sy); g.stroke();
    }
    g.setLineDash([]);
    for (const p of packets) {
      const q = p.path?.[0] ?? p.at, tail = Math.max(0, p.t - 0.38), d = p.at.d + (q.d - p.at.d) * p.t;
      const [bx, by] = bend(p.at, q), at = (t) => { const u = 1 - t; return [u * u * p.at.sx + 2 * u * t * bx + t * t * q.sx, u * u * p.at.sy + 2 * u * t * by + t * t * q.sy]; };
      const c = p.hot ? "255,190,92" : "255,255,255";
      g.strokeStyle = `rgba(${c},${0.12 + d * 0.8})`; g.lineWidth = 1 + d * 2.4; g.lineCap = "round"; g.beginPath();
      for (let i = 0; i <= 5; i++) { const [x, y] = at(tail + (p.t - tail) * i / 5); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();
      const [x2, y2] = at(p.t); spark(p.hot ? pale : cool, x2, y2, 8 + d * 20, 0.2 + d * 0.8); g.globalAlpha = 1;
    }
    for (const n of [...nodes].sort((m, o) => m.d - o.d)) {
      const r = 1.6 + n.d * 4.2 + n.hit * 2.4;
      if (n.down) {
        const k = 1 - n.down / DOWN;
        g.strokeStyle = `rgba(255,107,61,${(1 - k) * (0.3 + n.d * 0.6)})`; g.lineWidth = 1.5;
        g.beginPath(); g.arc(n.sx, n.sy, r + Math.min(1, k * 3) * 26, 0, 7); g.stroke();
      }
      if (n.d > 0.3) { spark(n.down ? warm : cool, n.sx, n.sy, r * (n.down ? 9 : 5 + n.hit * 4), n.d * (n.down ? 0.95 : 0.7)); g.globalAlpha = 1; }
      g.fillStyle = n.down ? `rgba(255,107,61,${0.45 + n.d * 0.55})` : `rgba(${150 + n.d * 105 | 0},${170 + n.d * 85 | 0},255,${0.22 + n.d * 0.78})`;
      g.beginPath(); g.arc(n.sx, n.sy, r, 0, 7); g.fill();
    }
    g.globalCompositeOperation = "source-over";
  }
  function step(dt) {
    for (const n of nodes) { n.down = Math.max(0, n.down - dt); n.hit = Math.max(0, n.hit - dt * 3); }
    for (let i = packets.length - 1; i >= 0; i--) if (!move(packets[i], dt)) packets.splice(i, 1);
    if (packets.length < PACKETS) send();
  }
  function count() {
    put("ok", out.ok); put("moved", out.moved); put("dropped", out.sent - out.ok - packets.length);
    put("up", nodes.filter((n) => !n.down).length);
  }

  let last = 0, seen = false, idle = 2.5, touched = false, runFor = still ? 0 : Infinity, tick = 0, going = false;
  function frame(now) {
    if (!seen || runFor <= 0) { going = false; return; }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; // first timestamp can predate go()
    step(dt); runFor -= dt;
    if (!still) spin += dt * 0.09;
    if (!touched && (idle -= dt) <= 0) { idle = 5; const front = nodes.filter((n) => n.d > 0.72 && !n.down); if (front.length) kill(front[Math.random() * front.length | 0]); }
    if ((tick += dt) > 0.2) { tick = 0; count(); }
    draw(); requestAnimationFrame(frame);
  }
  const go = () => { if (going || !seen || runFor <= 0) return; going = true; last = performance.now(); requestAnimationFrame(frame); };

  const pick = (e) => {
    const box = cv.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    return nodes.filter((n) => n.d > 0.4).map((n) => [Math.hypot(n.sx - x, n.sy - y), n]).filter(([d]) => d < 30).sort((p, q) => p[0] - q[0])[0]?.[1];
  };
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (!still) { px = e.clientX / W - 0.5; py = e.clientY / H - 0.5; }
    cv.style.cursor = pick(e) ? "pointer" : "";
  });
  const act = () => { touched = true; if (still) runFor = 7; go(); };
  cv.addEventListener("click", (e) => { const n = pick(e); if (n) { kill(n); act(); } });
  document.getElementById("outage").addEventListener("click", () => {
    const c = nodes.filter((n) => !n.down).sort((p, q) => q.d - p.d)[0]; // front node and those around it
    if (c) nodes.slice().sort((p, q) => gap(c, p) - gap(c, q)).slice(0, 20).forEach(kill);
    act();
  });

  for (let i = 0; i < 400; i++) step(0.03); // start mid-traffic
  size(); count();
  new ResizeObserver(size).observe(hero);
  document.fonts?.ready.then(size);
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
  watch.observe(hero);
}
