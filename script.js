// Copy-email button
{
  const btn = document.getElementById("copy");
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("sanathkumarchiguru@gmail.com"); btn.textContent = "Copied"; }
    catch { btn.textContent = "Couldn’t copy. Select the address above"; }
    setTimeout(() => { btn.textContent = "Copy email address"; }, 2500);
  });
}

// StockBrain screen switcher
{
  const shot = document.getElementById("shot"), tabs = [...document.querySelectorAll(".tabs button")];
  for (const t of tabs) t.addEventListener("click", () => {
    for (const o of tabs) o.setAttribute("aria-pressed", o === t);
    shot.src = t.dataset.src; shot.alt = t.dataset.alt;
  });
}

// Job scheduler on real browser threads (Web Workers). Each worker renews a 2-second lease while it counts primes.
// Kill terminates the thread. Freeze stops its heartbeat, so it wakes up late holding an out-of-date token.
{
  const LEASE = 2000, RESPAWN = 4000, BLOCKS = 34, SPAN = 20000;
  const $ = (id) => document.getElementById(id);
  const threadCode = () => {
    let frozen = 0;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const prime = (n) => { if (n < 2 || (n % 2 === 0 && n !== 2)) return false; for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false; return true; };
    onmessage = async ({ data }) => {
      if (data.freeze) { frozen = data.freeze; return; }
      const { id, token, from, span, blocks } = data; let found = 0;
      for (let b = 0; b < blocks; b++) {
        for (let n = from + b * span; n < from + (b + 1) * span; n++) if (prime(n)) found++;
        if (frozen) { const ms = frozen; frozen = 0; await wait(ms); }
        postMessage({ beat: true, id, token, part: (b + 1) / blocks });
        await wait(85);
      }
      postMessage({ id, token, found });
    };
  };
  const url = URL.createObjectURL(new Blob([`(${threadCode})()`], { type: "text/javascript" }));
  let nextId = 1, tokens = 0, active = false, restarts = 0, blocked = 0;
  const queue = [], jobs = new Map(), saved = new Map(), t0 = performance.now(), fmt = (n) => n.toLocaleString("en-US");
  const log = (text, tone = "") => {
    const li = document.createElement("li"), t = document.createElement("time");
    t.textContent = ((performance.now() - t0) / 1000).toFixed(1) + "s"; li.className = tone; li.append(t, text);
    $("log").append(li); while ($("log").children.length > 9) $("log").firstChild.remove();
  };
  const slots = [1, 2, 3, 4].map((n) => {
    const el = document.createElement("div"); el.className = "w";
    el.innerHTML = `<b>Thread ${n}</b><div class="job"></div><div class="track"><i></i></div><div class="acts"><button type="button" aria-label="Kill thread ${n}">Kill</button><button type="button" aria-label="Freeze thread ${n}">Freeze</button></div>`;
    $("workers").append(el);
    const s = { n, el, text: el.querySelector(".job"), bar: el.querySelector("i"), btns: [...el.querySelectorAll("button")], thread: null, job: null, state: "off", part: 0 };
    s.btns[0].addEventListener("click", () => kill(s)); s.btns[1].addEventListener("click", () => freeze(s));
    return s;
  });

  function spawn(s) {
    s.thread = new Worker(url); s.state = "idle"; s.job = null; s.part = 0;
    s.thread.onmessage = ({ data }) => receive(s, data);
    s.thread.onerror = () => { s.state = "off"; log(`thread ${s.n} failed to start`, "bad"); draw(s); };
    assign(s);
  }
  function assign(s) {
    if (s.state !== "idle" || !active) { draw(s); return; }
    let job = queue.shift();
    if (!job) { const id = nextId++; job = { id, from: 1e6 + id * SPAN * BLOCKS, tries: 0 }; jobs.set(id, job); }
    job.token = ++tokens; job.tries++; job.owner = s; job.until = performance.now() + LEASE;
    s.job = { id: job.id, token: job.token }; s.state = "busy"; s.part = 0;
    s.thread.postMessage({ id: job.id, token: job.token, from: job.from, span: SPAN, blocks: BLOCKS });
    if (job.tries > 1) { restarts++; log(`thread ${s.n} restarted job ${job.id} ${((performance.now() - job.hurt) / 1000).toFixed(1)}s after the failure`, "good"); }
    draw(s);
  }
  function receive(s, m) {
    const job = jobs.get(m.id), current = job && job.token === m.token && job.owner === s;
    if (m.beat) { if (current) job.until = performance.now() + LEASE; s.part = m.part; if (s.state === "frozen") s.state = current ? "busy" : "late"; draw(s); return; }
    if (current && !saved.has(m.id)) { saved.set(m.id, m.found); jobs.delete(m.id); log(`job ${m.id} saved once: ${fmt(m.found)} primes found`); }
    else { blocked++; log(`rejected late result for job ${m.id}: token ${m.token} is out of date`, "warn"); }
    s.state = "idle"; s.job = null; assign(s); total();
  }
  function kill(s) {
    if (!s?.thread) return false;
    s.thread.terminate(); s.thread = null; s.state = "dead";
    const job = s.job && jobs.get(s.job.id);
    if (job?.owner === s) job.hurt = performance.now();
    log(`thread ${s.n} killed${s.job ? ` while holding job ${s.job.id}` : ""}`, "bad"); draw(s);
    setTimeout(() => { log(`thread ${s.n} replaced with a new one`); spawn(s); }, RESPAWN);
    return true;
  }
  function freeze(s) {
    if (s?.state !== "busy") return false;
    s.thread.postMessage({ freeze: 4500 }); s.state = "frozen";
    const job = jobs.get(s.job.id); if (job?.owner === s) job.hurt = performance.now();
    log(`thread ${s.n} frozen: no heartbeat for job ${s.job.id}`, "warn"); draw(s); return true;
  }
  function draw(s) {
    const down = s.state === "dead" || s.state === "frozen" || s.state === "late";
    s.el.classList.toggle("down", s.state === "dead"); s.el.classList.toggle("cold", s.state === "frozen" || s.state === "late");
    const id = s.job?.id, again = id && jobs.get(id)?.owner === s && jobs.get(id).tries > 1;
    s.text.textContent = { off: "Not running", idle: "Waiting for work", busy: `Job ${id}: counting primes${again ? ", second attempt" : ""}`, frozen: `Frozen. Lease on job ${id} running out`, late: `Awake too late. Job ${id} moved on`, dead: "Thread terminated" }[s.state];
    s.bar.style.transform = `scaleX(${s.state === "dead" ? 0 : s.part})`;
    s.btns[0].disabled = !s.thread; s.btns[1].disabled = s.state !== "busy"; if (down && s.state === "dead") s.btns[1].disabled = true;
  }
  function total() {
    $("done").textContent = fmt(saved.size); $("again").textContent = fmt(restarts); $("blocked").textContent = fmt(blocked);
    $("lost").textContent = fmt(nextId - 1 - saved.size - jobs.size);
  }
  setInterval(() => { // the reaper: hand back any job whose lease has run out
    const now = performance.now();
    for (const job of jobs.values()) if (job.owner && now > job.until) {
      log(`lease on job ${job.id} expired, back in the queue`, "warn"); job.hurt ??= now; job.owner = null; queue.push(job);
      const free = slots.find((s) => s.state === "idle" && s.thread); if (free) assign(free);
    }
    total();
  }, 100);
  const watch = new IntersectionObserver(([e]) => {
    active = e.isIntersecting;
    if (active) for (const s of slots) if (s.state === "off") { try { spawn(s); } catch { s.text.textContent = "Threads are blocked in this browser"; } } else assign(s);
  });
  slots.forEach(draw); watch.observe($("sim"));
  window.threads = { kill: (n) => kill(slots[n - 1]), freeze: (n) => freeze(slots[n - 1]) };
}

