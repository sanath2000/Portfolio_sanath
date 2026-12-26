// The committee room: replays real, shortened StockBrain reviews as a 3D scene.
// The captions, the CIO's desk and the transcript are plain HTML, so all of it works without WebGL.
const LENS = ["Buffett", "Munger", "Lynch", "Burry", "Marks", "Greenblatt"];
const VOTE = { buy: ["Buy", "#3ddc97"], watch: ["Watch", "#ffc857"], pass: ["Pass", "#ff6b3d"], short: ["Short", "#ff3d5e"] };
const WHO = {
  analyst: ["Analyst", "#6fb7ff"], bull: ["Bull", "#3ddc97"], bear: ["Bear", "#ff6b3d"],
  risk: ["Risk officer", "#ffc857"], cio: ["Chief investment officer", "#ffffff"], code: ["Code, not AI", "#a9b6ff"],
};
const CASES = {
  ISRG: {
    name: "Intuitive Surgical", date: "23 November 2026", call: "Buy", excess: "+3.0% vs the S&P 500", bull: 0.58, bear: 0.40,
    votes: ["watch", "buy", "watch", "watch", "buy", "watch"],
    lines: [
      ["analyst", "A steady compounder: revenue +20%, gross margin 67%, no debt. But the latest quarter disappointed.", "The business is healthy, but its last quarter was weak."],
      ["bull", "A 30% drop after one weak quarter, with 20% revenue growth intact, is the kind of entry long-term holders wait for.", "The bull sees a strong company at a temporary discount."],
      ["bear", "Even after the drop it costs 50x earnings, and the earnings miss may signal margin pressure from new competition and tariffs.", "The bear thinks it’s still expensive, and the weak quarter could be a warning."],
      ["bull", "The bears are wrong because procedure growth keeps compounding and margins recover.", "The bull expects more surgeries and a return to normal profits."],
      ["bear", "It drifts as growth slows to the mid-teens and the multiple shrinks.", "The bear’s worst case: growth slows and investors stop paying a premium."],
      [1, "A wonderful business at a fairer price than usual.", "Two of the six investing styles would buy. Four would wait."],
      [0, "Durable moat and no debt; wants a lower price.", "This style likes the company but wants it cheaper."],
      ["risk", "We don’t know yet why earnings fell. If we buy, keep it small.", "The cause is unknown, so limit how much money is at stake."],
      ["cio", "Buy, but small. The bull case is stronger, and nobody on the panel would pass.", "The CIO sides with the bull, but only with a small amount."],
      ["code", "Position, sector and plan limits are checked by ordinary code. No agent can override them.", "Even the CIO can’t break the safety limits."],
    ],
    real: "It joined the 1-year model portfolio on 25 November at 1.9%, sized by the risk code.",
  },
  AMD: {
    name: "Advanced Micro Devices", date: "23 November 2026", call: "Avoid", excess: "−3.0% vs the S&P 500", bull: 0.45, bear: 0.60,
    votes: ["pass", "pass", "pass", "short", "watch", "pass"],
    lines: [
      ["analyst", "Strong, improving business: revenue +42%, profit +130%. The problem is price: a P/E of about 98.", "Sales and profit are growing fast, but you’d pay about $98 for each $1 of yearly profit."],
      ["bull", "AMD is the only scaled alternative to Nvidia for AI chips, and every large buyer wants a second supplier.", "Big buyers want an alternative to Nvidia, and AMD is it."],
      ["bear", "You can buy the AI market leader, Nvidia, at about 21x earnings with 65% operating margins, or its challenger AMD at about 98x with 18% margins.", "The bear asks: why pay far more for the smaller player?"],
      ["bull", "The bears are wrong because AI demand keeps exceeding Nvidia’s supply, and AMD’s earnings triple in two years.", "The bull expects profits to grow into the price."],
      ["bear", "It falls 40-50% because AI orders pause and the valuation gap with Nvidia closes from AMD’s side.", "The bear’s worst case: AI spending pauses and the price drops by up to half."],
      [3, "The highest-multiple large AI chip stock is where he’d look for overvaluation.", "None of the six styles would buy. One would even bet against it."],
      [4, "Optimism is still built into the price; he’d wait for more pessimism.", "Too many people are already hopeful, so this style waits."],
      ["risk", "This stock moves about three times as much as the market. It would fall hardest in an AI selloff.", "Big swings make this a risky stock to hold."],
      ["cio", "Avoid. It’s a good company at a price that assumes too much.", "The CIO sides with the bear: good company, wrong price."],
      ["code", "Only approved candidates can enter a portfolio. Anything else is removed automatically.", "A stock that isn’t approved can’t slip into a portfolio."],
    ],
    real: "AMD wasn’t in the 1-year model portfolio built on 25 November.",
  },
  TSM: {
    name: "TSMC", date: "23 November 2026", call: "Hold", excess: "+1.5% vs the S&P 500", bull: 0.55, bear: 0.45,
    votes: ["pass", "watch", "watch", "watch", "watch", "watch"],
    lines: [
      ["analyst", "No financial statements in our data, so nothing here is verified by StockBrain.", "The analyst admits what it can’t check."],
      ["bull", "TSMC is the toll road of the AI era. It wins even if Nvidia loses share.", "Everyone in AI needs TSMC’s factories, whoever wins."],
      ["bear", "TSMC is the most concentrated single point of failure in the global economy: its best factories sit 100 miles from China.", "Its best factories are all in one risky place."],
      ["bull", "The bears are wrong because AI chip demand keeps growing across all designers.", "The bull expects every chip designer to keep ordering more."],
      ["bear", "It falls 40% because AI orders slow, new capacity sits idle, and a geopolitical scare hits at the same time.", "The bear’s worst case: less demand, idle factories and political trouble at once."],
      [1, "A wonderful business with an unhedgeable location risk.", "Five of the six styles would wait. One would pass."],
      [2, "He’d want the actual P/E and growth numbers, which we can’t verify here.", "This style won’t act without numbers it can trust."],
      ["risk", "We can’t check its accounts, and no model can price the location risk.", "Some risks can’t be measured, so be careful."],
      ["cio", "Hold off. I won’t open a position on numbers we can’t verify.", "The CIO waits, because the numbers can’t be checked."],
      ["code", "Every override is written to a log, so each decision can be audited later.", "There’s a record of every time the code steps in."],
    ],
    real: "TSMC wasn’t in the 1-year model portfolio built on 25 November.",
  },
};

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STAGES = [["Facts", 0], ["Debate", 1], ["Panel votes", 5], ["Risk check", 7], ["CIO decides", 8], ["Safety limits", 9]];
const ACTS = ["sharing the facts", "making the case to buy", "making the case against", "answering the bear", "describing the worst case", "", "", "checking the risk", "making the decision", "enforcing the limits"];
const TO = ["cio", "cio", "cio", "bear", "bull", "cio", "cio", "cio", null, null]; // who each line is aimed at
const VOTES_AT = 5, RISK_AT = 7, CIO_AT = 8, CODE_AT = 9;
const S = { key: "ISRG", i: 0, t: 0, playing: !calm, seen: false, dirty: true, voice: false, saying: false, shown: 0 };
const now = () => CASES[S.key].lines[S.i];
const speaker = (id) => typeof id === "number" ? [`${LENS[id]} lens`, VOTE[CASES[S.key].votes[id]][1]] : WHO[id];
const doing = () => typeof now()[0] === "number" ? `voting “${VOTE[CASES[S.key].votes[now()[0]]][0].toLowerCase()}”` : ACTS[S.i];
const words = (text) => text.split(" ").length;
const spoken = () => S.voice ? S.saying : S.t * 3.4 < words(now()[1]);           // still talking?
const length = () => words(now()[1]) / 3.4 + 1.8 + words(now()[2]) * 0.14;         // then time to read the plain version
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

