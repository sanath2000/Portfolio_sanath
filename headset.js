// About: the headset projects each skill group. A beam swings from its front to the open row,
// and particles fly out of it to form the words. The rows are ordinary HTML, so nothing depends on this.
{
  const sec = document.getElementById("about"), cv = document.getElementById("beam"), g = cv.getContext("2d");
  const fig = sec.querySelector("figure"), lens = document.getElementById("cam"), panel = sec.querySelector(".rows"), rows = [...panel.children];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, HOLD = 6.5;
  let W = 0, H = 0, k = 1, now = 0, age = 9, seen = false, auto = !calm, last = 0, clock = 0, bits = [], aim = null, tilt = [0, 0], want = [0, 0], forming = false;

  const open = (i) => rows.forEach((r, j) => { r.classList.toggle("on", i === j); r.querySelector("button").setAttribute("aria-expanded", i === j); });
  const spot = (e) => { const r = e.getBoundingClientRect(), s = sec.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };

  function form(row) { // sample the big words into points, each reached by one particle
    const items = [...row.querySelectorAll("li")], box = spot(row.querySelector("ul")); bits = [];
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(box.w)); c.height = Math.max(1, Math.ceil(box.h) + 8);
    const q = c.getContext("2d", { willReadFrequently: true }), f = getComputedStyle(items[0]);
    q.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; q.textBaseline = "middle"; q.fillStyle = "#fff";
    if ("letterSpacing" in q) q.letterSpacing = f.letterSpacing;
    for (const li of items) { const r = spot(li); q.fillText(li.textContent, r.x - box.x, r.y - box.y + r.h / 2); }
    const d = q.getImageData(0, 0, c.width, c.height).data, pts = [];
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 120) pts.push([x, y]);
    const n = Math.min(pts.length, innerWidth < 720 ? 1100 : 2600);
    for (let i = 0; i < n; i++) { const [x, y] = pts[Math.random() * pts.length | 0]; bits.push([box.x + x, box.y + y, x / c.width * 0.7 + Math.random() * 0.25, (Math.random() - 0.5) * 90]); }
  }
  function show(i, byHand) {
    now = (i + rows.length) % rows.length; if (byHand) auto = false; open(now); age = 0; if (calm) requestAnimationFrame(() => draw(1));
    if (!calm && seen) { form(rows[now]); forming = true; rows.forEach((r) => r.classList.remove("forming")); rows[now].classList.add("forming"); }
  }
  rows.forEach((r, i) => r.querySelector("button").addEventListener("click", () => show(i, true)));

  function size() {
    // the open row is taller, so reserve the tallest state and the page never jumps
    panel.style.minHeight = ""; let most = 0; for (let i = 0; i < rows.length; i++) { open(i); most = Math.max(most, panel.offsetHeight); } open(now); panel.style.minHeight = most + "px";
    W = sec.clientWidth; H = sec.clientHeight; k = Math.min(1.5, devicePixelRatio || 1); cv.width = W * k; cv.height = H * k; aim = null; bits = [];
    rows.forEach((r) => r.classList.remove("forming")); forming = false; if (calm) draw(0);
  }

  function draw(dt) {
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    const c = spot(lens), px = c.x + c.w / 2, py = c.y + c.h / 2, to = spot(rows[now]);
    if (!aim) aim = { ...to }; const e = calm ? 1 : 1 - Math.exp(-dt * 7); for (const p in to) aim[p] += (to[p] - aim[p]) * e;
    const right = px > aim.x + aim.w, L = aim.x - 18, R = aim.x + aim.w + (right ? 14 : 0), T = aim.y + 2, B = aim.y + aim.h - 2, far = Math.hypot(R - px, (T + B) / 2 - py), power = 0.86 + (calm ? 0 : Math.sin(clock * 23) * 0.03 + Math.sin(clock * 3.1) * 0.05);
    g.globalCompositeOperation = "lighter";
    const corners = [[L, T], [R, T], [R, B], [L, B]].sort((a, b) => Math.atan2(a[1] - py, a[0] - px) - Math.atan2(b[1] - py, b[0] - px)), edge = right ? R : L, side = right || px < L, a = side ? [edge, T] : corners[0], b = side ? [edge, B] : corners[3];
    const f = g.createRadialGradient(px, py, 0, px, py, far); f.addColorStop(0, `rgba(170,200,255,${0.55 * power})`); f.addColorStop(0.12, `rgba(90,130,255,${0.30 * power})`); f.addColorStop(0.6, `rgba(60,95,255,${0.13 * power})`); f.addColorStop(1, "rgba(60,95,255,.05)");
    g.fillStyle = f; g.beginPath(); g.moveTo(px, py); g.lineTo(...a); g.lineTo(...b); g.fill();
    g.lineWidth = 1; for (let i = 0; i < 9; i++) { // rays sweeping inside the beam
      const u = calm ? i / 8 : (Math.sin(clock * (0.5 + i * 0.07) + i * 1.9) + 1) / 2; g.strokeStyle = `rgba(150,180,255,${i % 3 ? 0.10 : 0.22})`; g.beginPath(); g.moveTo(px, py); g.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); g.stroke();
    }
    const s = g.createLinearGradient(right ? R : L, 0, right ? L : R, 0); s.addColorStop(0, `rgba(70,105,255,${0.34 * power})`); s.addColorStop(1, "rgba(70,105,255,.06)"); g.fillStyle = s; g.fillRect(L, T, R - L, B - T);
    if (!calm) { g.fillStyle = "rgba(170,200,255,.10)"; g.fillRect(L, T + ((clock * 0.22) % 1) * (B - T), R - L, 2); }
    g.strokeStyle = "#9db4ff"; g.lineWidth = 2; for (const [x, y, sx, sy] of [[L, T, 1, 1], [R, T, -1, 1], [R, B, -1, -1], [L, B, 1, -1]]) { g.beginPath(); g.moveTo(x + sx * 18, y); g.lineTo(x, y); g.lineTo(x, y + sy * 18); g.stroke(); }
    for (let i = 0; i < 60; i++) { // dust drifting in the light
      const u = ((i * 0.618 + clock * 0.05 * (1 + i % 3)) % 1), v = (Math.sin(i * 12.9 + clock * 0.3) + 1) / 2, x = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v;
      g.fillStyle = `rgba(190,210,255,${0.5 * (1 - u)})`; g.fillRect(px + (x - px) * u, py + (y - py) * u, 1.6, 1.6);
    }
    if (bits.length && age < 2.1) {
      const fade = age < 1.45 ? 1 : 1 - (age - 1.45) / 0.65;
      for (const [x, y, wait, bend] of bits) {
        const u = Math.min(1, Math.max(0, (age - wait) / 0.55)); if (!u) continue; const q = 1 - (1 - u) ** 3, w = Math.sin(q * Math.PI);
        g.fillStyle = u < 1 ? `rgba(130,165,255,${0.75 * fade})` : `rgba(225,234,255,${0.8 * fade})`; g.fillRect(px + (x - px) * q, py + (y - py) * q + w * bend, 1.9, 1.9);
      }
    }
    const h = g.createRadialGradient(px, py, 0, px, py, 46); h.addColorStop(0, "#fff"); h.addColorStop(0.12, "rgba(190,210,255,.8)"); h.addColorStop(1, "rgba(60,95,255,0)"); g.fillStyle = h; g.fillRect(px - 46, py - 46, 92, 92);
    g.globalCompositeOperation = "source-over";
  }
  function frame(t) {
    if (!seen) return;
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; clock += dt; age += dt;
    if (forming && age > 1.2) { forming = false; rows[now].classList.remove("forming"); }
    if (auto && age > HOLD) show(now + 1);
    tilt = tilt.map((v, i) => v + (want[i] - v) * (1 - Math.exp(-dt * 5))); fig.style.transform = `perspective(1100px) rotateY(${tilt[0].toFixed(2)}deg) rotateX(${tilt[1].toFixed(2)}deg)`;
    draw(dt); requestAnimationFrame(frame);
  }
  sec.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { const r = sec.getBoundingClientRect(); want = [((e.clientX - r.left) / r.width - 0.7) * 4, (0.4 - (e.clientY - r.top) / r.height) * 2.5]; } });
  sec.classList.add("live"); size(); new ResizeObserver(() => { if (sec.clientWidth !== W || Math.abs(sec.clientHeight - H) > 1) size(); }).observe(sec); document.fonts?.ready.then(size);
  if (!calm) new IntersectionObserver(([e]) => {
    const was = seen; seen = e.isIntersecting; if (seen && !was) { last = performance.now(); if (age > 2) show(now); requestAnimationFrame(frame); }
  }, { threshold: 0.15 }).observe(sec);
}