// Command console
{
  const box = document.getElementById("console"), out = document.getElementById("conout"), input = document.getElementById("conin");
  const print = (text, cls = "") => { const p = document.createElement("p"); p.className = cls; p.textContent = text; out.append(p); out.scrollTop = out.scrollHeight; };
  const visit = (id) => { box.close(); document.getElementById(id).scrollIntoView(); };
  const debates = { isrg: "ISRG", intuitive: "ISRG", amd: "AMD", tsm: "TSM", tsmc: "TSM" }, past = []; let back = 0;
  const cmds = {
    help: () => print("debate isrg | amd | tsmc   watch the AI committee argue\nkill 1-4                   terminate a real thread\nfreeze 1-4                 stall a thread and see its late result rejected\noutage                     take down 20 nodes of the network\nopen work | experience | about | contact\nwhoami, stack, resume, email, github, linkedin, clear, exit"),
    whoami: () => print("Sanath Chigurumamidi. Senior software engineer in Tallahassee, Florida. Backend, distributed systems and AI."),
    stack: () => print("C#, Java, Python, Go, TypeScript, SQL\nPostgreSQL, SQL Server, Docker, Kubernetes, AWS, Azure\nThis page: plain JavaScript, WebGL shaders and Web Workers. No framework."),
    debate: (a) => { const k = debates[a]; if (!k) return print("Choose isrg, amd or tsmc.", "bad"); document.querySelector(`[data-case=${k}]`).click(); visit("work"); },
    kill: (a) => act("kill", a), freeze: (a) => act("freeze", a),
    outage: () => { visit("top"); document.getElementById("outage").click(); },
    open: (a) => ["work", "experience", "about", "contact"].includes(a) ? visit(a) : print("Choose work, experience, about or contact.", "bad"),
    resume: () => { print("Downloading the resume."); document.querySelector("a[download]").click(); },
    email: () => print("sanathkumarchiguru@gmail.com"),
    github: () => print("https://github.com/sanath2000"),
    linkedin: () => print("https://www.linkedin.com/in/sanath-chigurumamidi-3a42a51a0/"),
    clear: () => out.replaceChildren(), exit: () => box.close(),
  };
  function act(what, a) {
    if (!/^[1-4]$/.test(a ?? "")) return print("Choose a thread from 1 to 4.", "bad");
    visit("sim"); setTimeout(() => window.threads[what](+a), 900);
  }
  const open = () => { if (box.open) return; box.showModal(); if (!out.childElementCount) print("Type help to see what you can do."); input.focus(); };
  document.getElementById("conform").addEventListener("submit", (e) => {
    e.preventDefault(); const text = input.value.trim(); input.value = ""; if (!text) return;
    past.push(text); back = past.length; print(`> ${text}`, "you");
    const [name, arg] = text.toLowerCase().split(/\s+/);
    if (Object.hasOwn(cmds, name)) cmds[name](arg); else print(`I don’t know “${name}”. Type help for the list.`, "bad");
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && back > 0) { e.preventDefault(); input.value = past[--back]; }
    if (e.key === "ArrowDown") { e.preventDefault(); back = Math.min(past.length, back + 1); input.value = past[back] ?? ""; }
  });
  for (const b of document.querySelectorAll("[data-console]")) b.addEventListener("click", open);
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  addEventListener("keydown", (e) => {
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !e.target.closest("input,textarea"))) { e.preventDefault(); open(); }
  });
}