function desk() {
  const c = CASES[S.key], box = $("desk"), i = S.i, rows = [];
  const row = (at, title, ...body) => { const d = el("div", i >= at ? "in" : ""); d.append(el("dt", "", title), ...body); rows.push(d); };
  const bar = (v, col) => { const t = el("span", "bar2"), f = el("i"); f.style.cssText = `width:${v * 100}%;background:${col}`; t.append(f); return t; };
  const dd = (...x) => { const n = el("dd"); n.append(...x); return n; };
  row(0, "Analyst, 1-year call", dd(el("b", "", c.call), ` ${c.excess}`));
  row(1, "Bull conviction", dd(bar(c.bull, WHO.bull[1]), el("b", "", c.bull.toFixed(2))));
  row(2, "Bear conviction", dd(bar(c.bear, WHO.bear[1]), el("b", "", c.bear.toFixed(2))));
  const chips = el("dd", "chips");
  c.votes.forEach((v, k) => { const s = el("span", "", `${LENS[k]}: ${VOTE[v][0]}`); s.style.setProperty("--c", VOTE[v][1]); chips.append(s); });
  row(VOTES_AT, "Investor panel", chips);
  row(RISK_AT, "Risk officer (example)", dd("Review received"));
  row(CIO_AT, "CIO’s ruling (example)", dd(el("b", "ruling", c.call)));
  row(CODE_AT, "What really happened", dd(c.real));
  box.replaceChildren(...rows);
}
const last10 = () => S.i === CASES[S.key].lines.length - 1;
function reveal() { // words light up as they are spoken
  const n = S.playing ? S.voice ? S.heard : Math.ceil(S.t * 3.4) : 999;
  if (n === S.shown) return; S.shown = n;
  [...$("words").children].forEach((w, k) => w.classList.toggle("said", k < n));
}
function show() {
  const [id, text, simple] = now(), [name, col] = speaker(id), sample = id === "risk" || id === "cio" ? " (example line)" : "";
  $("speaker").textContent = $("who").textContent = `${name}, ${doing()}${sample}`;
  $("bubble").style.setProperty("--c", col); $("speaker").style.color = col;
  $("line").textContent = text; $("simple").textContent = simple;
  $("words").replaceChildren(...text.split(" ").flatMap((w) => [el("span", "", w + " ")]));
  S.shown = -1; reveal();
  $("count").textContent = `${S.i + 1} of ${CASES[S.key].lines.length}`;
  $("play").textContent = S.playing ? "Pause" : last10() ? "Replay" : "Play";
  $("back").disabled = S.i === 0;
  $("next").textContent = last10() ? "Next stock" : "Next";
  [...$("stages").children].forEach((b, k) => {
    const end = STAGES[k + 1]?.[1] ?? 99, on = S.i >= STAGES[k][1] && S.i < end;
    b.classList.toggle("past", S.i >= end); if (on) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
  });
  desk(); S.dirty = true;
}
const synth = window.speechSynthesis, TONE = { analyst: [1.15, 1.05], bull: [1.3, 1.08], bear: [0.6, 0.95], risk: [0.95, 1], cio: [0.8, 0.95], code: [1, 1.1] };
let said = null;
function speak() {
  synth?.cancel(); S.saying = false; said = null;
  if (!S.voice || !S.playing || !S.seen) return;
  const [id, text] = now(), u = said = new SpeechSynthesisUtterance(text), all = synth.getVoices().filter((v) => v.lang.startsWith("en") && v.localService);
  const n = typeof id === "number" ? id : Object.keys(TONE).indexOf(id);
  if (all.length) u.voice = all[n % all.length];
  [u.pitch, u.rate] = TONE[id] ?? [1 + (id - 3) * 0.1, 1.05];
  S.saying = true; S.heard = 1;
  u.onboundary = (e) => { if (u === said) S.heard = text.slice(0, e.charIndex + 1).split(" ").length; };
  let started = false; u.onstart = () => { started = true; };
  u.onend = u.onerror = () => {
    if (u !== said) return;
    if (!started) { S.voice = S.saying = false; S.t = 0; $("voice").setAttribute("aria-pressed", false); $("voice").textContent = "Voices unavailable"; return; }
    { S.saying = false; S.heard = 999; S.t = Math.max(S.t, length() - 2); } };
  synth.speak(u);
}
function go(i) { S.i = Math.max(0, Math.min(CASES[S.key].lines.length - 1, i)); S.t = 0; show(); speak(); }
function transcript() {
  $("transcript").replaceChildren(...CASES[S.key].lines.map(([id, text]) => {
    const p = el("p"); p.append(el("b", "", `${speaker(id)[0]}${id === "risk" || id === "cio" ? " (example)" : ""}: `), text); return p;
  }));
}
function pick(key) {
  S.key = key; if (!calm) S.playing = true;
  for (const b of document.querySelectorAll("#cases button")) b.setAttribute("aria-pressed", b.dataset.case === key);
  $("topic").textContent = `${CASES[key].name}, reviewed ${CASES[key].date}`;
  transcript(); go(0);
}
for (const b of document.querySelectorAll("#cases button")) b.addEventListener("click", () => pick(b.dataset.case));
$("back").addEventListener("click", () => { S.playing = false; go(S.i - 1); });
$("next").addEventListener("click", () => {
  if (last10()) { const k = Object.keys(CASES); pick(k[(k.indexOf(S.key) + 1) % k.length]); } else { S.playing = false; go(S.i + 1); }
});
$("stages").append(...STAGES.map(([name, at]) => { const b = el("button", "", name); b.type = "button"; b.addEventListener("click", () => go(at)); return b; }));
if (synth) $("voice").addEventListener("click", () => {
  S.voice = !S.voice; $("voice").setAttribute("aria-pressed", S.voice); $("voice").textContent = S.voice ? "Voices on" : "Voices off";
  if (S.voice && !S.playing) S.playing = true; go(S.i);
}); else $("voice").hidden = true;
$("play").addEventListener("click", () => {
  const end = S.i === CASES[S.key].lines.length - 1;
  if (!S.playing && end) { S.playing = true; go(0); } else { S.playing = !S.playing; S.t = 0; show(); speak(); }
});
function tick(dt) {
  if (!S.playing) return;
  S.t += dt; reveal();
  if (S.voice && S.saying ? S.t > length() * 2.5 : S.t > length()) { if (!last10()) go(S.i + 1); else { S.playing = false; show(); } }
}
pick("ISRG");

