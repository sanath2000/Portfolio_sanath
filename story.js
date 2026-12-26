// Scroll journey: one cloud of GPU particles morphs through four shapes as you scroll.
// Without WebGL, or with reduced motion, the same four facts show as a plain row.
const box = document.getElementById("story"), cv = document.getElementById("storycv"), steps = [...box.querySelectorAll(".step")];

function shapes(n, map) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r2 = (a) => (rnd() - 0.5) * a;
  const make = (fn) => { const p = new Float32Array(n * 3), c = new Uint8Array(n * 3); for (let i = 0; i < n; i++) { const [x, y, z, r, g, b] = fn(i); p.set([x, y, z], i * 3); c.set([r, g, b], i * 3); } return { p, c }; };
  const racks = make(() => { // rows of servers with status lights
    const X = (rnd() * 4 | 0) - 1.5, Z = (rnd() * 2 | 0) - 0.5, U = (rnd() * 9 | 0), cx = X * 1.08, cz = Z * 2.1, cy = -1.55 + U * 0.39, w = 0.36, h = 0.14, d = 0.42;
    if (rnd() < 0.16) return [cx - 0.26 + (rnd() * 5 | 0) * 0.075 + r2(0.02), cy + r2(0.02), cz + d + 0.01, ...(rnd() < 0.85 ? [70, 255, 170] : [255, 190, 80])];
    const e = rnd() * 3 | 0, s = () => rnd() < 0.5 ? -1 : 1, t = r2(2);
    return [cx + w * (e === 0 ? t : s()), cy + h * (e === 1 ? t : s()), cz + d * (e === 2 ? t : s()), 70, 105, 255];
  });
  const bars = []; let v = 0; // an illustrative price series, not real data
  for (let i = 0; i < 38; i++) { const o = v; v += r2(0.62) + 0.045; bars.push([o, v, Math.max(o, v) + rnd() * 0.22, Math.min(o, v) - rnd() * 0.22]); }
  const mid = (Math.max(...bars.map((b) => b[2])) + Math.min(...bars.map((b) => b[3]))) / 2, tall = 3.5 / (Math.max(...bars.map((b) => b[2])) - Math.min(...bars.map((b) => b[3])));
  const chart = make(() => {
    if (rnd() < 0.1) { const row = rnd() * 9 | 0; return [r2(4.7), -1.95, -1.2 + row * 0.3, 50, 70, 190]; }
    const i = rnd() * 38 | 0, [o, c, hi, lo] = bars[i], x = (i - 18.5) * 0.12, up = c >= o, col = up ? [50, 235, 150] : [255, 95, 60];
    if (rnd() < 0.14) return [x + r2(0.01), (lo + rnd() * (hi - lo) - mid) * tall, r2(0.01), ...col];
    const a = Math.min(o, c), b = Math.max(o, c, a + 0.03);
    return [x + r2(0.085), (a + rnd() * (b - a) - mid) * tall, r2(0.5), ...col];
  });
  const agent = make(() => { // the CIO agent from the committee room
    const k = rnd(), u = rnd() * 6.2832, q = r2(2), s = Math.sqrt(1 - q * q);
    if (k < 0.52) { const x = Math.cos(u) * s, z = Math.sin(u) * s; if (z > 0.55 && Math.abs(q + 0.02) < 0.5 && Math.abs(x) < 0.78) return [x * 1.3, 0.75 + q * 1.1, z * 1.15 - 0.1, 26, 34, 110]; return [x * 1.38, 0.75 + q * 1.15, z * 1.2, 150, 172, 255]; }
    if (k < 0.62) { const e = rnd() < 0.5 ? -1 : 1; const a = Math.sqrt(rnd()); return [e * 0.42 + Math.cos(u) * a * 0.15, 0.86 + Math.sin(u) * a * 0.22, 1.2, 255, 255, 255]; }
    if (k < 0.66) return [((rnd() * 7 | 0) - 3) * 0.12 + r2(0.05), 0.35 + r2(0.16), 1.14, 120, 160, 255];
    if (k < 0.70) { const t = rnd(); return [r2(0.36) * (1 - Math.abs(t - 0.35)), -0.75 - t * 0.85, 0.95 - t * -0.12, 255, 107, 61]; }
    const t = rnd(), w = 0.45 + Math.sin(t * 1.5) * 1.15; return [Math.cos(u) * w, -0.55 - t * 1.4, Math.sin(u) * w * 0.7, 47, 75, 255];
  });
  const { width: W, height: H, data } = map;
  const face = make(() => {
    for (;;) {
      const x = rnd() * W, y = rnd() * H, k = ((y | 0) * W + (x | 0)) * 4; if (data[k + 3] < 128) continue;
      const l = data[k] / 255; if (rnd() > 0.22 + l * 0.78) continue;
      const m = 0.12 + Math.pow(l, 1.7) * 0.88;
      return [(x / W - 0.5) * 3.55, (0.5 - y / H) * 4.4, l * 0.45 - 0.2, 40 * (1 - m) + 255 * m * 0.93, 60 * (1 - m) + 255 * m * 0.95, 190 * (1 - m) + 255 * m];
    }
  });
  return [racks, chart, agent, face];
}

