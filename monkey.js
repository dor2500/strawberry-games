// קוף הבננות: משחק קטן ומקורי לאתר
(() => {
  const c = document.getElementById("mk"), ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  const ov = document.getElementById("mkOverlay"), sub = document.getElementById("mkSub"), bestEl = document.getElementById("bestScore");
  const snd = (...a) => window.bananaSound && window.bananaSound(...a);
  let best = +(localStorage.getItem("bg:best") || 0); bestEl.textContent = best;

  const TYPES = [
    { ch: "🍌", pts: 1, w: 60 },
    { ch: "🍌", pts: 5, w: 6, gold: true },
    { ch: "🍌", pts: 3, w: 10, bunch: true },
    { ch: "🥥", bad: true, w: 16 },
    { ch: "🍌", bad: true, rotten: true, w: 10 },
  ];
  const pickType = () => { let r = Math.random() * TYPES.reduce((s, t) => s + t.w, 0); for (const t of TYPES) if ((r -= t.w) < 0) return t; return TYPES[0]; };

  let st, keys = {}, raf = 0, last = 0;
  function reset() {
    st = { x: W / 2, vx: 0, score: 0, lives: 3, items: [], parts: [], t: 0, spawn: 0, combo: 0, shake: 0, flash: 0, over: false, paused: false, face: "🐵", faceT: 0 };
  }
  reset();

  function spawn() {
    const t = pickType(), speed = 2.2 + Math.min(5, st.t / 1400);
    st.items.push({ ...t, x: 30 + Math.random() * (W - 60), y: -30, v: speed * (0.8 + Math.random() * 0.5), r: Math.random() * 6, vr: (Math.random() - .5) * .12 });
  }
  function pop(x, y, ch, n = 8, color) {
    for (let i = 0; i < n; i++) st.parts.push({ x, y, vx: (Math.random() - .5) * 7, vy: -Math.random() * 6 - 1, life: 40, ch, color });
  }

  function update(dt) {
    st.t += dt;
    const acc = 1.1;
    if (keys.left) st.vx -= acc * dt; if (keys.right) st.vx += acc * dt;
    if (st.target != null) st.vx += (st.target - st.x) * .02 * dt;
    st.vx *= Math.pow(.82, dt); st.x = Math.max(32, Math.min(W - 32, st.x + st.vx * dt));
    st.spawn -= dt;
    if (st.spawn <= 0) { spawn(); st.spawn = Math.max(14, 48 - st.t / 160) * (0.6 + Math.random() * 0.7); }
    const my = H - 62;
    for (const it of st.items) {
      it.y += it.v * dt; it.r += it.vr * dt;
      if (!it.done && it.y > my - 30 && it.y < my + 20 && Math.abs(it.x - st.x) < 44) {
        it.done = true;
        if (it.bad) {
          st.lives--; st.combo = 0; st.shake = 14; st.flash = 1; st.face = "🙈"; st.faceT = 50;
          pop(it.x, it.y, "💥", 6); snd(160, .3, "sawtooth", .07, -100);
          if (st.lives <= 0) return end();
        } else {
          st.combo++;
          const mult = st.combo >= 15 ? 3 : st.combo >= 6 ? 2 : 1, pts = it.pts * mult;
          st.score += pts; st.face = it.gold ? "🤩" : "😋"; st.faceT = 25;
          pop(it.x, it.y, null, 10, it.gold ? "#ffe066" : "#ffd23f");
          st.parts.push({ x: it.x, y: it.y - 10, vx: 0, vy: -1.2, life: 45, txt: "+" + pts });
          snd(it.gold ? 1046 : 520 + Math.min(st.combo, 20) * 25, .08, "square", .05);
          if (window.addPeel) window.addPeel(1);
        }
      } else if (!it.done && it.y > H + 30) {
        it.done = true;
        if (!it.bad) st.combo = 0;
      }
    }
    st.items = st.items.filter((i) => !i.done);
    for (const p of st.parts) { p.x += p.vx * dt; p.y += p.vy * dt; if (!p.txt) p.vy += .25 * dt; p.life -= dt; }
    st.parts = st.parts.filter((p) => p.life > 0);
    if (st.shake > 0) st.shake -= dt; if (st.flash > 0) st.flash -= .05 * dt; if (st.faceT > 0 && (st.faceT -= dt) <= 0) st.face = "🐵";
  }

  function drawBg() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0f2a1a"); g.addColorStop(.7, "#1d4a26"); g.addColorStop(1, "#3a2a10");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .18; ctx.font = "70px serif"; ctx.textAlign = "center";
    ctx.fillText("🌴", 40, H - 110); ctx.fillText("🌴", W - 40, H - 150); ctx.fillText("🌿", W / 2, H - 40);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#2b1d0a"; ctx.fillRect(0, H - 22, W, 22);
  }
  function draw() {
    ctx.save();
    if (st.shake > 0) ctx.translate((Math.random() - .5) * st.shake, (Math.random() - .5) * st.shake);
    drawBg();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const it of st.items) {
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.r);
      if (it.gold) { ctx.shadowColor = "#ffe066"; ctx.shadowBlur = 22; }
      if (it.rotten) ctx.filter = "grayscale(1) brightness(.45) sepia(1) hue-rotate(50deg)";
      ctx.font = (it.bunch ? 44 : 36) + "px serif"; ctx.fillText(it.ch, 0, 0);
      if (it.bunch) { ctx.fillText(it.ch, -12, 6); ctx.fillText(it.ch, 12, 6); }
      ctx.restore();
    }
    // monkey
    ctx.save(); ctx.translate(st.x, H - 62); ctx.rotate(st.vx * .03);
    ctx.font = "62px serif"; ctx.fillText(st.face, 0, 0); ctx.restore();
    for (const p of st.parts) {
      ctx.globalAlpha = Math.max(0, p.life / 40);
      if (p.txt) { ctx.font = "bold 24px Rubik, sans-serif"; ctx.fillStyle = "#ffd23f"; ctx.fillText(p.txt, p.x, p.y); }
      else if (p.ch) { ctx.font = "26px serif"; ctx.fillText(p.ch, p.x, p.y); }
      else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    // HUD
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(0, 0, W, 46);
    ctx.font = "bold 22px Rubik, sans-serif"; ctx.fillStyle = "#fbf3dc";
    ctx.textAlign = "right"; ctx.fillText("🍌 " + st.score, W - 14, 24);
    ctx.textAlign = "left"; ctx.fillText("❤️".repeat(Math.max(0, st.lives)) + "🖤".repeat(3 - Math.max(0, st.lives)), 12, 24);
    if (st.combo >= 6) { ctx.textAlign = "center"; ctx.fillStyle = st.combo >= 15 ? "#ff7a3d" : "#ffd23f"; ctx.fillText((st.combo >= 15 ? "🔥 x3" : "🔥 x2") + "  רצף " + st.combo, W / 2, 24); }
    if (st.flash > 0) { ctx.fillStyle = `rgba(255,60,60,${st.flash * .35})`; ctx.fillRect(0, 0, W, H); }
    if (st.paused) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 36px Rubik"; ctx.fillText("השהיה", W / 2, H / 2); }
    ctx.restore();
  }

  function loop(t) {
    const dt = Math.min(3, (t - last) / 16.667 || 1); last = t;
    if (!st.paused && !st.over) update(dt);
    draw();
    if (!st.over) raf = requestAnimationFrame(loop);
  }
  function start() {
    reset(); ov.hidden = true; window.monkeyPlaying = true;
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    snd(440, .1, "triangle", .06, 440);
  }
  function end() {
    st.over = true; window.monkeyPlaying = false; draw();
    const rec = st.score > best;
    if (rec) { best = st.score; localStorage.setItem("bg:best", best); bestEl.textContent = best; window.bananaToast && window.bananaToast("🏆 שיא חדש בקוף הבננות: " + best); }
    sub.innerHTML = `${rec ? "🏆 שיא חדש! " : ""}אספתם <b>${st.score}</b> נקודות`;
    document.getElementById("mkStart").textContent = "↻ עוד סיבוב";
    ov.hidden = false;
    [392, 330, 262].forEach((f, i) => setTimeout(() => snd(f, .2, "triangle", .06), i * 150));
  }
  document.getElementById("mkStart").onclick = start;

  const map = { ArrowLeft: "left", a: "left", A: "left", "ש": "left", ArrowRight: "right", d: "right", D: "right", "ג": "right" };
  addEventListener("keydown", (e) => {
    if (!window.monkeyPlaying) return;
    if (map[e.key]) { keys[map[e.key]] = true; st.target = null; e.preventDefault(); }
    if (e.key === "p" || e.key === "P" || e.key === "פ") st.paused = !st.paused;
  });
  addEventListener("keyup", (e) => { if (map[e.key]) keys[map[e.key]] = false; });
  const toX = (e) => { const r = c.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
  c.addEventListener("pointerdown", (e) => { if (window.monkeyPlaying) { st.target = toX(e); c.setPointerCapture(e.pointerId); } });
  c.addEventListener("pointermove", (e) => { if (window.monkeyPlaying && (e.buttons || e.pointerType !== "mouse")) st.target = toX(e); else if (window.monkeyPlaying && e.pointerType === "mouse") st.target = toX(e); });
  // pause when scrolled away
  new IntersectionObserver(([en]) => { if (!en.isIntersecting && window.monkeyPlaying) st.paused = true; }).observe(c);
  window.__monkey = { get st() { return st; }, start };
  draw();
})();
