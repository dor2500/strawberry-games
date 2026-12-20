(() => {
  const G = window.GAMES;
  const $ = (s, r = document) => r.querySelector(s);
  const store = {
    get(k, d) { try { const v = localStorage.getItem("bg:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("bg:" + k, JSON.stringify(v)); } catch {} },
  };
  const live = {}; // repo name -> {stars, pushed}

  // ---------- sound (Web Audio, no files) ----------
  let actx = null, muted = store.get("muted", false);
  const muteBtn = $("#muteBtn");
  const paintMute = () => { muteBtn.textContent = muted ? "🔇" : "🔊"; };
  paintMute();
  muteBtn.onclick = () => { muted = !muted; store.set("muted", muted); paintMute(); beep(660, .06); };
  function beep(freq = 520, dur = .08, type = "square", vol = .05, slide = 0) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + .02);
    } catch {}
  }
  window.bananaSound = beep;

  // ---------- toasts ----------
  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast"; el.textContent = msg;
    $("#toasts").appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }
  window.bananaToast = toast;

  // ---------- banana counter + achievements ----------
  let peels = store.get("peels", 0);
  const peelEl = $("#peelCount");
  const goals = { 10: "🏅 10 בננות! קוף מתחיל", 50: "🥈 50 בננות! קוף מקצועי", 100: "🥇 100 בננות! מלך הג׳ונגל", 250: "👑 250 בננות! קוף אגדי", 500: "🚀 500 בננות. אולי כדאי לשחק במשחקים?" };
  peelEl.textContent = peels;
  function addPeel(n = 1, x, y) {
    for (let i = 0; i < n; i++) {
      peels++;
      if (goals[peels]) { toast(goals[peels]); beep(880, .25, "triangle", .07, 400); }
    }
    peelEl.textContent = peels; store.set("peels", peels);
    if (x != null) burst(x, y, Math.min(8, 3 + n));
  }
  window.addPeel = addPeel;
  function burst(x, y, count = 6, ch = "🍌") {
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "pop-banana"; s.textContent = ch;
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
      s.style.left = x - 12 + "px"; s.style.top = y - 12 + "px";
      s.style.setProperty("--dx", Math.cos(a) * d + "px");
      s.style.setProperty("--dy", Math.sin(a) * d - 40 + "px");
      s.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      document.body.appendChild(s); setTimeout(() => s.remove(), 950);
    }
  }
  const clickBanana = (e) => { e.preventDefault(); addPeel(1, e.clientX, e.clientY); beep(300 + Math.random() * 500, .07, "square", .04); rain.boost(4); };
  $("#bigBanana").addEventListener("click", clickBanana);
  $("#logoBtn").addEventListener("click", clickBanana);

  // ---------- falling banana background ----------
  const rain = (() => {
    const c = $("#rain"), ctx = c.getContext("2d");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W, H, items = [], mx = -999, my = -999, party = false;
    const icons = ["🍌", "🍌", "🍌", "🍃", "🌴"];
    const resize = () => { W = c.width = innerWidth * devicePixelRatio; H = c.height = innerHeight * devicePixelRatio; };
    resize(); addEventListener("resize", resize);
    addEventListener("pointermove", (e) => { mx = e.clientX * devicePixelRatio; my = e.clientY * devicePixelRatio; });
    const mk = (top) => ({
      x: Math.random() * W, y: top ? -40 : Math.random() * H, s: (14 + Math.random() * 18) * devicePixelRatio,
      v: (.3 + Math.random() * .7) * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - .5) * .02,
      ch: icons[(Math.random() * icons.length) | 0], a: .12 + Math.random() * .18, vx: 0,
    });
    for (let i = 0; i < (reduce ? 0 : 26); i++) items.push(mk(false));
    function frame() {
      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const p of items) {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy, R = 110 * devicePixelRatio;
        if (d2 < R * R) { const d = Math.sqrt(d2) || 1; p.vx += dx / d * .6; }
        p.vx *= .94; p.x += p.vx; p.y += p.v * (party ? 4 : 1); p.r += p.vr * (party ? 6 : 1);
        if (p.y > H + 40) Object.assign(p, mk(true));
        ctx.save(); ctx.globalAlpha = party ? .9 : p.a; ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.font = p.s + "px serif"; ctx.fillText(p.ch, 0, 0); ctx.restore();
      }
      if (items.length > 60 && !party) items.length = Math.max(26, items.length - 1);
      requestAnimationFrame(frame);
    }
    if (!reduce) requestAnimationFrame(frame);
    return {
      boost(n) { if (reduce) return; for (let i = 0; i < n; i++) items.push(mk(true)); },
      party(on) { party = on; if (on) this.boost(80); },
    };
  })();

  // ---------- marquee ----------
  const mq = G.map((g) => `<span>${g.emoji} <b>${g.title}</b></span>`).join("");
  $("#marquee").innerHTML = mq + mq;

  // ---------- filters ----------
  const CATS = [
    ["all", "🍌 הכול"], ["play", "▶ שחקו עכשיו"], ["mod", "🗣️ מודים בעברית"],
    ["original", "✨ מקוריים"], ["retro", "👾 רטרו"], ["fav", "❤️ מועדפים"],
  ];
  let favs = new Set(store.get("favs", []));
  let state = { cat: "all", plat: "", q: "" };
  const count = (k) => k === "all" ? G.length : k === "fav" ? favs.size : G.filter((g) => g.cats.includes(k)).length;
  function renderChips() {
    $("#cats").innerHTML = CATS.map(([k, label]) =>
      `<button class="chip" role="tab" data-cat="${k}" aria-selected="${state.cat === k}">${label}<small>${count(k)}</small></button>`).join("");
  }
  $("#cats").onclick = (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    state.cat = b.dataset.cat; beep(440, .05); renderChips(); renderGrid();
  };
  const plats = [...new Set(G.flatMap((g) => g.plat))];
  $("#plat").innerHTML = `<option value="">כל הפלטפורמות</option>` + plats.map((p) => `<option>${p}</option>`).join("");
  $("#plat").onchange = (e) => { state.plat = e.target.value; renderGrid(); };
  $("#q").oninput = (e) => { state.q = e.target.value.trim().toLowerCase(); renderGrid(); };

  const img = (g, i = 0) => `img/${g.id}-${i}.jpg`;
  const ago = (iso) => {
    if (!iso) return "";
    const d = Math.floor((Date.now() - new Date(iso)) / 864e5);
    return d <= 0 ? "עודכן היום" : d === 1 ? "עודכן אתמול" : d < 30 ? `עודכן לפני ${d} ימים` : `עודכן לפני ${Math.round(d / 30)} חודשים`;
  };

  function visible() {
    return G.filter((g) => {
      if (state.cat === "fav" ? !favs.has(g.id) : state.cat !== "all" && !g.cats.includes(state.cat)) return false;
      if (state.plat && !g.plat.includes(state.plat)) return false;
      if (state.q && !(g.title + " " + g.en + " " + g.desc + " " + g.id).toLowerCase().includes(state.q)) return false;
      return true;
    });
  }
  function renderGrid() {
    const list = visible();
    $("#grid").innerHTML = list.map((g, i) => {
      const L = live[g.id] || {};
      return `<article class="card" tabindex="0" data-id="${g.id}" style="--i:${i}">
        <div class="cover ${g.shots ? "" : "emoji"}">
          ${g.shots ? `<img src="${img(g)}" alt="" loading="lazy">` : g.emoji}
          <div class="glare"></div>
          ${g.play ? `<span class="badge-play">▶ שחקו בדפדפן</span>` : ""}
          <button class="fav ${favs.has(g.id) ? "on" : ""}" data-fav="${g.id}" aria-label="מועדף">${favs.has(g.id) ? "❤️" : "🤍"}</button>
        </div>
        <div class="card-body">
          <h3><span>${g.emoji}</span>${g.title}</h3>
          <p>${g.desc}</p>
          <div class="card-foot">
            <div class="plats">${g.plat.map((p) => `<span class="plat">${p}</span>`).join("")}</div>
            <span class="meta">${L.stars ? `<span class="star">★</span> ${L.stars} · ` : ""}${g.ver || ""}</span>
          </div>
        </div>
      </article>`;
    }).join("");
    $("#empty").hidden = list.length > 0;
    $("#resultLine").textContent = list.length === G.length ? `${G.length} משחקים בארקייד` : `מציג ${list.length} מתוך ${G.length}`;
  }

  // card interactions: tilt, fav, open
  const grid = $("#grid");
  grid.addEventListener("pointermove", (e) => {
    const card = e.target.closest(".card"); if (!card || e.pointerType !== "mouse") return;
    const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    card.style.transform = `perspective(800px) rotateY(${(px - .5) * 10}deg) rotateX(${(.5 - py) * 10}deg) translateY(-4px)`;
    const gl = card.querySelector(".glare"); gl.style.setProperty("--gx", px * 100 + "%"); gl.style.setProperty("--gy", py * 100 + "%");
  });
  grid.addEventListener("pointerout", (e) => {
    const card = e.target.closest(".card");
    if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
  });
  grid.addEventListener("click", (e) => {
    const f = e.target.closest("[data-fav]");
    if (f) {
      e.stopPropagation();
      const id = f.dataset.fav;
      if (favs.has(id)) { favs.delete(id); beep(300, .08, "sine"); }
      else { favs.add(id); beep(700, .12, "sine", .06, 300); const r = f.getBoundingClientRect(); burst(r.x + 18, r.y + 18, 5, "❤️"); }
      store.set("favs", [...favs]); renderChips(); renderGrid();
      return;
    }
    const card = e.target.closest(".card"); if (card) open(card.dataset.id);
  });
  grid.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("card")) open(e.target.dataset.id); });

  // ---------- modal ----------
  const modal = $("#modal");
  function open(id) {
    const g = G.find((x) => x.id === id); if (!g) return;
    beep(520, .08, "triangle", .06, 200);
    const main = $("#mMain");
    if (g.shots) {
      main.className = "m-main"; main.innerHTML = `<img src="${img(g)}" alt="${g.title}">`;
      $("#mThumbs").innerHTML = g.shots > 1 ? Array.from({ length: g.shots }, (_, i) => `<img src="${img(g, i)}" data-i="${i}" class="${i ? "" : "on"}" alt="">`).join("") : "";
    } else { main.className = "m-main emoji"; main.textContent = g.emoji; $("#mThumbs").innerHTML = ""; }
    $("#mEmoji").textContent = g.emoji; $("#mTitle").textContent = g.title; $("#mEn").textContent = g.en;
    $("#mDesc").textContent = g.desc;
    const catName = { play: "שחקו עכשיו", mod: "מוד בעברית", original: "מקורי", retro: "רטרו" };
    $("#mTags").innerHTML = g.cats.map((c) => `<span class="plat">${catName[c]}</span>`).join("") + g.plat.map((p) => `<span class="plat">${p}</span>`).join("");
    const L = live[g.id] || {};
    $("#mMeta").innerHTML = [g.ver && `📦 ${g.ver}`, L.stars && `★ ${L.stars} כוכבים`, ago(L.pushed)].filter(Boolean).map((x) => `<span>${x}</span>`).join("");
    const repo = `https://github.com/dor2500/${g.id}`;
    $("#mActions").innerHTML =
      (g.play ? `<a class="btn" href="${g.play}" target="_blank" rel="noopener">▶ שחקו עכשיו</a>` : "") +
      (g.ver ? `<a class="btn ${g.play ? "btn-dark" : ""}" href="${repo}/releases/latest" target="_blank" rel="noopener">⬇ הורדה</a>` : "") +
      `<a class="btn btn-dark" href="${repo}" target="_blank" rel="noopener">💻 קוד בגיטהאב</a>` +
      `<button class="btn btn-dark" id="mShare">🔗 שתפו</button>`;
    $("#mShare").onclick = async () => {
      const url = location.origin + location.pathname + "#game=" + g.id;
      try { if (navigator.share) await navigator.share({ title: g.title, url }); else { await navigator.clipboard.writeText(url); toast("📋 הקישור הועתק"); } } catch {}
    };
    history.replaceState(null, "", "#game=" + g.id);
    if (!modal.open) modal.showModal();
  }
  window.openGame = open;
  $("#mThumbs").onclick = (e) => {
    const t = e.target.closest("img[data-i]"); if (!t) return;
    $("#mMain img").src = t.src;
    document.querySelectorAll("#mThumbs img").forEach((x) => x.classList.toggle("on", x === t));
  };
  $("#closeModal").onclick = () => modal.close();
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
  modal.addEventListener("close", () => history.replaceState(null, "", location.pathname));

  // ---------- trailer ----------
  const tr = $("#trailer"), tv = $("#trailerVid");
  $("#trailerBtn").onclick = () => { tr.showModal(); tv.currentTime = 0; tv.play().catch(() => {}); };
  $("#closeTrailer").onclick = () => tr.close();
  tr.addEventListener("click", (e) => { if (e.target === tr) tr.close(); });
  tr.addEventListener("close", () => tv.pause());

  // ---------- banana roulette (slot machine) ----------
  let spinning = false;
  $("#spinBtn").onclick = () => {
    if (spinning) return; spinning = true;
    const pick = G[(Math.random() * G.length) | 0];
    const seq = [];
    for (let i = 0; i < 34; i++) seq.push(G[(Math.random() * G.length) | 0]);
    seq.push(pick);
    const reel = $("#reel");
    reel.innerHTML = seq.map((g) => `<div><span>${g.emoji}</span>${g.title}</div>`).join("");
    reel.style.transition = "none"; reel.style.transform = "translateY(0)";
    $("#spinOv").hidden = false;
    const H = 96, total = (seq.length - 1) * H, dur = 2600, t0 = performance.now();
    let lastIdx = -1;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4), y = e * total;
      reel.style.transform = `translateY(${-y}px)`;
      const idx = Math.floor(y / H); if (idx !== lastIdx) { lastIdx = idx; beep(300 + idx * 12, .03, "square", .03); }
      if (k < 1) requestAnimationFrame(step);
      else {
        beep(660, .12, "triangle", .07); setTimeout(() => beep(990, .25, "triangle", .07), 120);
        setTimeout(() => { $("#spinOv").hidden = true; spinning = false; open(pick.id); burst(innerWidth / 2, innerHeight / 2, 12); }, 650);
      }
    };
    requestAnimationFrame(step);
  };

  // ---------- keyboard: "/" search, "r" roulette, konami ----------
  const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kpos = 0;
  addEventListener("keydown", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === konami[kpos] ? kpos + 1 : k === konami[0] ? 1 : 0;
    if (kpos === konami.length) {
      kpos = 0;
      const on = !document.body.classList.contains("party");
      document.body.classList.toggle("party", on); rain.party(on);
      toast(on ? "🍌🍌 מצב בננה מטורפת הופעל! 🍌🍌" : "מצב בננה מטורפת כבוי");
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .15, "square", .05), i * 110));
      return;
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (typing || modal.open || tr.open || window.monkeyPlaying) return;
    if (e.key === "/") { e.preventDefault(); $("#q").focus(); }
    else if (k === "r") $("#spinBtn").click();
  });

  // ---------- stats + live github data ----------
  function counters() {
    const vals = {
      games: G.length, play: count("play"), mods: count("mod"),
      stars: Object.values(live).reduce((s, x) => s + (x.stars || 0), 0),
    };
    document.querySelectorAll("[data-count]").forEach((el) => {
      const to = vals[el.dataset.count], from = +el.textContent || 0, t0 = performance.now();
      const tick = (t) => { const k = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  async function loadLive() {
    const cached = store.get("live", null);
    if (cached && Date.now() - cached.t < 36e5) { Object.assign(live, cached.d); return; }
    try {
      const r = await fetch("https://api.github.com/users/dor2500/repos?per_page=100&sort=pushed");
      if (!r.ok) throw 0;
      const d = {};
      for (const x of await r.json()) d[x.name] = { stars: x.stargazers_count, pushed: x.pushed_at };
      Object.assign(live, d); store.set("live", { t: Date.now(), d });
    } catch { if (cached) Object.assign(live, cached.d); }
  }

  renderChips(); renderGrid(); counters();
  loadLive().then(() => { renderGrid(); counters(); });
  const m = location.hash.match(/game=([\w-]+)/); if (m) open(m[1]);
})();