// ------------------------------------------------------------------ 3D scene
let render = null;
async function build() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js");
  const cv = $("roomcv"), wrap = cv.parentElement;
  const gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
  gl.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.5;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0a0e24"); scene.fog = new THREE.Fog("#0a0e24", 13, 27);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

  scene.add(new THREE.HemisphereLight("#b4c2ff", "#2a3570", 1.7));
  const key = new THREE.DirectionalLight("#fff1e0", 2.2); key.position.set(-5, 9, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
  scene.add(key);
  const spot = new THREE.SpotLight("#ffffff", 0, 14, 0.36, 0.7, 1.2); spot.position.set(0, 8, 4); scene.add(spot, spot.target);

  // floor, riser, table
  const floor = add(scene, new THREE.CircleGeometry(24, 64), mat("#1c2660", { roughness: 0.6, metalness: 0.1 })); floor.rotation.x = -Math.PI / 2;
  add(scene, new THREE.BoxGeometry(13, 0.7, 2.2), mat("#2c3a8a"), 0, 0.35, -4.6);
  const strip = add(scene, new THREE.BoxGeometry(13, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: "#5f78ff" }), 0, 0.7, -3.49); strip.castShadow = false;
  const table = new THREE.Group(); table.scale.set(1.5, 1, 0.86); scene.add(table);
  add(table, new THREE.CylinderGeometry(2.35, 2.2, 0.14, 72), mat("#3c4da6", { roughness: 0.3, metalness: 0.2 }), 0, 1, 0);
  add(table, new THREE.CylinderGeometry(0.8, 1.2, 1, 40), mat("#18204d"), 0, 0.5, 0);
  const rim = add(table, new THREE.TorusGeometry(2.33, 0.022, 10, 96), new THREE.MeshBasicMaterial({ color: "#7d93ff" }), 0, 1.07, 0); rim.rotation.x = Math.PI / 2; rim.castShadow = false;

  // wall screen, drawn from the same case data
  const sc = document.createElement("canvas"); sc.width = 1280; sc.height = 480;
  const g = sc.getContext("2d"), tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  add(scene, new THREE.BoxGeometry(8.7, 3.4, 0.16), mat("#1b2456"), 0, 4.35, -6.3);
  const wall = add(scene, new THREE.PlaneGeometry(8.4, 3.15), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }), 0, 4.35, -6.21); wall.castShadow = false;
  function paint() {
    const c = CASES[S.key], F = 'Archivo, system-ui, sans-serif';
    g.fillStyle = "#0c1230"; g.fillRect(0, 0, 1280, 480);
    g.fillStyle = "#fff"; g.font = `800 120px ${F}`; g.fillText(S.key, 56, 150);
    g.fillStyle = "#b4c0f5"; g.font = `500 38px ${F}`; g.fillText(c.name, 60, 205);
    const bar = (y, name, v, col, on) => {
      g.fillStyle = "#b4c0f5"; g.font = `600 34px ${F}`; g.fillText(name, 60, y + 32);
      g.fillStyle = "#232d66"; g.fillRect(180, y, 420, 40); if (!on) return;
      g.fillStyle = col; g.fillRect(180, y, 420 * v, 40); g.fillStyle = "#fff"; g.fillText(v.toFixed(2), 620, y + 32);
    };
    bar(285, "Bull", c.bull, WHO.bull[1], S.i >= 1); bar(355, "Bear", c.bear, WHO.bear[1], S.i >= 2);
    g.fillStyle = "#b4c0f5"; g.font = `600 34px ${F}`; g.fillText(S.i >= CIO_AT ? "Ruling" : S.i >= VOTES_AT ? "Panel vote" : "In debate", 800, 110);
    if (S.i >= CIO_AT) { g.fillStyle = { Buy: "#3ddc97", Avoid: "#ff6b3d", Hold: "#ffc857" }[c.call]; g.font = `800 170px ${F}`; g.fillText(c.call, 790, 285); }
    else if (S.i >= VOTES_AT) c.votes.forEach((v, k) => { g.fillStyle = VOTE[v][1]; g.beginPath(); g.arc(840 + (k % 3) * 140, 200 + (k / 3 | 0) * 130, 46, 0, 7); g.fill(); });
    else for (let k = 0; k < 3; k++) { g.fillStyle = "#5f78ff"; g.beginPath(); g.arc(830 + k * 90, 210, 24, 0, 7); g.fill(); }
    tex.needsUpdate = true;
  }

  // robots
  const face = new THREE.MeshStandardMaterial({ color: "#090c1c", roughness: 0.12, metalness: 0.5 });
  const labels = $("tags");
  function robot(id, col, x, y, z, size, turn) {
    const r = new THREE.Group(); r.position.set(x, y, z); r.scale.setScalar(size); r.rotation.y = turn; scene.add(r);
    const shell = mat(id === "cio" ? "#f4f5fb" : "#d5dbf2", { roughness: 0.32 }), tint = mat(col, { roughness: 0.4 });
    const pts = [[0, 0], [0.62, 0], [0.66, 0.3], [0.6, 0.72], [0.42, 0.98], [0.16, 1.08], [0, 1.1]].map(([a, b]) => new THREE.Vector2(a, b));
    const body = add(r, new THREE.LatheGeometry(pts, 40), id === "cio" ? mat("#2f4bff") : tint); body.scale.z = 0.78;
    add(r, new THREE.CylinderGeometry(0.13, 0.15, 0.2, 20), mat("#39427a"), 0, 1.15, 0);
    const head = new THREE.Group(); head.position.y = 1.62; r.add(head);
    const skull = add(head, new THREE.SphereGeometry(0.5, 40, 32), shell); skull.scale.set(1.08, 0.9, 0.95);
    const visor = add(head, new THREE.SphereGeometry(0.45, 40, 28), face, 0, -0.01, 0.1); visor.scale.set(0.95, 0.7, 0.92);
    const glow = new THREE.MeshBasicMaterial({ color: id === "cio" ? "#8fa6ff" : col });
    const eyes = [-0.16, 0.16].map((ex) => { const e = add(head, new THREE.SphereGeometry(0.06, 16, 12), glow, ex, 0.05, 0.49); e.scale.set(1, 1.35, 0.4); e.castShadow = false; return e; });
    const mouth = [-0.12, -0.06, 0, 0.06, 0.12].map((mx) => { const m = add(head, new THREE.BoxGeometry(0.032, 0.05, 0.02), glow, mx, -0.13, 0.5); m.castShadow = false; return m; });
    const arms = [-1, 1].map((s) => { const arm = add(r, new THREE.CapsuleGeometry(0.12, 0.42, 6, 14), shell, s * 0.62, 0.55, 0.26); arm.rotation.set(-0.95, 0, s * 0.25); return arm; });
    const brows = id === "analyst" || id === "risk" ? [] : [-1, 1].map((s) => { const m = add(head, new THREE.BoxGeometry(0.15, 0.03, 0.02), glow, s * 0.16, 0.18, 0.47); m.castShadow = false; return m; });
    if (id === "bull") for (const s of [-1, 1]) { const h = add(head, new THREE.TorusGeometry(0.24, 0.065, 12, 20, 1.9), mat("#fff4dc"), s * 0.62, 0.42, 0); h.rotation.set(0, 0, s > 0 ? -1.75 : 3); }
    if (id === "bear") for (const s of [-1, 1]) { add(head, new THREE.SphereGeometry(0.19, 20, 16), tint, s * 0.38, 0.4, 0); add(head, new THREE.SphereGeometry(0.1, 16, 12), mat("#ffd9c9"), s * 0.38, 0.41, 0.13); }
    if (id === "analyst") { for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.135, 0.022, 10, 28), mat("#fff"), s * 0.165, 0.05, 0.53); add(head, new THREE.BoxGeometry(0.07, 0.022, 0.02), mat("#fff"), 0, 0.06, 0.55); }
    if (id === "risk") { const hat = add(head, new THREE.SphereGeometry(0.54, 32, 16, 0, 7, 0, 1.45), tint, 0, 0.1, 0); hat.scale.set(1.08, 0.8, 1.02); add(head, new THREE.CylinderGeometry(0.66, 0.66, 0.045, 36), tint, 0, 0.16, 0.05); }
    if (id === "cio") { const tie = add(r, new THREE.ConeGeometry(0.1, 0.5, 4), mat("#ff6b3d"), 0, 0.72, 0.46); tie.rotation.set(Math.PI - 0.32, 0, 0); add(r, new THREE.BoxGeometry(1.5, 2.3, 0.16), mat("#3a4bb0"), 0, 0.95, -0.62); }
    let paddle = null;
    if (typeof id === "number") {
      paddle = new THREE.Group(); paddle.position.set(0.72, 0.6, 0.3); r.add(paddle);
      add(paddle, new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10), mat("#cfd6f5"), 0, 0.45, 0);
      paddle.disc = add(paddle, new THREE.CylinderGeometry(0.36, 0.36, 0.06, 32), new THREE.MeshStandardMaterial({ roughness: 0.4 }), 0, 1.2, 0); paddle.disc.rotation.x = Math.PI / 2;
    }
    const tag = el("span", typeof id === "number" ? "minor" : "", typeof id === "number" ? LENS[id] : id === "cio" ? "CIO" : WHO[id][0]); labels.append(tag);
    return { id, r, head, eyes, mouth, arms, brows, ry: 0, no: 0, yes: 0, name: tag.textContent, paddle, tag, turn, x, y, z, size, top: y + size * 2.2, talk: 0, up: 0, blink: Math.random() * 4, p: Math.random() * 9 };
  }
  const bots = [
    robot("analyst", WHO.analyst[1], -4.15, 0.3, 0.75, 0.98, 0.75), robot("bull", WHO.bull[1], -2.75, 0.3, -1.6, 0.98, 0.42),
    robot("cio", "#fff", 0, 0.42, -2.45, 1.14, 0),
    robot("bear", WHO.bear[1], 2.75, 0.3, -1.6, 0.98, -0.42), robot("risk", WHO.risk[1], 4.15, 0.3, 0.75, 0.98, -0.75),
    ...[-5.6, -4.45, -1.7, 1.7, 4.45, 5.6].map((x, k) => robot(k, "#8b95d8", x, 0.7, -4.5, 0.62, -x * 0.07)),
  ];
  const by = (id) => bots.find((b) => b.id === id);

  // finished reports fly to the CIO and stay on the table
  const files = [["analyst", 0], ["bull", 1], ["bear", 2], [2, 6], ["risk", 7]].map(([id, at], k) => {
    const col = id === 2 ? "#a9b6ff" : WHO[id][1], m = new THREE.Group(); m.scale.setScalar(1.35); m.rotation.order = "YXZ"; scene.add(m);
    add(m, new THREE.BoxGeometry(0.34, 0.03, 0.44), mat("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.25 })); add(m, new THREE.BoxGeometry(0.34, 0.035, 0.12), mat(col, { emissive: col, emissiveIntensity: 0.5 }), 0, 0.003, -0.16);
    return { m, at, from: by(id), x: (k - 2) * 0.56, f: 0 };
  });
  // light travelling from the speaker to whoever they are addressing
  const P = 70, pos = new Float32Array(P * 3), pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dot = document.createElement("canvas"); dot.width = dot.height = 64; const dg = dot.getContext("2d"), gr = dg.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "#fff"); gr.addColorStop(0.3, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); dg.fillStyle = gr; dg.fillRect(0, 0, 64, 64);
  const pm = new THREE.PointsMaterial({ size: 0.2, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const stream = new THREE.Points(pg, pm); stream.frustumCulled = false; scene.add(stream);
  const bubble = $("bubble"), tail = $("tail");

  const look = V(0, 1.7, -1.2), eye = V(0, 4.3, 12), wantEye = V(0, 0, 0), wantLook = V(0, 0, 0), tmp = V(0, 0, 0);
  let W = 0, H = 0, clock = 0, first = true;
  const size = () => { W = wrap.clientWidth; H = wrap.clientHeight; gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); S.dirty = true; };
  size(); const ro = new ResizeObserver(size); ro.observe(wrap); document.fonts?.ready.then(() => { S.dirty = true; });

  render = (dt) => {
    clock += dt;
    const [id] = now(), who = by(id === "code" ? "cio" : id), talking = S.playing && spoken() && id !== "code", other = TO[S.i] && by(TO[S.i]), duel = S.i === 3 || S.i === 4, group = duel || S.i === 5 || S.i === 6 || S.i === 8, mid = group ? 0 : who.x;
    if (S.dirty) { paint(); S.dirty = false; }
    const ease = first || calm ? 1 : 1 - Math.exp(-dt * 2.6), quick = first || calm ? 1 : 1 - Math.exp(-dt * 9);
    const far = Math.max(1, 1.62 / cam.aspect), near = cam.aspect < 1 ? 0.5 : 0.7;
    // wide shot for the opening line, the vote and the ruling; otherwise move in on the speaker
    const wide = S.i === 0 && S.t < 2.2 || S.i === CODE_AT, k = wide ? 0 : 1;
    wantLook.set(mid * (cam.aspect < 1 ? 0.95 : 0.55) * k, 1.55 + (cam.aspect > 1 && k ? 0.2 : 0), -1.6);
    wantEye.set(mid * 0.28 * k, 4 - k * 0.8, -1.6 + 11.6 * far * (wide ? 1 : group ? (near + 1) / 2 : near) + (calm ? 0 : Math.sin(clock * 0.25) * 0.15));
    look.lerp(wantLook, ease); eye.lerp(wantEye, ease); cam.position.copy(eye); cam.lookAt(look);
    spot.target.position.lerp(tmp.set(who.x, who.y + 1.2, who.z), quick); spot.position.set(spot.target.position.x * 0.8, 8, spot.target.position.z + 4); spot.intensity = 90;

    for (const b of bots) {
      const on = b === who && id !== "code";
      b.talk += ((on && talking ? 1 : 0) - b.talk) * quick;
      const face = Math.atan2(who.x - b.x, who.z + 6 - b.z) - b.turn; // everyone turns towards the speaker
      const aim = on && duel ? Math.max(-0.9, Math.min(0.9, Math.atan2(other.x - b.x, 3) - b.turn)) : on ? -b.turn * 0.35 : Math.max(-0.75, Math.min(0.75, face * 0.9));
      b.ry += (aim - b.ry) * ease;
      const against = !on && ((b.id === "bear" && id === "bull") || (b.id === "bull" && id === "bear"));
      b.no += ((against && talking ? 1 : 0) - b.no) * quick; b.yes += ((b.id === "cio" && !on && talking ? 1 : 0) - b.yes) * quick;
      b.head.rotation.y = b.ry + Math.sin(clock * 7) * 0.13 * b.no;
      b.arms.forEach((m, j) => { const s = j ? 1 : -1, wave = calm ? 0 : Math.sin(clock * 4.2 + j * 2.1) * 0.35; m.rotation.x = -0.95 - b.talk * (0.75 + wave); m.rotation.z = s * (0.25 + b.talk * 0.35); m.position.y = 0.55 + b.talk * 0.2; });
      b.brows.forEach((m, j) => { const s = j ? 1 : -1; m.rotation.z = s * (b.no * 0.45 - b.talk * 0.12); m.position.y = 0.18 + b.talk * 0.035 - b.no * 0.02; });
      b.r.rotation.x = b.talk * 0.07;
      b.head.rotation.x = Math.sin(clock * 5 + b.p) * 0.05 * b.talk + Math.sin(clock * 3.4) * 0.09 * b.yes;
      b.r.position.y = b.y + (calm ? 0 : Math.sin(clock * 1.3 + b.p) * 0.02) + b.talk * 0.05;
      b.blink -= dt; const shut = b.blink < 0.12; if (b.blink < 0) b.blink = 2 + Math.random() * 4;
      for (const e of b.eyes) e.scale.y = shut && !calm ? 0.12 : 1.35;
      b.mouth.forEach((m, j) => { m.scale.y = 0.5 + b.talk * (0.5 + 1.1 * Math.abs(Math.sin(clock * (9 + j * 2.3) + j * 1.7))); });
      if (b.paddle) {
        b.up += ((S.i >= VOTES_AT ? 1 : 0) - b.up) * ease; b.paddle.visible = b.up > 0.03;
        b.paddle.scale.setScalar(Math.max(0.01, b.up)); const c = VOTE[CASES[S.key].votes[b.id]][1]; b.paddle.disc.material.color.set(c); b.paddle.disc.material.emissive.set(c); b.paddle.disc.material.emissiveIntensity = 0.45;
      }
      tmp.set(b.x, b.top + (b.id === "bull" || b.id === "bear" ? 0.12 : b.id === 1 || b.id === 4 ? 0.38 : 0), b.z).project(cam);
      b.tag.style.transform = `translate(${((tmp.x + 1) / 2 * W).toFixed(1)}px,${((1 - tmp.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%)`;
      b.tag.classList.toggle("on", on); b.tag.hidden = group && !duel && (b.id === "analyst" || b.id === "risk");
      const vote = b.paddle && S.i >= VOTES_AT && VOTE[CASES[S.key].votes[b.id]];
      const note = vote ? `: ${vote[0]}` : against ? " disagrees" : b.id === "cio" && !on && id !== "code" ? S.i >= RISK_AT ? " is weighing it up" : " is listening" : "";
      if (b.note !== note) { b.note = note; b.tag.textContent = b.name + note; b.tag.style.setProperty("--c", vote ? vote[1] : against ? VOTE.short[1] : "transparent"); }
    }
    for (const f of files) {
      const go = S.i > f.at || (S.i === f.at && !talking && S.t > 0.4) || (S.i === f.at && !S.playing) ? 1 : 0;
      f.f = go ? calm ? 1 : Math.min(1, f.f + dt * 0.9) : 0; f.m.visible = f.f > 0;
      const u = f.f * f.f * (3 - 2 * f.f); f.m.position.set(f.from.x * 0.72 + (f.x - f.from.x * 0.72) * u, 1.26 + Math.sin(u * Math.PI) * 0.8, f.from.z * 0.5 + (-1.0 - f.from.z * 0.5) * u); f.m.rotation.set(0.62, (1 - u) * 3, 0);
    }
    stream.visible = !!other && other !== who && (talking || calm);
    if (stream.visible) {
      pm.color.set(speaker(id)[1]);
      for (let j = 0; j < P; j++) {
        const u = (j / P + clock * 0.3) % 1, w = (1 - u) * u * 4, s = Math.sin(j * 7.3) * 0.08 * w;
        pos[j * 3] = who.x + (other.x - who.x) * u + s; pos[j * 3 + 1] = who.y + who.size + (other.y + other.size - who.y - who.size) * u + w * 0.5 + s; pos[j * 3 + 2] = who.z + 0.65 + (other.z - who.z + 0.05) * u + w * 0.9;
      }
      pg.attributes.position.needsUpdate = true;
    }
    // speech bubble: always in the same place, with a tail that points at the speaker
    cam.updateMatrixWorld(); tmp.set(who.x, who.y + who.size * 1.22, who.z + 0.45 * who.size).project(cam);
    const px = (tmp.x + 1) / 2 * W, py = (1 - tmp.y) / 2 * H, bw = bubble.offsetWidth, bh = bubble.offsetHeight, by0 = H - bh - 16;
    const bx = Math.max(12, Math.min(W - bw - 12, px - bw / 2)); bubble.style.transform = `translate(${bx.toFixed(1)}px,${by0}px)`;
    const base = Math.max(bx + 44, Math.min(bx + bw - 44, px)); tail.setAttribute("points", id === "code" ? "" : `${base - 17},${by0 + 4} ${base + 17},${by0 + 4} ${px.toFixed(1)},${Math.min(by0 - 12, py + 14).toFixed(1)}`);
    first = false; gl.render(scene, cam);
  };
  wrap.classList.add("live");
}

let last = 0, looping = false, building = false;
function frame(t) {
  if (!S.seen) { looping = false; return; }
  const dt = Math.min(0.06, Math.max(0, (t - last) / 1000)); last = t;
  tick(dt); render?.(dt); requestAnimationFrame(frame);
}
const near = new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !building) { building = true; build().catch((err) => { console.warn("3D room unavailable, showing text only:", err.message); $("roomcv").parentElement.classList.add("flat"); }); }
}, { rootMargin: "900px" });
near.observe($("room"));
const inView = new IntersectionObserver(([e]) => {
  S.seen = e.isIntersecting;
  if (!S.seen) { synth?.cancel(); S.saying = false; } else if (S.voice && S.playing) speak();
  if (S.seen && !looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); }
}, { threshold: 0.25 });
inView.observe($("room"));