async function start() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js");
  const gl = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: "high-performance" });
  const img = new Image(); img.src = "Images/portrait-map.png"; await img.decode();
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const n = innerWidth < 720 ? 30000 : 60000, set = shapes(n, g.getImageData(0, 0, c.width, c.height));

  const geo = new THREE.BufferGeometry(), seeds = new Float32Array(n).map(() => Math.random());
  set.forEach((s, i) => { geo.setAttribute(i ? `p${i}` : "position", new THREE.BufferAttribute(s.p, 3)); geo.setAttribute(`c${i}`, new THREE.BufferAttribute(s.c, 3, true)); });
  geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  const U = { at: { value: 0 }, time: { value: 0 }, scale: { value: 1 }, shift: { value: new THREE.Vector2() }, fit: { value: 1 }, pointer: { value: new THREE.Vector2(9, 9) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 p1, p2, p3, c0, c1, c2, c3; attribute float seed;
      uniform float at, time, scale, fit; uniform vec2 shift, pointer; varying vec3 vc; varying float va;
      vec3 turn(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
      void main() {
        float k = min(floor(at), 2.0), f = at - k, d = seed * 0.4, t = smoothstep(d, d + 0.6, f);
        float sway = sin(time * 0.35);
        vec3 a = k < 0.5 ? turn(position, 0.62 + sway * 0.16) : k < 1.5 ? turn(p1, -0.42 + sway * 0.12) : turn(p2, sway * 0.32);
        vec3 b = k < 0.5 ? turn(p1, -0.42 + sway * 0.12) : k < 1.5 ? turn(p2, sway * 0.32) : turn(p3, sway * 0.14);
        vec3 p = mix(a, b, t); float fly = sin(t * 3.14159);
        float r = seed * 6.2832 + time * 0.4;
        p += fly * vec3(cos(r + p.y * 1.7), sin(r * 1.3 + p.x), sin(r)) * (0.5 + seed * 1.5);
        p += 0.012 * vec3(sin(time * 1.4 + seed * 40.0), cos(time * 1.2 + seed * 50.0), 0.0);
        p = p * fit + vec3(shift, 0.0);
        vec2 away = p.xy - pointer; float near = exp(-dot(away, away) * 5.0); p.xy += normalize(away + 0.0001) * near * 0.3; p.z += near * 0.5;
        vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m;
        vec3 ca = k < 0.5 ? c0 : k < 1.5 ? c1 : c2, cb = k < 0.5 ? c1 : k < 1.5 ? c2 : c3;
        vc = mix(ca, cb, t) + fly * vec3(0.05, 0.1, 0.3); va = 0.5 + 0.35 * sin(time * 2.0 + seed * 60.0) * step(0.8, seed);
        gl_PointSize = scale * (1.0 + step(0.985, seed) * 1.2) / -m.z;
      }`,
    fragmentShader: `varying vec3 vc; varying float va; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vc, va * smoothstep(0.5, 0.12, d)); }`,
  });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 40), cloud = new THREE.Points(geo, mat);
  scene.background = new THREE.Color("#090a0f"); cloud.frustumCulled = false; scene.add(cloud); cam.position.z = 8;
  let half = [1, 1];
  const size = () => {
    const w = cv.parentElement.clientWidth, h = cv.parentElement.clientHeight, k = Math.min(1.75, devicePixelRatio || 1);
    gl.setPixelRatio(k); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const y = Math.tan(Math.PI / 9) * 8, x = y * cam.aspect; half = [x, y];
    const side = w >= 860; U.fit.value = side ? Math.min(1.12, x / 5.1) : Math.min(0.92, x / 2.9); U.shift.value.set(side ? x * 0.42 : 0, side ? -0.1 : y * 0.27); U.scale.value = h * k * (side ? 0.031 : 0.026);
  };
  box.classList.add("live"); size(); const ro = new ResizeObserver(size); ro.observe(cv.parentElement);
  box.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { const r = cv.getBoundingClientRect(); U.pointer.value.set(((e.clientX - r.left) / r.width * 2 - 1) * half[0], (1 - (e.clientY - r.top) / r.height * 2) * half[1]); } });
  box.addEventListener("pointerleave", () => U.pointer.value.set(99, 99));

  let on = false, last = 0, at = null;
  const frame = (t) => {
    if (!on) return;
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; U.time.value += dt;
    const r = box.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) * 3.3, k = Math.min(3, Math.floor(p)), f = Math.min(1, Math.max(0, (p - k - 0.35) / 0.6));
    const want = Math.min(3, k + (k < 3 ? f : 0)); at = at == null ? want : at + (want - at) * (1 - Math.exp(-dt * 7)); U.at.value = at;
    steps.forEach((s, i) => { const o = Math.max(0, 1 - Math.abs(at - i) * 2.6); s.style.opacity = o; s.style.transform = `translateY(${(i - at) * 60}px)`; });
    gl.render(scene, cam); requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(frame); } });
  io.observe(box);
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) start().catch((e) => { box.classList.remove("live"); console.warn("Particle journey unavailable:", e.message); });
