/* Gym Tracker — app logic: the home screen and its plans, streaks, day/date selection, set logging, timers, the weeks and runs of the running plan, auto-playing media. */
(function () {
  "use strict";
  var G = window.GYM, P = window.Poses, G3 = window.Gym3D || null, REEL = window.Reel || null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ───────────── dates ───────────── */
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DOWN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseISO(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dayDiff(a, b) { return Math.round((b - a) / 864e5); }
  function weekStart(d) { return addDays(d, -((d.getDay() + 6) % 7)); }
  function validISO(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parseISO(s)) === s; }
  var todayISO = iso(new Date());
  var DEBUG = location.search.indexOf("debug") >= 0;
  var PLAN = G.PLANS[0], byDow = {}, WARM_IDS = [], inPlan = false;      // the plan whose days and log are loaded; inPlan = its page is showing, not the home screen
  function baseOf(s) { return byDow[parseISO(s).getDay()]; }      // the weekday: its colour, and whether it is a rest day
  function dayOf(s) { return PLAN.run ? PLAN.run.day(parseISO(s).getDay(), S.level, weekOf(s)) : baseOf(s); }      // in the running plan a day also depends on the level and the week

  /* ───────────── icons ───────────── */
  var SV = function (p, x) { return '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" ' + (x || 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"') + '>' + p + "</svg>"; };
  var I = {
    check: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    play: SV('<path d="M8 5.5v13l11-6.5z"/>', 'fill="currentColor"'),
    pause: SV('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>', 'fill="currentColor"'),
    flame: SV('<path d="M12.4 2.2c.4 3.1 2 4.5 3.6 6.2 1.5 1.7 3 3.5 3 6.4a7 7 0 0 1-14 0c0-2.2 1-3.8 2.2-5 .3 1.4 1 2.2 2 2.6C8.8 8.6 10 4.8 12.4 2.2z"/>', 'fill="currentColor"'),
    left: SV('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
    right: SV('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
    timer: SV('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/>'),
    x: SV('<path d="M6 6l12 12M18 6L6 18"/>'),
    plus: SV('<path d="M12 5v14M5 12h14"/>'),
    minus: SV('<path d="M5 12h14"/>'),
    sound: SV('<path d="M4.5 9.5v5H8l4.5 4v-13L8 9.5z"/><path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.7 7.7 0 0 1 0 10.8"/>'),
    mute: SV('<path d="M4.5 9.5v5H8l4.5 4v-13L8 9.5z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>'),
    dumbbell: SV('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>')
  };
  /* equipment icons for the alternatives */
  var KIND = {
    db: I.dumbbell,
    bb: SV('<path d="M2 12h20M5.5 8.5v7M8.5 6v12M15.5 6v12M18.5 8.5v7"/>'),
    cable: SV('<circle cx="12" cy="4.8" r="2.2"/><path d="M12 7v7M7.8 14h8.4l-1.7 5.6H9.5z"/>'),
    machine: SV('<rect x="4" y="3.5" width="6.5" height="17" rx="1.6"/><path d="M4 8h6.5M4 12h6.5M4 16h6.5M10.5 6H16a3 3 0 0 1 3 3v2.5M15 20.5V15h5"/>'),
    body: SV('<circle cx="12" cy="4.6" r="2.2"/><path d="M12 7.2v7.3M7 10.4h10M12 14.5L8.8 21M12 14.5l3.2 6.5"/>'),
    band: SV('<rect x="6.5" y="3" width="11" height="18" rx="5.5"/><rect x="10" y="6.6" width="4" height="10.8" rx="2"/>')
  };

  /* ───────────── state & persistence ─────────────
     Everything lives in S. It is cached in localStorage and, when the page's db is available,
     synced to one private document per month (data/users/<id>/m2026-11) plus a prefs document. */
  var S = { v: 1, level: 0, pu: 0, log: {} };
  var sel = todayISO, calMonth = null;
  var saveT = null, lsOK = true;

  function normDay(d) {
    if (!d || typeof d !== "object") d = {};
    if (d.s !== "w" && d.s !== "r") d.s = "";
    ["w", "x", "c", "h"].forEach(function (k) { if (!d[k] || typeof d[k] !== "object" || Array.isArray(d[k])) d[k] = {}; });
    d.u = +d.u || 0;
    Object.keys(d.x).forEach(function (id) {
      var r = d.x[id];
      if (!r || typeof r !== "object") { delete d.x[id]; return; }
      r.s = (Array.isArray(r.s) ? r.s : []).map(function (q) {
        if (Array.isArray(q)) return [q[0] == null ? "" : String(q[0]), q[1] == null ? "" : String(q[1]), q[2] ? 1 : 0];
        q = q || {};
        return [q.w == null ? "" : String(q.w), q.r == null ? "" : String(q.r), q.d ? 1 : 0];
      });
      r.a = r.a | 0;
    });
    return d;
  }
  /* remote shape: sets as objects, because nested arrays are not safe in every document store */
  function packDay(d) {
    var o = JSON.parse(JSON.stringify(d));
    Object.keys(o.x || {}).forEach(function (id) {
      o.x[id].s = (o.x[id].s || []).map(function (q) { q = q || []; return { w: String(q[0] || ""), r: String(q[1] || ""), d: q[2] ? 1 : 0 }; });
    });
    return o;
  }
  /* snapshots from the db are frozen: always clone before keeping them */
  function unpackDay(d) { return normDay(JSON.parse(JSON.stringify(d || {}))); }

  function dayLog(k, make) {
    var l = S.log[k];
    if (!l && make) l = S.log[k] = { s: "", w: {}, x: {}, c: {}, h: {}, u: 0 };
    return l;
  }
  function touch(k) {
    var l = dayLog(k, true); l.u = Date.now();
    if (PLAN.synced) R.dirty["m" + k.slice(0, 7)] = 1;
    scheduleSave();
  }
  function touchPrefs() { S.pu = Date.now(); if (PLAN.synced) R.dirty.prefs = 1; scheduleSave(); }
  function clampLevel(n) { n = n | 0; return n < 0 ? 0 : n > 2 ? 2 : n; }
  function loadLocal() {
    S.level = 0; S.pu = 0; S.log = {}; S.wk = S.best = undefined;      // wk and best belong to the running plan: the weeks chosen by hand, and a recent race time
    try {
      var raw = localStorage.getItem(PLAN.key);
      if (!raw && !PLAN.synced && !PLAN.run) S.level = clampLevel((JSON.parse(localStorage.getItem(G.PLANS[0].key)) || {}).level);      // a new plan starts at the level already chosen in the 7-Day plan
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.log && typeof o.log === "object") {
          S.level = clampLevel(o.level); S.pu = +o.pu || 0; S.log = {};
          Object.keys(o.log).forEach(function (k) { if (validISO(k)) S.log[k] = normDay(o.log[k]); });
          if (PLAN.run && o.wk && typeof o.wk === "object") S.wk = o.wk;
          if (PLAN.run && Array.isArray(o.best) && o.best[0] > 0 && o.best[1] > 0) S.best = o.best;
        }
      }
    } catch (e) { lsOK = false; }
  }
  function saveLocal() { try { localStorage.setItem(PLAN.key, JSON.stringify(S)); lsOK = true; } catch (e) { lsOK = false; } }
  function scheduleSave() {
    clearTimeout(saveT);
    saveT = setTimeout(function () { saveT = null; saveLocal(); flushRemote(); drawSync(); }, 700);
  }
  function flushNow() {
    commitInput();
    if (saveT) { clearTimeout(saveT); saveT = null; saveLocal(); flushRemote(); }
  }

  /* load a plan's days and its own log */
  function usePlan(p) {
    flushNow();
    PLAN = p; byDow = {}; WARM_IDS = [];
    p.days.forEach(function (d) { byDow[d.dow] = d; });
    p.warm.forEach(function (b) { b.moves.forEach(function (m) { WARM_IDS.push(m.id); }); });
    loadLocal();
  }

  var R = { db: null, uid: null, ready: false, dirty: {}, busy: false, pulling: false, last: 0, off: false, fail: 0, state: "" };
  var HARD = ["invalid_argument", "quota_exceeded", "revoked", "not_granted", "capability_disabled", "capability_removed", "transform_error"];
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) { var t = setTimeout(function () { rej({ code: "unavailable" }); }, ms); p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); }); });
  }
  function drawSync() {
    var el = $("#syncNote"); if (!el) return;
    var txt, cls = "";
    if (!PLAN.synced && lsOK) txt = "Saved on this device.";
    else if (R.state === "ok") { txt = "Synced. Your log is private to you."; cls = "ok"; }
    else if (R.state === "full") { txt = "Storage for this page is full, so new entries are saved on this device only."; cls = "warn"; }
    else if (R.state === "retry") { txt = "Couldn’t sync just now. Your log is saved on this device and sync retries with your next change."; cls = "warn"; }
    else if (!lsOK) { txt = "This view can’t store data, so your log won’t be kept after you close it."; cls = "warn"; }
    else txt = "Saved on this device.";
    el.textContent = txt; el.className = "sync" + (cls ? " " + cls : "");
  }
  function setSync(s) { R.state = s; drawSync(); }
  function rerenderSoft() {
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { refreshAll(); renderStreak(); renderSelector(); } else renderAll();
  }
  /* the runtime may attach window.claude a moment after this script runs, so look a few times */
  function connect(n) {
    if (R.db || R.off) return;
    var c = window.claude;
    if (!c || typeof c.use !== "function") { if (n < 6) setTimeout(function () { connect(n + 1); }, 400 * (n + 1)); return; }
    Promise.all([c.use("db"), c.use("user")]).then(function (r) {
      var db = r[0], user = r[1];
      if (!db || !user || typeof user.id !== "function") return null;
      return Promise.resolve(user.id()).then(function (id) {
        if (!id) return;
        R.db = db; R.uid = String(id);
        pull();
      });
    }).catch(function () { /* stay local */ });
  }
  function pull() {
    if (!R.db || R.off || R.pulling || !PLAN.synced) return;
    var col;
    try { col = R.db.collection("data/users/" + R.uid); } catch (e) { R.off = true; return; }
    R.pulling = true; R.last = Date.now();
    withTimeout(col.get(), 10000).then(function (snap) {
      R.pulling = false;
      if (!PLAN.synced) return;
      var remoteU = {}, changed = false, seenPrefs = false;
      ((snap && snap.docs) || []).forEach(function (d) {
        if (!d || d.exists === false) return;
        var data = d.data() || {};
        if (d.id === "prefs") {
          seenPrefs = true;
          if ((+data.u || 0) > (S.pu || 0)) { S.level = clampLevel(data.level); S.pu = +data.u; changed = true; }
          else if ((+data.u || 0) < (S.pu || 0)) R.dirty.prefs = 1;
        } else if (/^m\d{4}-\d{2}$/.test(d.id) && data.days && typeof data.days === "object") {
          Object.keys(data.days).forEach(function (k) {
            if (!validISO(k) || k.slice(0, 7) !== d.id.slice(1)) return;
            var rd = data.days[k] || {}, ld = S.log[k], ru = +rd.u || 0;
            remoteU[k] = ru;
            if (!ld || ru > (ld.u || 0)) { S.log[k] = unpackDay(rd); changed = true; }
          });
        }
      });
      if (!seenPrefs && S.pu) R.dirty.prefs = 1;
      Object.keys(S.log).forEach(function (k) { if ((S.log[k].u || 0) > (remoteU[k] || 0)) R.dirty["m" + k.slice(0, 7)] = 1; });
      R.ready = true; R.fail = 0; setSync("ok");
      saveLocal();
      if (changed) rerenderSoft();
      flushRemote();
    }, function () { R.pulling = false; });
  }
  function flushRemote() {
    if (!R.ready || R.busy || R.off || !PLAN.synced) return;
    var keys = Object.keys(R.dirty); if (!keys.length) return;
    var key = keys[0], body, ref;
    if (key === "prefs") body = { v: 1, level: S.level, u: S.pu };
    else {
      var days = {}, pre = key.slice(1);
      Object.keys(S.log).forEach(function (k) { if (k.slice(0, 7) === pre) days[k] = packDay(S.log[k]); });
      body = { v: 2, days: days };
    }
    try { ref = R.db.doc("data/users/" + R.uid + "/" + key); } catch (e) { R.off = true; setSync(""); return; }
    R.busy = true; delete R.dirty[key];
    ref.set(body).then(function () { R.busy = false; R.fail = 0; if (R.state !== "ok") setSync("ok"); flushRemote(); }, function (err) {
      R.busy = false; R.dirty[key] = 1;
      var code = err && err.code;
      if (HARD.indexOf(code) >= 0) { R.off = true; setSync(code === "quota_exceeded" ? "full" : ""); return; }
      R.fail++;
      if (R.fail === 1 && code !== "resource_exhausted") setTimeout(flushRemote, 1500 + Math.random() * 2000);
      else setSync("retry");
    });
  }

  /* ───────────── streaks ───────────── */
  function statusOf(k) { var l = S.log[k]; return (l && l.s) || ""; }
  /* a rest day that is part of the plan counts by itself when the day before was logged */
  function autoRest(k) { return !!baseOf(k).rest && k <= todayISO && !statusOf(k) && !!statusOf(iso(addDays(parseISO(k), -1))); }
  function shown(k) { return statusOf(k) || (autoRest(k) ? "r" : ""); }
  function streaks() {
    var keys = Object.keys(S.log).filter(function (k) { return statusOf(k); });
    keys.slice().forEach(function (k) { var n = iso(addDays(parseISO(k), 1)); if (autoRest(n)) keys.push(n); });
    keys.sort();
    var best = 0, run = 0, prev = null, rests = [], total = 0, lastEnd = null;
    keys.forEach(function (k) {
      var st = shown(k), d = parseISO(k);
      if (!prev || dayDiff(prev, d) !== 1) { run = 0; rests = []; }
      if (st === "r") {
        rests = rests.filter(function (x) { return dayDiff(x, d) < 7; });
        if (rests.length >= 2) { run = 0; rests = []; }
        rests.push(d);
      } else { run++; total++; }
      if (run > best) best = run;
      prev = d; lastEnd = d;
    });
    var cur = 0;
    if (lastEnd && dayDiff(lastEnd, parseISO(todayISO)) <= 1) cur = run;
    return { cur: cur, best: best, total: total };
  }
  function weekCount(k) {
    var ws = weekStart(parseISO(k)), n = 0;
    for (var i = 0; i < 7; i++) if (statusOf(iso(addDays(ws, i))) === "w") n++;
    return n;
  }

  /* ───────────── plan helpers ───────────── */
  function resolveEx(entry) {
    var id = Array.isArray(entry) ? entry[0] : entry, o = Array.isArray(entry) ? entry[1] : null, out = { id: id }, k;
    for (k in G.X[id]) out[k] = G.X[id][k];
    if (o) for (k in o) out[k] = o[k];
    out.mv = demoOf(out.mv || id);
    return out;
  }
  function demoOf(id) { return (PLAN.demo && PLAN.demo[id]) || id; }
  /* alternative i of an exercise: its id (which finds its videos) and its 3D demo */
  function altId(e, i) { return e.alt[i][4] || e.id + "~" + i; }
  function altMove(e, i) { var id = altId(e, i), x = G.ONLY_ALT[id] || G.X[id]; return demoOf((x && x.mv) || id); }
  function exList(d) { return d.ex.map(resolveEx); }
  function setsOf(e) { return e.lv[S.level][0]; }
  function fmtW(w, each) { return /[a-z]/i.test(w) ? w : w + " kg" + (each ? " each" : ""); }
  function coolKeys(d) {
    var out = [];
    d.stretch.forEach(function (g) { G.STRETCH[g].moves.forEach(function (m) { out.push(g + ":" + m.id); }); });
    return out;
  }
  function estMin(ex) {
    var s = 0;
    if (ex[0].ses) return Math.round((ex.reduce(function (a, e) { return a + e.ses.min; }, 0) + 10) / 5) * 5;      // a run with its warm-up and stretches
    ex.forEach(function (e) {
      var n = e.lv[S.level], r = parseInt(String(n[1]).split("–").pop(), 10) || 10;
      s += n[0] * ((e.timed ? r : r * (e.t[0] + e.t[1] + e.t[2]) * (e.per ? 2 : 1)) + e.r);
    });
    return Math.round((s / 60 + 18) / 5) * 5;
  }
  function progress(k) {
    var l = S.log[k] || {}, d = dayOf(k), ex = exList(d), sT = 0, sD = 0;
    var wD = WARM_IDS.filter(function (id) { return l.w && l.w[id]; }).length;
    ex.forEach(function (e) {
      var n = setsOf(e), rows = (l.x && l.x[e.id] && l.x[e.id].s) || [];
      sT += n;
      for (var i = 0; i < n; i++) if (rows[i] && rows[i][2]) sD++;
    });
    var ck = coolKeys(d), cD = ck.filter(function (key) { return l.c && l.c[key]; }).length;
    return { wD: wD, wT: WARM_IDS.length, sD: sD, sT: sT, cD: cD, cT: ck.length };
  }

  /* ───────────── render: shell pieces ───────────── */
  function setAccent() { document.documentElement.setAttribute("data-day", dayOf(sel).id); }

  function renderNav() {
    var st = streaks();
    var b = $("#navStreak"); if (b) { $("b", b).textContent = st.cur; b.classList.toggle("on", st.cur > 0); b.setAttribute("aria-label", st.cur + " day streak"); }
  }

  function renderSelector() {
    var ws = weekStart(parseISO(sel)), html = "";
    for (var i = 0; i < 7; i++) {
      var d = addDays(ws, i), k = iso(d), def = dayOf(k), st = shown(k);
      html += '<button class="dpill dc' + (k === sel ? " on" : "") + (k === todayISO ? " today" : "") + (st ? " s-" + st : "") + '" role="tab" aria-selected="' + (k === sel) + '" data-act="sel" data-date="' + k + '" data-day="' + def.id + '" aria-label="' + DOWN[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] + ", " + esc(def.title) + (st === "w" ? ", workout done" : st === "r" ? ", rest day" : "") + '">' +
        '<span class="dw">' + def.short + '</span><span class="dn">' + d.getDate() + '</span><span class="dt">' + (st === "w" ? I.check : st === "r" || def.rest ? "–" : "") + "</span></button>";
    }
    $("#days").innerHTML = html;
    $("#todayBtn").hidden = sel === todayISO;
    syncHeader();
  }

  var RING = [[48, "var(--warm)"], [37, "var(--accent)"], [26, "var(--cool)"]];
  function ringsSVG(rest) {
    var s = '<svg class="rings" viewBox="0 0 112 112" role="img" aria-label="Today\'s progress rings">';
    RING.forEach(function (r, i) {
      if (rest && i < 2) return;
      var c = (2 * Math.PI * r[0]).toFixed(2);
      s += '<circle class="rg-t" cx="56" cy="56" r="' + r[0] + '" stroke="' + r[1] + '"/><circle class="rg-p" id="rg' + i + '" cx="56" cy="56" r="' + r[0] + '" stroke="' + r[1] + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" transform="rotate(-90 56 56)"/>';
    });
    return s + "</svg>";
  }
  function setRing(i, p) {
    var e = $("#rg" + i); if (!e) return;
    var c = 2 * Math.PI * RING[i][0];
    e.style.strokeDashoffset = (c * (1 - Math.max(0, Math.min(1, p)))).toFixed(2);
  }

  function renderHero() {
    var d = dayOf(sel), dt = parseISO(sel), ex = exList(d), sets = ex.reduce(function (a, e) { return a + setsOf(e); }, 0);
    var isToday = sel === todayISO, future = sel > todayISO, nx = d.rest ? iso(addDays(dt, 1)) : "", nd = d.rest ? dayOf(nx) : d, first = exList(nd)[0], ses = first.ses;
    $("#hero").innerHTML =
      '<div class="hero-text">' +
      '<p class="eyebrow">' + DOWN[dt.getDay()] + " · " + MONTHS[dt.getMonth()].slice(0, 3) + " " + dt.getDate() + (isToday ? ' <span class="badge">Today</span>' : future ? ' <span class="badge soft">Upcoming</span>' : "") + "</p>" +
      '<h1 class="' + (d.word.length > 13 ? "long" : "") + '"><span class="grad">' + esc(d.word) + ".</span></h1>" +
      '<p class="lead">' + esc(d.muscles) + "</p>" +
      (d.rest ? '<p class="meta"><span>' + (PLAN.run ? "No running" : "No lifting") + '</span><span>10 min of easy stretching</span></p><div class="cta"><a class="btn primary" href="#cooldown" data-scroll="cooldown">Start stretching</a></div>'
        : '<p class="meta"><span>' + (ses ? esc(ses.dose) : ex.length + " exercises" + (PLAN.run ? "" : "</span><span>" + sets + " sets")) + "</span><span>≈ " + estMin(ex) + " min</span>" + (PLAN.run ? "<span>" + weekText(sel) + "</span>" : "") + "</p>" +
          '<div class="cta"><a class="btn primary" href="#warmup" data-scroll="warmup">Start workout</a>' +
          '<button class="btn ghost" id="restBtn" data-act="rest"' + (future ? " disabled" : "") + "></button></div>") +
      '<p class="status" id="status" aria-live="polite"></p></div>' +
      '<div class="hero-card"><a class="hero-demo" href="#ex-' + first.id + '" ' + (d.rest ? 'data-act="sel" data-date="' + nx + '"' : 'data-scroll="ex-' + first.id + '"') + ' style="--ar:' + (first.ph !== 0 ? first.ar : 1.6) + '" aria-label="' + (d.rest ? "Tomorrow: " + esc(nd.title) : "Up first: " + esc(first.n)) + '">' + playerHTML(first, false) + host3d(first, true) +
      '<span class="hd-cap"><small>' + (d.rest ? "Next · " + esc(nd.name) : "Up first") + "</small><b>" + esc(d.rest ? nd.title : first.n) + "</b><em>" + (first.ses ? esc(first.ses.dose) : d.rest ? esc(first.n) : "Tempo " + first.t.join("-")) + "</em></span></a>" +
      '<div class="hero-prog"><div class="rings-wrap">' + ringsSVG(d.rest) + '<div class="rings-c"><b id="ringPct">0%</b></div></div>' +
      '<ul class="legend">' + (d.rest ? "" : '<li><i style="background:var(--warm)"></i><span>Warm-up</span><b id="lgW"></b></li><li><i style="background:var(--accent)"></i><span>' + (ses ? "Workout" : "Sets") + '</span><b id="lgS"></b></li>') + '<li><i style="background:var(--cool)"></i><span>' + (d.rest ? "Stretches" : "Cool-down") + '</span><b id="lgC"></b></li></ul></div></div>';
  }

  function refreshAll() {
    if (!inPlan) return;
    var p = progress(sel), l = S.log[sel] || {}, st = l.s || "", future = sel > todayISO, rest = dayOf(sel).rest, ses = !rest && exList(dayOf(sel))[0].ses;
    setRing(0, p.wD / p.wT); setRing(1, p.sT ? p.sD / p.sT : 0); setRing(2, p.cT ? p.cD / p.cT : 0);
    var tot = rest ? (p.cT ? p.cD / p.cT : 0) : (p.wD / p.wT + (p.sT ? p.sD / p.sT : 0) + (p.cT ? p.cD / p.cT : 0)) / 3;
    var t;
    if ((t = $("#ringPct"))) t.textContent = Math.round(tot * 100) + "%";
    if ((t = $("#lgW"))) t.textContent = p.wD + "/" + p.wT;
    if ((t = $("#lgS"))) t.textContent = p.sD + "/" + p.sT;
    if ((t = $("#lgC"))) t.textContent = p.cD + "/" + p.cT;
    var rb = $("#restBtn"); if (rb) rb.textContent = st === "r" ? "Undo rest day" : "Mark rest day";
    var stEl = $("#status");
    if (stEl) {
      stEl.className = "status" + (st ? " on s-" + st : "");
      stEl.innerHTML = st === "w" ? I.check + " Workout complete" : st === "r" ? "Rest day logged. Your streak stays alive." : rest ? "A planned rest day. Your streak stays alive." : future ? "Preview only for now. You can mark it done on the day." : "";
    }
    /* section-local counters */
    if ((t = $("#warmCount"))) t.textContent = p.wD + " of " + p.wT + " done";
    if ((t = $("#coolCount"))) t.textContent = p.cD + " of " + p.cT + " done";
    if ((t = $("#setCount"))) t.textContent = p.sD + " of " + p.sT + (ses ? " done" : " sets");
    var fin = $("#finishBtn");
    if (fin) {
      fin.textContent = st === "w" ? "Workout complete · Undo" : "Finish workout";
      fin.classList.toggle("done", st === "w"); fin.disabled = future;
      var fp = $("#finishP"); if (fp) fp.textContent = future ? "Available on the day." : st === "w" ? "Nice work. Streak updated." : p.sD + " of " + p.sT + (ses ? " ticked off" : " sets logged") + ". Tap when you’re done. A shorter session still counts.";
    }
    /* auto habits */
    var h = (dayLog(sel, false) || {}).h || {}, auto = { warm: p.wD === p.wT, sets: p.sT > 0 && p.sD === p.sT, cool: p.cT > 0 && p.cD === p.cT, stretch: p.cT > 0 && p.cD === p.cT };
    var ch = false;
    Object.keys(auto).forEach(function (id) { if (auto[id] && h[id] === undefined && !future) { dayLog(sel, true).h[id] = 1; ch = true; } });
    if (ch) { touch(sel); renderHabits(); }
    renderNav();
  }

  /* ───────────── streak section ───────────── */
  function renderStreak() {
    var st = streaks(), ws = weekStart(parseISO(sel));
    var wk = "";
    for (var i = 0; i < 7; i++) {
      var d = addDays(ws, i), k = iso(d), s = shown(k);
      wk += '<button class="wd dc ' + (s ? "s-" + s : "") + (k === todayISO ? " today" : "") + (k === sel ? " on" : "") + '" data-act="sel" data-date="' + k + '" data-day="' + byDow[d.getDay()].id + '" aria-label="' + DOWN[d.getDay()] + " " + d.getDate() + '"><span>' + DOWN[d.getDay()].charAt(0) + "</span><i>" + (s === "w" ? I.check : s === "r" ? "–" : d.getDate()) + "</i></button>";
    }
    var cm = calMonth || (calMonth = new Date(parseISO(sel).getFullYear(), parseISO(sel).getMonth(), 1));
    var first = (cm.getDay() + 6) % 7, dim = new Date(cm.getFullYear(), cm.getMonth() + 1, 0).getDate(), cells = "";
    for (var b = 0; b < first; b++) cells += "<span></span>";
    for (var n = 1; n <= dim; n++) {
      var dd = new Date(cm.getFullYear(), cm.getMonth(), n), kk = iso(dd), ss = shown(kk);
      cells += '<button class="cd dc ' + (ss ? "s-" + ss : "") + (kk === todayISO ? " today" : "") + (kk === sel ? " on" : "") + (kk > todayISO ? " fut" : "") + '" data-act="sel" data-date="' + kk + '" data-day="' + byDow[dd.getDay()].id + '" aria-label="' + DOWN[dd.getDay()] + " " + n + " " + MONTHS[cm.getMonth()] + (ss === "w" ? ", workout done" : ss === "r" ? ", rest day" : "") + '">' + n + "</button>";
    }
    var wc = weekCount(sel), km = PLAN.run && runTotals();
    $("#streak").innerHTML =
      '<div class="bento">' +
      '<article class="tile t-main"><div class="flame' + (st.cur ? " lit" : "") + '">' + I.flame + "</div>" +
      '<p class="big" id="bigStreak">' + st.cur + '</p><p class="cap">day streak</p>' +
      '<div class="wk">' + wk + "</div>" +
      '<p class="rule">' + (byDow[0].rest ? "Log each workout. Sunday counts as a rest day by itself, and one more rest day a week keeps your streak alive." : "Log a workout each day. Up to two rest days a week keep your streak alive.") + '</p></article>' +
      '<article class="tile t-cal"><div class="cal-h"><button class="ic" data-act="month" data-d="-1" aria-label="Previous month">' + I.left + "</button><h3>" + MONTHS[cm.getMonth()] + " " + cm.getFullYear() + '</h3><button class="ic" data-act="month" data-d="1" aria-label="Next month">' + I.right + "</button></div>" +
      '<div class="cal-w"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div class="cal-g">' + cells + "</div></article>" +
      '<article class="tile t-stat"><p class="k">' + (km ? "Longest run" : "Longest streak") + '</p><p class="v">' + (km ? km.top + "<small>km" : st.best + "<small>days") + '</small></p></article>' +
      '<article class="tile t-stat"><p class="k">' + (km ? "Total distance" : "Workouts logged") + '</p><p class="v">' + (km ? km.all + "<small>km" : st.total + "<small>total") + "</small></p></article>" +
      '<article class="tile t-stat"><p class="k">This week</p><p class="v">' + wc + '<small>/ 6 workouts</small></p></article></div>';
    renderNav();
  }

  /* ───────────── warm-up ───────────── */
  function figCard(m, key, flip) {
    return '<div class="mv-fig" data-pose="' + m.id + '"' + (flip ? ' data-flip="1"' : "") + ' data-label="' + esc(m.n) + '"></div>';
  }
  function renderWarm() {
    var d = dayOf(sel), l = S.log[sel] || {}, w = l.w || {}, html = "";
    PLAN.warm.forEach(function (b) {
      html += '<section class="blk"><header class="blk-h"><h3>' + esc(b.title) + (b.id === d.prio ? '<span class="prio">Prioritise today</span>' : "") + "</h3><p>" + esc(b.sub) + '</p><span class="blk-t">' + esc(b.time) + "</span></header><div class=\"mvs\">";
      b.moves.forEach(function (m) {
        var done = !!w[m.id];
        if (m.id === "treadmill") {
          html += '<article class="mv wide' + (done ? " done" : "") + '" data-mv="' + m.id + '"><button class="mv-img" data-act="lightbox" data-src="img/treadmill.jpg" data-alt="Good form for incline treadmill walking" aria-label="Open the incline treadmill form guide"><img src="img/treadmill.jpg" alt="" loading="lazy"><span>Form guide</span></button>' +
            '<div class="mv-b"><h4>' + esc(m.n) + '</h4><p class="mv-d">' + esc(m.d) + '</p><p class="mv-c">' + esc(m.cue) + '</p><p class="mv-c dim">Tap the picture for the full incline-walking form guide.</p></div>' +
            '<button class="tick" data-act="warm" data-id="' + m.id + '" aria-pressed="' + done + '" aria-label="Mark ' + esc(m.n) + ' done">' + I.check + "</button></article>";
        } else {
          html += '<article class="mv' + (done ? " done" : "") + '" data-mv="' + m.id + '">' + figCard(m) +
            '<div class="mv-b"><h4>' + esc(m.n) + '</h4><p class="mv-d">' + esc(m.d) + '</p><p class="mv-c">' + esc(m.cue) + "</p></div>" +
            '<button class="tick" data-act="warm" data-id="' + m.id + '" aria-pressed="' + done + '" aria-label="Mark ' + esc(m.n) + ' done">' + I.check + "</button></article>";
        }
      });
      html += "</div></section>";
    });
    $("#warmBody").innerHTML = html;
  }

  /* ───────────── workout ───────────── */
  function lvlHTML(e) {
    var tag = PLAN.run ? "div" : "button";      // in the running plan the level is about the runs, so the cards only show it
    return '<div class="lvl" role="group" aria-label="Training level">' + e.lv.map(function (n, i) {
      return "<" + tag + ' class="lv' + (i === S.level ? " on" : "") + (PLAN.run ? '"' + (i === S.level ? ' aria-current="true"' : "") : '" data-act="level" data-i="' + i + '" aria-pressed="' + (i === S.level) + '"') + "><small>" + G.LEVELS[i] + "</small><b>" + n[0] + " × " + esc(n[1]) + (e.timed ? " s" : "") + "</b><span>" + esc(fmtW(n[2], e.each)) + "</span>" + (e.per ? "<span>per " + e.per + "</span>" : "") + "</" + tag + ">";
    }).join("") + "</div>";
  }
  function logHTML(e) {
    var l = S.log[sel] || {}, lx = (l.x && l.x[e.id]) || {}, rows = lx.s || [], n = setsOf(e), kg = e.lv[S.level][2], reps = e.lv[S.level][1];
    var wph = /^\+?\d/.test(kg) ? kg.replace(/^\+/, "") : "—", html = "";
    for (var i = 0; i < n; i++) {
      var r = rows[i] || ["", "", 0];
      html += '<div class="lr' + (r[2] ? " done" : "") + '" data-i="' + i + '"><span class="lr-n">' + (i + 1) + "</span>" +
        '<label><input id="w-' + e.id + '-' + i + '" inputmode="decimal" autocomplete="off" maxlength="8" placeholder="' + esc(wph) + '" value="' + esc(r[0]) + '" data-f="0" aria-label="Weight in kg, set ' + (i + 1) + '"><small>kg</small></label>' +
        '<label><input id="r-' + e.id + '-' + i + '" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="' + esc(reps) + '" value="' + esc(r[1]) + '" data-f="1" aria-label="' + (e.timed ? "Seconds" : "Reps") + ", set " + (i + 1) + '"><small>' + (e.timed ? "sec" : "reps") + "</small></label>" +
        '<button class="tick" data-act="set" data-i="' + i + '" aria-pressed="' + !!r[2] + '" aria-label="Mark set ' + (i + 1) + ' done">' + I.check + "</button></div>";
    }
    var rpe = '<option value="">–</option>'; for (var q = 1; q <= 10; q++) rpe += '<option value="' + q + '"' + (String(lx.rpe) === String(q) ? " selected" : "") + ">" + q + "</option>";
    return '<div class="log"><div class="log-h"><h5>Log your sets</h5><span>Rest ' + esc(e.rl || e.r + " s") + ' between sets' + (e.per ? " · reps per " + e.per : "") + '</span></div><p class="log-swap" hidden></p><div class="log-rows">' + html + "</div>" +
      '<div class="log-f"><label class="rpe">RPE<select id="rpe-' + e.id + '" data-f="rpe" aria-label="Rate of perceived exertion">' + rpe + '</select></label><input class="note-in" id="note-' + e.id + '" data-f="note" maxlength="160" placeholder="Notes for next time" value="' + esc(lx.note || "") + '" aria-label="Notes"></div></div>';
  }
  function tlHTML(t, w) {
    var h0 = 0.5, a = t[0], b = t[1], c = t[2]; w = w || ["Move", "Hold", "Return"];
    return '<div class="tl" aria-hidden="true"><div class="tl-bar"><i class="p" style="flex:' + h0 + '"></i><i class="m" style="flex:' + a + '"><em>' + w[0] + " " + a + ' s</em></i><i class="h" style="flex:' + b + '"><em>' + w[1] + " " + b + ' s</em></i><i class="m" style="flex:' + c + '"><em>' + w[2] + " " + c + ' s</em></i><b class="ph"></b></div></div>';
  }
  function playerHTML(e, lazy) {
    var photo = e.ph !== 0, img = "img/" + e.img;
    return '<div class="media" data-t="[' + e.t.join(",") + ']"' + (photo ? "" : ' data-fig="' + e.fig + '"') + '><div class="player' + (photo ? "" : " diagram") + '">' +
      (photo ? '<img class="p-s" src="' + img + '-s.jpg" alt="' + esc(e.n) + ' – start position"' + (lazy ? ' loading="lazy"' : "") + '><img class="p-e" src="' + img + '-e.jpg" alt="' + esc(e.n) + ' – end position"' + (lazy ? ' loading="lazy"' : "") + ">" : '<div class="p-fig"></div>') +
      '<div class="p-chip" aria-hidden="true"><span class="cs">' + (e.ends ? e.ends[0].toUpperCase() : "START") + '</span><span class="ce">' + (e.ends ? e.ends[1].toUpperCase() : "END") + '</span></div><div class="p-live" aria-hidden="true"><i></i>Auto-playing</div></div>' + tlHTML(e.t, e.w) + "</div>";
  }
  function altHTML(e) {
    if (!e.alt || !e.alt.length) return "";
    return '<section class="alts" aria-label="Alternatives to ' + esc(e.n) + '"><div class="alts-h"><h4>Alternatives</h4>' +
      "<p>" + (e.ses ? esc(PLAN.swap) : "Station taken, or the movement doesn’t feel right? Swap in one of these and keep the same sets and reps. Each 3D view shows the speed to move at. Start light and leave 1–2 reps in reserve.") + '</p></div><div class="alt-g">' +
      e.alt.map(function (a, i) {
        return '<article class="alt"><div class="alt-top"><span class="alt-ic">' + (KIND[a[0]] || I.dumbbell) + '</span><div><h5>' + esc(a[1]) + "</h5><small>" + esc(a[2]) + "</small></div></div><p>" + esc(a[3]) + "</p>" +
          '<div class="alt-m" hidden></div><div class="alt-a">' + (G3 && G3.has(altMove(e, i)) ? '<button class="alt-3d" data-act="alt3d" data-i="' + i + '" aria-expanded="false">3D view</button>' : "") + '<button class="alt-use" data-act="alt" data-i="' + i + '" aria-pressed="false">Swap in</button>' +
          '<button class="alt-yt" data-act="reel" data-i="' + i + '" aria-label="Watch ' + esc(a[1]) + ' form videos">Watch form ' + I.play + "</button></div></article>";
      }).join("") + "</div></section>";
  }
  /* reflect the chosen swap (saved per day as x[id].a = 1…3, 0 = the planned exercise) */
  function syncAlt(exEl) {
    var id = exEl.getAttribute("data-ex"), l = S.log[sel] || {}, cur = ((l.x && l.x[id]) || {}).a | 0;
    var e = exList(dayOf(sel)).filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    if (!e.alt || !e.alt[cur - 1]) cur = 0;
    $$(".alt", exEl).forEach(function (c, i) {
      var on = cur === i + 1, b = $(".alt-use", c);
      c.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Swapped in" : "Swap in";
    });
    var note = $(".log-swap", exEl);
    if (note) { note.hidden = !cur; note.innerHTML = cur ? "Logging <b>" + esc(e.alt[cur - 1][1]) + "</b> in place of " + esc(e.n) + "." : ""; }
    if (e.ses) return;      // a run has no weights
    var kg = e.lv[S.level][2], wph = !cur && /^\+?\d/.test(kg) ? kg.replace(/^\+/, "") : "—";
    $$('.lr input[data-f="0"]', exEl).forEach(function (inp) { inp.placeholder = wph; });
  }
  /* real-time 3D demo (when one exists for the exercise): mounted later, photos stay as the fallback and as a tab */
  function host3d(e, mini) {
    if (!G3 || !G3.has(e.mv)) return "";
    return (mini ? "" : '<div class="seg vt" role="group" aria-label="Demo type"><button type="button" data-act="view" data-v="3d" aria-pressed="false">3D</button><button type="button" data-act="view" data-v="photo" aria-pressed="true">' + (e.ends ? e.ends.join(" / ") : e.still ? "Start / End" : "Photos") + '</button></div>') +
      '<div class="g3-host" data-move="' + e.mv + '" data-t="[' + e.t.join(",") + ']" data-label="' + esc(e.n) + ' in 3D"' + (mini ? ' data-mini="1"' : "") + "></div>";
  }
  var view3d = "3d";
  try { if (localStorage.getItem("gym7.view") === "photo") view3d = "photo"; } catch (e) { /* default */ }
  function setView(box, v) {
    box.setAttribute("data-view", v);
    $$(".vt button", box).forEach(function (b) { var on = b.getAttribute("data-v") === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  }
  /* one short note per visit on whether the 3D view runs on this device and how fast, kept in the reader's own private data */
  var diagDone = false, diagTries = 0;
  function diag3d(extra) {
    if (diagDone) return;
    if (!R.db || !R.uid || R.off) { if (++diagTries < 8) setTimeout(function () { diag3d(extra); }, 4000); return; }
    diagDone = true;
    var d = extra || (G3 && G3.stats ? G3.stats() : { ok: 0 });
    d.v = 1; d.u = Date.now(); d.w = window.innerWidth; d.h = window.innerHeight; d.dpr = window.devicePixelRatio || 1;
    try { d.touch = window.matchMedia("(pointer: coarse)").matches ? 1 : 0; } catch (e) { d.touch = -1; }
    try { R.db.doc("data/users/" + R.uid + "/diag3d").set(d).then(null, function () { /* optional */ }); } catch (e) { /* optional */ }
  }
  function mount3d(root) {
    if (!G3) return;
    G3.prune();
    $$(".g3-host:not([data-m])", root).forEach(function (h) {
      h.setAttribute("data-m", "1");
      var box = h.closest(".ex-m") || h.closest(".hero-demo"), cs = getComputedStyle(h), bg = (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [255, 255, 255]).map(Number);
      G3.mount(h, h.getAttribute("data-move"), { tempo: JSON.parse(h.getAttribute("data-t")), label: h.getAttribute("data-label"), mini: h.hasAttribute("data-mini"), motion: !h.hasAttribute("data-cam"),
        accent: (cs.getPropertyValue("--accent") || "#0071e3").trim(), dark: bg[0] + bg[1] + bg[2] < 200 }).then(function (st) {
        h.__st = st;      // a timer on the page can lead the figure
        if (!box) return;
        if (h.hasAttribute("data-cam")) { st.def.cues.forEach(function (c) { c.pins = []; }); st.views.tq = JSON.parse(h.getAttribute("data-cam")); st.setView("tq", true); }      // home cards: one fixed camera, no markers
        setTimeout(function () { diag3d(null); }, 9000);
        box.setAttribute("data-3d", "1");
        if (box.classList.contains("ex-m")) setView(box, view3d);
      }, function (err) { diag3d({ ok: 0, err: String(err && err.message || err).slice(0, 120) }); h.remove(); if (box) { var t = $(".vt", box); if (t) t.remove(); } });
    });
  }
  function videosHTML(e, poster) {
    return '<button class="yt" data-act="reel" aria-label="Watch ' + esc(e.n) + ' form videos"><span class="yt-poster" style="background-image:url(\'' + poster + '\')"></span><span class="yt-play">' + I.play + '</span><span class="yt-t"><b>Watch form videos</b><small>' + G.clipsFor(e.id).length + ' videos · play right here</small></span><span class="yt-x">' + I.right + "</span></button>";
  }
  function stepsHTML(e) { return '<ol class="steps">' + e.st.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>"; }
  function formHTML(e) {
    return '<div class="dd"><div class="do"><h5>' + I.check + ' Correct form</h5><ul>' + e.ok.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + '</ul></div><div class="dont"><h5>' + I.x + ' Common mistakes</h5><ul>' + e.no.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul></div></div>";
  }
  function exHTML(e, i) {
    var photo = e.ph !== 0, img = "img/" + e.img, map = "img/" + (e.map || e.img) + "-m.jpg";
    var player = playerHTML(e, i > 0);
    return '<article class="ex" id="ex-' + e.id + '" data-ex="' + e.id + '">' +
      '<header class="ex-h"><span class="ex-n">' + pad(i + 1) + '</span><div class="ex-t"><h3>' + esc(e.n) + '</h3><p>' + esc(e.eq) + '</p></div><div class="ex-c"><span>' + (e.timed ? "Hold <b>" + esc(e.lv[S.level][1]) + " s" : "Tempo <b>" + e.t.join("-")) + '</b></span><span>Rest <b>' + esc(e.rl || e.r + " s") + "</b></span></div></header>" +
      '<div class="ex-g"><div class="ex-m" data-view="photo" style="--ar:' + (photo ? e.ar : 1.6) + '">' + host3d(e, false) + player +
      (e.note ? '<p class="note"><b>Photo note</b> ' + esc(e.note) + "</p>" : "") +
      videosHTML(e, photo ? img + "-s.jpg" : map) + "</div>" +
      '<div class="ex-i">' + lvlHTML(e) +
      '<div class="mus"><img class="mus-img" src="' + map + '" alt="Muscle map for ' + esc(e.n) + '" loading="lazy"><div class="mus-l"><h5>Primary</h5><p class="tags">' + e.p1.map(function (x) { return '<span class="tg p1">' + esc(x) + "</span>"; }).join("") + '</p><h5>Secondary</h5><p class="tags">' + e.p2.map(function (x) { return '<span class="tg p2">' + esc(x) + "</span>"; }).join("") + '</p><h5>Grip &amp; stance</h5><p class="grip">' + esc(e.grip) + "</p></div></div>" +
      stepsHTML(e) + "</div></div>" + formHTML(e) + altHTML(e) + logHTML(e) + "</article>";
  }
  function renderWorkout() {
    var d = dayOf(sel), ex = exList(d);
    ["warmup", "workout"].forEach(function (id) { $("#" + id).hidden = $('.gnav-links [data-scroll="' + id + '"]').hidden = !!d.rest; });
    if (d.rest) { $("#workBody").innerHTML = ""; return; }
    $("#workTitle").textContent = d.title + "."; $("#workSub").textContent = d.work || PLAN.work;
    $("#workEye").textContent = d.name + " · " + (PLAN.run ? weekText(sel) : ex.length + " exercises · " + ex.reduce(function (a, e) { return a + setsOf(e); }, 0) + " sets");
    var seg = PLAN.run ? "" : '<div class="seg" role="group" aria-label="Training level">' + G.LEVELS.map(function (n, i) { return '<button class="' + (i === S.level ? "on" : "") + '" data-act="level" data-i="' + i + '" aria-pressed="' + (i === S.level) + '">' + n + "</button>"; }).join("") + "</div>";
    $("#workBody").innerHTML = '<div class="work-bar">' + seg + '<span class="count" id="setCount"></span></div>' + ex.map(function (e, i) { return e.ses ? runHTML(e, i) : exHTML(e, i); }).join("") +
      '<div class="finish"><div><h3>Done for today?</h3><p id="finishP"></p></div><button class="btn primary" id="finishBtn" data-act="finish"></button></div>';
    $$(".ex", $("#workBody")).forEach(syncAlt);
    soundBtns(); if (RUN) drawRun();
  }

  /* ───────────── cool-down ───────────── */
  function stretchCard(g, m) {
    var key = g + ":" + m.id, l = S.log[sel] || {}, done = !!(l.c && l.c[key]);
    var lab = m.hold ? "Hold " + m.hold + " s" + (m.sides > 1 ? " · each side" : "") : "×" + m.reps + " slow reps";
    return '<article class="mv st' + (done ? " done" : "") + '" data-mv="' + key + '">' + figCard(m, key, m.flip) +
      '<div class="mv-b"><h4>' + esc(m.n) + '</h4><p class="mv-d">' + esc(m.d) + '</p><p class="mv-c">' + esc(m.cue) + "</p>" +
      (m.hold ? '<button class="hold" data-act="hold" data-key="' + key + '" data-sec="' + m.hold + '" data-sides="' + (m.sides || 1) + '" data-idle="' + esc(lab) + '">' + I.timer + "<span>" + esc(lab) + "</span></button>" : '<p class="reps">' + esc(lab) + "</p>") + "</div>" +
      '<button class="tick" data-act="cool" data-key="' + key + '" aria-pressed="' + done + '" aria-label="Mark ' + esc(m.n) + ' done">' + I.check + "</button></article>";
  }
  function renderCool() {
    var d = dayOf(sel), html = "";
    $("#coolEye").textContent = d.rest ? "Rest day · 10 min" : PLAN.after || "After you lift · 5–10 min";
    $("#coolH").textContent = d.rest ? "Stretch." : "Cool-down.";
    $("#coolSub").textContent = (d.rest ? "Easy stretches for your whole body." : PLAN.coolSub || "Stretches matched to the muscles you just trained.") + " Hold each for 30 seconds, breathe slowly, and never bounce.";
    d.stretch.forEach(function (g) {
      html += '<section class="blk"><header class="blk-h"><h3>' + esc(G.STRETCH[g].n) + '</h3><span class="blk-t">Hold 30 s · breathe · never bounce</span></header><div class="mvs">' + G.STRETCH[g].moves.map(function (m) { return stretchCard(g, m); }).join("") + "</div></section>";
    });
    var others = G.STRETCH_ORDER.filter(function (g) { return d.stretch.indexOf(g) < 0; });
    html += '<details class="more"><summary><span>Other muscle groups</span><i>' + I.plus + '</i></summary><div class="more-b">' + others.map(function (g) {
      return '<section class="blk"><header class="blk-h"><h3>' + esc(G.STRETCH[g].n) + '</h3></header><div class="mvs">' + G.STRETCH[g].moves.map(function (m) { return stretchCard(g, m); }).join("") + "</div></section>";
    }).join("") + "</div></details>";
    html += '<section class="routine"><h3>Cool-down routine <small>5–10 min</small></h3><ul>' + G.HANDBOOK.cool.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul></section>";
    $("#coolBody").innerHTML = html;
  }

  /* ───────────── tips & habits ───────────── */
  function renderHabits() {
    var h = (S.log[sel] && S.log[sel].h) || {};
    var el = $("#habits"); if (!el) return;
    el.innerHTML = (PLAN.habits || G.HABITS).filter(function (x) { return !dayOf(sel).rest || !/^(warm|sets|cool)$/.test(x.id); }).map(function (x) {
      return '<button class="hb' + (h[x.id] ? " on" : "") + '" data-act="habit" data-id="' + x.id + '" aria-pressed="' + !!h[x.id] + '"><i>' + I.check + "</i><span><b>" + esc(x.n) + "</b><small>" + esc(x.d) + "</small></span></button>";
    }).join("");
  }
  function renderTips() {
    var d = dayOf(sel);
    $("#tipsEye").textContent = d.name + " coaching";
    $("#tipsBody").innerHTML = '<div class="tips">' + d.tips.map(function (t) { return '<article class="tip"><p class="k">' + esc(t[0]) + "</p><p>" + esc(t[1]) + "</p></article>"; }).join("") + "</div>";
    renderHabits();
  }

  /* ───────────── handbook ───────────── */
  function renderHandbook() {
    var H = G.HANDBOOK, o = H.overload;
    if (PLAN.book) { $("#handBody").innerHTML = '<div class="hb-grid">' + PLAN.book.map(bookHTML).join("") + "</div>"; return; }
    $("#handBody").innerHTML =
      '<div class="hb-grid">' +
      '<details class="hd" open><summary><span>Progressive overload</span><i>' + I.plus + '</i></summary><div class="hd-b"><p class="rule-t">' + esc(o.rule) + '</p><div class="rir">' + o.rir.map(function (r) { return "<div><b>" + r[0] + "</b><span>" + esc(r[1]) + "</span></div>"; }).join("") + '</div><p class="mini">Reps in reserve (RIR). Beginners stay at 2–3; intermediates and advanced lifters go to 0–1 on isolation work and 1–2 on compounds.</p>' +
      '<div class="weeks">' + o.weeks.map(function (w, i) { return '<div class="wk' + i + '"><small>' + w[0] + "</small><b>" + w[1] + "</b></div>"; }).join("") + '</div><p class="mini">Example: ' + esc(o.example) + "</p></div></details>" +
      '<details class="hd"><summary><span>Warm-up sets</span><i>' + I.plus + '</i></summary><div class="hd-b"><div class="rir sets">' + o.warmsets.map(function (r) { return "<div><b>" + r[0] + "</b><span>" + r[1] + "</span></div>"; }).join("") + '</div><p class="mini">Percent of your working weight. Rest 60–90 s between warm-up sets.</p><p class="rule-t">' + esc(o.deload) + "</p></div></details>" +
      '<details class="hd"><summary><span>Good form checklist</span><i>' + I.plus + '</i></summary><div class="hd-b"><ul class="chk">' + H.form.map(function (s) { return "<li>" + I.check + esc(s) + "</li>"; }).join("") + "</ul></div></details>" +
      '<details class="hd"><summary><span>Recovery &amp; nutrition</span><i>' + I.plus + '</i></summary><div class="hd-b"><dl class="rec">' + H.recovery.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl></div></details>" +
      (PLAN.home ? "" : '<details class="hd"><summary><span>Incline treadmill walking</span><i>' + I.plus + '</i></summary><div class="hd-b"><div class="rir tm">' + H.treadmill.settings.map(function (r) { return "<div><b>" + r[1] + "</b><span>" + r[0] + "</span></div>"; }).join("") +
      '</div><div class="two"><div><h5>Do</h5><ul class="chk">' + H.treadmill.cues.map(function (s) { return "<li>" + I.check + esc(s) + "</li>"; }).join("") + '</ul></div><div><h5>Avoid</h5><ul class="chk bad">' + H.treadmill.mistakes.map(function (s) { return "<li>" + I.x + esc(s) + "</li>"; }).join("") + '</ul></div></div><button class="btn ghost" data-act="lightbox" data-src="img/treadmill.jpg" data-alt="Good form for incline treadmill walking">Open the form guide</button></div></details>') + "</div>";
  }

  /* ───────────── media: auto-playing photo loops & animated figures ───────────── */
  var motion = true, covered = false, pio = null, PL = [];      // covered = a form video is playing on top
  function mountMedia(root) {
    P.prune();
    PL = PL.filter(function (pl) { if (pl.el.isConnected) return true; pl.an.forEach(function (x) { x.cancel(); }); return false; });
    if (!pio && "IntersectionObserver" in window) {
      pio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var pl = e.target.__pl; if (!pl) return;
          pl.vis = e.isIntersecting; applyPlay(pl);
        });
      }, { rootMargin: "80px", threshold: 0.12 });
    }
    mount3d(root);
    $$(".mv-fig[data-pose]", root).forEach(function (el) {
      if (el.__pf || el.querySelector("svg")) return;
      P.mount(el, el.getAttribute("data-pose"), { flip: el.getAttribute("data-flip") === "1", label: el.getAttribute("data-label") || "" });
    });
    $$(".media", root).forEach(function (m) {
      if (m.__pl) return;
      var t = JSON.parse(m.getAttribute("data-t")), h0 = 0.5, a = t[0], b = t[1], c = t[2], T = h0 + a + b + c, ms = T * 1000, an = [];
      var ph = $(".ph", m), pe = $(".p-e", m), cs = $(".cs", m), ce = $(".ce", m);
      var opt = { duration: ms, iterations: Infinity };
      var x1 = (h0 + a * 0.5) / T, x2 = (h0 + a + b + c * 0.5) / T, ee = "ease-in-out";
      an.push(ph.animate([{ left: "0%", offset: 0 }, { left: "100%", offset: 1 }], opt));
      if (pe) an.push(pe.animate([{ opacity: 0, offset: 0, easing: ee }, { opacity: 0, offset: h0 / T, easing: ee }, { opacity: 1, offset: (h0 + a) / T, easing: ee }, { opacity: 1, offset: (h0 + a + b) / T, easing: ee }, { opacity: 0, offset: 1 }], opt));
      an.push(cs.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: x1 }, { opacity: 0, offset: x1 + 1e-4 }, { opacity: 0, offset: x2 }, { opacity: 1, offset: x2 + 1e-4 }, { opacity: 1, offset: 1 }], opt));
      an.push(ce.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: x1 }, { opacity: 1, offset: x1 + 1e-4 }, { opacity: 1, offset: x2 }, { opacity: 0, offset: x2 + 1e-4 }, { opacity: 0, offset: 1 }], opt));
      var pl = { el: m, an: an, vis: false, rest: (h0 + a + b / 2) * 1000 };
      m.__pl = pl;
      var fig = m.getAttribute("data-fig");
      if (fig) {
        var fh = P.mount($(".p-fig", m), fig, { tempo: t, label: "Animated diagram" });
        if (fh) fh.clock = function () { return (an[0].currentTime || 0) / 1000; };
      }
      an.forEach(function (x) { x.pause(); });
      applyPlay(pl);
      PL.push(pl);
      if (pio) pio.observe(m); else { pl.vis = true; applyPlay(pl); }
    });
  }
  function applyPlay(pl) {
    var run = motion && !covered && pl.vis;
    pl.an.forEach(function (x) {
      if (run) { if (x.playState !== "running") x.play(); }
      else { if (x.playState === "running") x.pause(); if (!motion) x.currentTime = pl.rest; }
    });
  }
  function cover(on) { covered = on; P.setPaused(on || !motion); if (G3) G3.setPaused(on || !motion); PL.forEach(applyPlay); }
  function setMotion(on) {
    motion = on; P.setPaused(!on); if (G3) G3.setPaused(!on); document.documentElement.classList.toggle("paused", !on);
    PL.forEach(applyPlay);
    var b = $("#motionBtn");
    if (b) { b.setAttribute("aria-pressed", String(!on)); b.innerHTML = on ? I.pause : I.play; b.setAttribute("aria-label", on ? "Pause all motion" : "Play all motion"); b.title = on ? "Pause all motion" : "Play all motion"; }
  }

  /* ───────────── timers: rest pill, stretch holds ───────────── */
  var REST = { t: null, left: 0, total: 0 };
  function fmt(s) { return Math.floor(s / 60) + ":" + pad(s % 60); }
  function startRest(sec) {
    clearInterval(REST.t); REST.left = REST.total = sec;
    var el = $("#rest"); el.hidden = false; el.classList.add("show"); drawRest();
    REST.t = setInterval(function () { REST.left--; if (REST.left <= 0) { stopRest(true); } else drawRest(); }, 1000);
  }
  function drawRest() {
    $("#restT").textContent = fmt(Math.max(0, REST.left));
    $("#restBar").style.transform = "scaleX(" + (REST.left / REST.total).toFixed(3) + ")";
  }
  function stopRest(done) {
    clearInterval(REST.t); REST.t = null;
    var el = $("#rest");
    if (done) { $("#restT").textContent = "Go!"; el.classList.add("go"); setTimeout(function () { el.classList.remove("show", "go"); setTimeout(function () { el.hidden = true; }, 260); }, 1400); }
    else { el.classList.remove("show", "go"); setTimeout(function () { if (!REST.t) el.hidden = true; }, 260); }
  }
  var HOLD = null;
  function holdLabel(btn, txt, p) { $("span", btn).textContent = txt; btn.style.setProperty("--p", p || 0); }
  function stopHold(reset) {
    if (!HOLD) return;
    clearInterval(HOLD.t); var b = HOLD.btn; b.classList.remove("run");
    if (reset !== false) holdLabel(b, b.getAttribute("data-idle"), 0);
    HOLD = null;
  }
  function startHold(btn) {
    if (HOLD && HOLD.btn === btn) { stopHold(); return; }
    stopHold();
    var sec = +btn.getAttribute("data-sec"), sides = +btn.getAttribute("data-sides") || 1, side = 1, left = sec;
    HOLD = { btn: btn, t: null };
    btn.classList.add("run");
    function draw() { holdLabel(btn, (sides > 1 ? "Side " + side + " · " : "") + left + " s", 1 - left / sec); }
    draw();
    HOLD.t = setInterval(function () {
      left--;
      if (left <= 0) {
        if (side < sides) { side++; left = sec; draw(); toast("Switch sides"); }
        else { stopHold(); setCool(btn.getAttribute("data-key"), true); }
      } else draw();
    }, 1000);
  }

  /* ───────────── interactions ───────────── */
  function setCool(key, on) {
    var l = dayLog(sel, true); if (on) l.c[key] = 1; else delete l.c[key];
    touch(sel);
    var card = $('.mv[data-mv="' + key + '"]'); if (card) { card.classList.toggle("done", on); var t = $(".tick", card); if (t) t.setAttribute("aria-pressed", String(on)); }
    refreshAll();
  }
  function toast(msg, sub) {
    var t = $("#toast"); t.innerHTML = "<b>" + esc(msg) + "</b>" + (sub ? "<span>" + esc(sub) + "</span>" : ""); t.hidden = false;
    requestAnimationFrame(function () { t.classList.add("show"); });
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.hidden = true; }, 300); }, 2800);
  }
  function setStatus(k, s) {
    if (k > todayISO) return;
    var l = dayLog(k, true); l.s = s; if (PLAN.run && s === "w") l.lv = S.level; touch(k);      // the weeks of the running plan count per level
    refreshAll(); renderStreak(); renderSelector(); renderRoad();
  }
  function cheer() {
    var st = streaks(); toast("Workout complete", st.cur > 1 ? st.cur + "-day streak. Keep it going." : "Streak started");
    document.body.classList.add("pop"); setTimeout(function () { document.body.classList.remove("pop"); }, 1200);
  }
  function select(k, keepMonth) {
    if (!validISO(k)) return;
    commitInput();
    var before = dayOf(sel).id;
    sel = k;
    if (!keepMonth) calMonth = new Date(parseISO(k).getFullYear(), parseISO(k).getMonth(), 1);
    stopHold(); setAccent();
    renderAll(true);
    if (before !== dayOf(sel).id) { var h = $("#hero"); h.classList.remove("swap"); void h.offsetWidth; h.classList.add("swap"); }
  }
  /* the sticky header grows when the Today button shows, so measure it */
  function headerH() { var a = $(".gnav"), b = $(".dsel"); return (a ? a.offsetHeight : 48) + (b ? b.offsetHeight : 86); }
  function syncHeader() { document.documentElement.style.setProperty("--hdr", headerH() + "px"); }
  function scrollToId(id) {
    var el = document.getElementById(id); if (!el) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset - headerH() - 10;
    window.scrollTo({ top: y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  /* the form videos of an exercise, or of alternative i */
  function openReel(btn) {
    var id = btn.closest(".ex").getAttribute("data-ex"), i = btn.getAttribute("data-i"), e = (CALM ? CALM.ex : exList(dayOf(sel))).filter(function (x) { return x.id === id; })[0];
    if (!e || !REEL) return;
    stopDial();
    var name = i === null ? e.n : e.alt[+i][1];
    REEL.open({ title: name, clips: G.clipsFor(i === null ? e.id : altId(e, +i)), query: name + " proper form", onopen: function () { cover(true); }, onclose: function () { cover(false); } });
  }
  function openLightbox(src, alt) {
    var lb = $("#lightbox"); $("img", lb).src = src; $("img", lb).alt = alt || ""; lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add("show"); $("button", lb).focus(); });
  }
  function closeLightbox() {
    var lb = $("#lightbox"); lb.classList.remove("show"); setTimeout(function () { lb.hidden = true; }, 220);
  }

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest("[data-act],[data-scroll]"); if (!a) return;
    if (a.hasAttribute("data-scroll")) {
      ev.preventDefault(); if (a.classList.contains("skip")) focusPage();
      if (!inPlan && (!CALM || a.getAttribute("data-scroll") === "top")) window.scrollTo(0, 0); else scrollToId(a.getAttribute("data-scroll") === "top" ? "hero" : a.getAttribute("data-scroll"));
      return;
    }
    var act = a.getAttribute("data-act");
    if (act === "sel") { ev.preventDefault(); select(a.getAttribute("data-date"), true); return; }
    if (act === "week") { select(iso(addDays(parseISO(sel), 7 * +a.getAttribute("data-d")))); return; }
    if (act === "today") { refreshToday(false); select(todayISO); return; }
    if (act === "month") { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +a.getAttribute("data-d"), 1); renderStreak(); return; }
    if (act === "level" && PLAN.run) { S.level = +a.getAttribute("data-i"); touchPrefs(); saveLocal(); inPlace(renderAll); return; }
    if (act === "level") { S.level = +a.getAttribute("data-i"); touchPrefs(); saveLocal(); renderHero(); renderWorkout(); mountMedia(document); refreshAll(); return; }
    if (act === "warm") {
      var id = a.getAttribute("data-id"), l = dayLog(sel, true), on = !l.w[id];
      if (on) l.w[id] = 1; else delete l.w[id];
      touch(sel); a.setAttribute("aria-pressed", String(on)); a.closest(".mv").classList.toggle("done", on); refreshAll(); return;
    }
    if (act === "cool") { var key = a.getAttribute("data-key"), cur = !!((S.log[sel] || {}).c || {})[key]; if (HOLD && HOLD.btn.getAttribute("data-key") === key) stopHold(); setCool(key, !cur); return; }
    if (act === "hold") { startHold(a); return; }
    if (act === "set") {
      var ex = a.closest(".ex").getAttribute("data-ex"), i = +a.getAttribute("data-i"), lg = dayLog(sel, true);
      var rec = lg.x[ex] || (lg.x[ex] = { s: [], rpe: "", note: "" });
      while (rec.s.length <= i) rec.s.push(["", "", 0]);
      rec.s[i][2] = rec.s[i][2] ? 0 : 1;
      var row = a.closest(".lr"), inp = $$("input", row); if (inp[0]) { rec.s[i][0] = inp[0].value; rec.s[i][1] = inp[1].value; }
      row.classList.toggle("done", !!rec.s[i][2]); a.setAttribute("aria-pressed", String(!!rec.s[i][2]));
      touch(sel); refreshAll(); if (PLAN.run) { if (rec.s[i][2] && runDone(sel)) cheer(); logged(ex); }
      if (rec.s[i][2] && sel === todayISO) { var e0 = exList(dayOf(sel)).filter(function (x) { return x.id === ex; })[0]; if (e0 && i < setsOf(e0) - 1) startRest(e0.r); }
      return;
    }
    if (act === "rest") { setStatus(sel, statusOf(sel) === "r" ? "" : "r"); return; }
    if (act === "finish") {
      if (statusOf(sel) === "w") { setStatus(sel, ""); return; }
      setStatus(sel, "w"); cheer(); return;
    }
    if (act === "habit") { var h = dayLog(sel, true).h, hid = a.getAttribute("data-id"); h[hid] = h[hid] ? 0 : 1; touch(sel); a.classList.toggle("on", !!h[hid]); a.setAttribute("aria-pressed", String(!!h[hid])); return; }
    if (act === "view") {
      view3d = a.getAttribute("data-v"); try { localStorage.setItem("gym7.view", view3d); } catch (e) { /* not kept */ }
      $$(".ex-m[data-3d]").forEach(function (b) { setView(b, view3d); });
      return;
    }
    if (act === "alt3d") {
      var ae = a.closest(".ex"), ai3 = a.getAttribute("data-i"), card = a.closest(".alt"), box = $(".alt-m", card), open = box.hidden;
      var ex3 = exList(dayOf(sel)).filter(function (x) { return x.id === ae.getAttribute("data-ex"); })[0];
      box.hidden = !open; a.setAttribute("aria-expanded", String(open)); a.textContent = open ? "Hide 3D" : "3D view";
      if (open && ex3 && !box.firstChild) {
        box.innerHTML = '<div class="g3-host" data-move="' + altMove(ex3, +ai3) + '" data-label="' + esc(ex3.alt[+ai3][1]) + ' in 3D"></div>';
        mount3d(card);
      }
      return;
    }
    if (act === "alt") {
      var axEl = a.closest(".ex"), axId = axEl.getAttribute("data-ex"), ai = +a.getAttribute("data-i") + 1, alg = dayLog(sel, true);
      var arec = alg.x[axId] || (alg.x[axId] = { s: [], rpe: "", note: "" });
      arec.a = (arec.a | 0) === ai ? 0 : ai;
      touch(sel); syncAlt(axEl); return;
    }
    if (act === "wk") { setWeek(+a.getAttribute("data-w")); return; }
    if (act === "bestkm") { bestKm = +a.getAttribute("data-x"); $$("button", a.parentNode).forEach(function (b) { b.classList.toggle("on", b === a); b.setAttribute("aria-pressed", String(b === a)); }); readBest(); return; }
    if (act === "run") { if (RUN && RUN.k === sel && RUN.id === a.closest(".ex").getAttribute("data-ex")) { if (RUN.on) holdRun(); else goRun(); } else startRun(a.closest(".ex").getAttribute("data-ex")); return; }
    if (act === "runskip") { skipRun(); return; }
    if (act === "runend") {      // asks once more, because a pocket can tap too
      if (a.classList.contains("sure")) { endRun(); return; }
      a.classList.add("sure"); a.textContent = "Sure?"; setTimeout(function () { a.classList.remove("sure"); a.textContent = "End"; }, 4000); return;
    }
    if (act === "runsound") { SOUND = !SOUND; try { localStorage.setItem("gymrun.sound", SOUND ? "on" : "off"); } catch (e) { /* not kept */ } soundBtns(); if (SOUND) beep([[0, 880, 0.15]]); return; }
    if (act === "reel") { openReel(a); return; }
    if (act === "dial") { toggleDial(a.closest(".dial")); return; }
    if (act === "mins") { stopDial(); a.closest(".dial").setAttribute("data-x", a.getAttribute("data-x")); idleDial(a.closest(".dial")); return; }
    if (act === "did") { var did = a.closest(".ex").getAttribute("data-ex"); setDid(did, !didOn(did)); return; }
    if (act === "lightbox") { openLightbox(a.getAttribute("data-src"), a.getAttribute("data-alt")); return; }
    if (act === "closelb") { closeLightbox(); return; }
    if (act === "motion") { setMotion(!motion); return; }
    if (act === "restskip") { stopRest(false); return; }
    if (act === "restadd") { REST.left += 15; REST.total += 15; drawRest(); return; }
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && !$("#lightbox").hidden) closeLightbox(); });
  var inT = null, inDay = null;
  function commitInput() { if (inDay === null) return; clearTimeout(inT); var k = inDay; inDay = null; touch(k); }
  function applyField(t) {
    var f = t && t.getAttribute && t.getAttribute("data-f"); if (f === null || f === undefined) return false;
    var exEl = t.closest(".ex"); if (!exEl) return false;
    var ex = exEl.getAttribute("data-ex"), lg = dayLog(sel, true), rec = lg.x[ex] || (lg.x[ex] = { s: [], rpe: "", note: "" });
    if (f === "rpe") rec.rpe = t.value;
    else if (f === "note") rec.note = t.value;
    else { var row = t.closest(".lr"), i = +row.getAttribute("data-i"); while (rec.s.length <= i) rec.s.push(["", "", 0]); rec.s[i][+f] = t.value; }
    inDay = sel;
    return true;
  }
  document.addEventListener("input", function (ev) { if (/^best[MS]$/.test(ev.target.id)) readBest(); if (applyField(ev.target)) { clearTimeout(inT); inT = setTimeout(commitInput, 500); } });
  document.addEventListener("change", function (ev) { if (applyField(ev.target)) { commitInput(); if (PLAN.run && ev.target.closest(".lr.km")) logged(ev.target.closest(".ex").getAttribute("data-ex")); } });

  /* the page can stay open for days: keep "today" current, and re-sync when the reader comes back */
  function refreshToday(jump) {
    var t = iso(new Date()); if (t === todayISO) return;
    var was = todayISO; todayISO = t;
    if (CALM) { if (!DIAL) { renderCalm(); mountMedia($("#calm")); } return; }
    if (!inPlan) { renderHome(); return; }
    if (jump && sel === was) select(t);
    else { renderSelector(); renderHero(); renderStreak(); renderRoad(); mountMedia(document); refreshAll(); }
  }
  function onReturn() {
    refreshToday(true); if (DIAL || (RUN && RUN.on)) awake(true);      // the browser lets go of the screen lock whenever the page is hidden
    if (R.db && !R.off && Date.now() - R.last > 30000) pull();
  }

  /* ───────────── stretch & breathe: the pages of calm.js ───────────── */
  var CALM = null, DID = {}, DIAL = null, WAKE = null;      // the page showing, what was done per day {"2026-12-29": {seat_twist: 1}}, the timer that runs, the lock that keeps the screen on
  function loadDid() { DID = {}; try { var o = JSON.parse(localStorage.getItem(G.CALM_KEY)); if (o && typeof o === "object" && !Array.isArray(o)) DID = o; } catch (e) { /* starts empty */ } }
  function didOn(id) { return !!(DID[todayISO] || {})[id]; }
  function didCount(c) { return c.ex.filter(function (e) { return didOn(e.id); }).length; }
  function setDid(id, on) {
    var d = DID[todayISO] || (DID[todayISO] = {}), n; if (on) d[id] = 1; else delete d[id];
    Object.keys(DID).sort().slice(0, -90).forEach(function (k) { delete DID[k]; });      // three months are plenty
    try { localStorage.setItem(G.CALM_KEY, JSON.stringify(DID)); } catch (e) { /* not kept */ }
    var x = $("#ex-" + id); x.classList.toggle("did", on); $(".tick", x).setAttribute("aria-pressed", String(on));
    refreshDid(); n = didCount(CALM);
    if (on && n === CALM.ex.length) toast("All " + n + " done", "Nice work. See you tomorrow.");
  }
  function refreshDid() {
    var n = didCount(CALM), all = CALM.ex.length, c = $("#didRing");
    c.style.strokeDashoffset = (+c.getAttribute("stroke-dasharray") * (1 - n / all)).toFixed(2);
    $("#didPct").textContent = n + "/" + all; $("#didText").textContent = n === all ? "All done today" : n + " of " + all + " done today";
  }
  function calmCard(c) {
    var n = didCount(c), all = c.ex.length;
    return '<a class="plan dc" data-day="' + c.accent + '" href="#' + c.id + '"><div class="hero-demo"><img src="img/plan-' + c.id + '.webp" alt="">' +
      (G3 && G3.has(c.cover) ? '<div class="g3-host" data-move="' + c.cover + '" data-label="' + esc(c.name) + ' in 3D" data-mini="1" data-cam="[' + c.cam.join(",") + ']"></div>' : "") + "</div>" +
      '<div class="plan-b"><p class="plan-k">' + esc(c.tag) + "</p><h3>" + esc(c.name) + '</h3><p class="plan-d">' + esc(c.about) + "</p>" +
      '<p class="plan-t"><small>Today</small><b>' + (n === all ? "All done" : n + " of " + all + " done") + '</b></p><p class="plan-f"><span class="btn primary" aria-hidden="true">Open</span></p></div></a>';
  }
  function calmEx(e, i) {
    var on = didOn(e.id), x = { id: e.id, n: e.n, mv: e.id, img: e.id, still: 1, t: e.t, w: e.w };
    return '<article class="ex' + (on ? " did" : "") + '" id="ex-' + e.id + '" data-ex="' + e.id + '">' +
      '<header class="ex-h"><span class="ex-n">' + pad(i + 1) + '</span><div class="ex-t"><h3>' + esc(e.n) + "</h3><p>" + esc(e.eq) + '</p></div><div class="ex-c"><span><b>' + esc(e.dose) + '</b></span><button class="tick" data-act="did" aria-pressed="' + on + '" aria-label="Mark ' + esc(e.n) + ' done today">' + I.check + "</button></div></header>" +
      '<div class="ex-g"><div class="ex-m" data-view="photo" style="--ar:.94">' + host3d(x, false) + playerHTML(x, i > 0) + videosHTML(e, "img/" + e.id + "-e.jpg") + "</div>" +
      '<div class="ex-i">' + dialHTML(e) + '<p class="feel"><b>' + (CALM.id === "breathing" ? "Good for" : "Where you feel it") + "</b>" + esc(e.feel) + "</p>" + stepsHTML(e) + "</div></div>" + formHTML(e) + "</article>";
  }
  function renderCalm() {
    var c = CALM, e = c.ex[0], a = c.alert, r = (2 * Math.PI * 48).toFixed(2), li = function (s) { return "<li>" + esc(s) + "</li>"; };
    $("#calm").innerHTML =
      '<section class="hero"><div class="hero-text"><p class="eyebrow">Stretch &amp; breathe</p><h1 class="long"><span class="grad">' + esc(c.word) + '.</span></h1><p class="lead">' + esc(c.lead) + '</p><p class="meta">' + c.tag.split(" · ").map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</p>" +
      '<div class="cta"><button class="btn primary" data-scroll="ex-' + e.id + '">Start</button></div></div>' +
      '<div class="hero-card"><a class="hero-demo" href="#ex-' + e.id + '" data-scroll="ex-' + e.id + '" aria-label="Up first: ' + esc(e.n) + '">' + playerHTML({ n: e.n, img: e.id, t: e.t, w: e.w }, false) + host3d({ mv: e.id, n: e.n, t: e.t }, true) + '<span class="hd-cap"><small>Up first</small><b>' + esc(e.n) + "</b><em>" + esc(e.dose) + "</em></span></a>" +
      '<div class="hero-prog"><div class="rings-wrap"><svg class="rings" viewBox="0 0 112 112" aria-hidden="true"><circle class="rg-t" cx="56" cy="56" r="48" stroke="var(--accent)"/><circle class="rg-p" id="didRing" cx="56" cy="56" r="48" stroke="var(--accent)" stroke-dasharray="' + r + '" stroke-dashoffset="' + r + '" transform="rotate(-90 56 56)"/></svg><div class="rings-c"><b id="didPct"></b></div></div>' +
      '<div class="did-t"><b id="didText" role="status"></b><span>Finish a timer or tap the check mark on an exercise.</span></div></div></div></section>' +
      (a ? '<section class="help" aria-labelledby="helpH"><h2 id="helpH">' + esc(a.h) + ".</h2><p>" + esc(a.p) + '</p><div class="help-g"><div><h3>Call your emergency number now if a headache</h3><ul>' + a.now.map(li).join("") + "</ul></div><div><h3>See a doctor soon if</h3><ul>" + a.soon.map(li).join("") + "</ul></div></div></section>" : "") +
      '<section class="sec">' + c.ex.map(calmEx).join("") + "</section>" +
      '<section class="sec"><header class="sh"><h2>Good to know.</h2></header><div class="tips">' + c.tips.map(function (t) { return '<article class="tip"><p class="k">' + esc(t[0]) + "</p><p>" + esc(t[1]) + "</p></article>"; }).join("") + '</div><p class="calm-n"><b>Take care</b> ' + esc(c.note) + "</p></section>";
    $$(".dial").forEach(function (d) { idleDial(d); }); refreshDid();
  }

  /* the timer on a card: a dial with what to do, the seconds left and the round. In the breathing timers a disc grows and shrinks with the breath */
  function dialHTML(e) {
    var r = (2 * Math.PI * 52).toFixed(2), per = secondsOf(e), ch = (e.min || []).map(function (m) { return [m, Math.round(m * 60 / per)]; }), next = CALM.ex[CALM.ex.indexOf(e) + 1];
    return '<div class="dial' + (e.run[0].length > 2 ? " air" : "") + '" data-x="' + e.x + '" role="group" aria-label="Timer for ' + esc(e.n) + '"><div class="dial-c"><i class="dial-b"></i><svg class="rings" viewBox="0 0 112 112" aria-hidden="true"><circle class="rg-t" cx="56" cy="56" r="52" stroke="var(--accent)"/><circle class="rg-p" cx="56" cy="56" r="52" stroke="var(--accent)" stroke-dasharray="' + r + '" stroke-dashoffset="' + r + '" transform="rotate(-90 56 56)"/></svg><div class="dial-t"><span class="dial-w" aria-live="polite"></span><b class="dial-s"></b></div></div><p class="dial-n"></p>' +
      (ch.length ? '<div class="seg" role="group" aria-label="How long">' + ch.map(function (m) { return '<button data-act="mins" data-x="' + m[1] + '">' + m[0] + " min</button>"; }).join("") + "</div>" : "") +
      '<div class="dial-f"><button class="btn primary" data-act="dial"></button>' + (next ? '<button class="btn ghost" data-scroll="ex-' + next.id + '" hidden>Next</button>' : "") + "</div></div>";
  }
  function secondsOf(e) { return e.run.reduce(function (s, b) { return s + b[0]; }, 0); }
  function exOf(el) { var id = el.closest(".ex").getAttribute("data-ex"); return CALM.ex.filter(function (x) { return x.id === id; })[0]; }
  function idleDial(el, done) {
    var e = exOf(el), x = +el.getAttribute("data-x"), swap = e.u === "Side" ? 5 * (x - 1) : 0;
    el.classList.remove("run"); el.classList.toggle("ok", !!done);
    $(".dial-w", el).textContent = done ? "Done" : ""; $(".dial-s", el).innerHTML = done ? I.check : esc(e.dose);
    $(".dial-n", el).textContent = (x > 1 && e.u !== "Side" ? x + " " + e.u.toLowerCase() + "s · " : "") + fmt(secondsOf(e) * x + swap) + " min";
    $(".rg-p", el).style.strokeDashoffset = done ? 0 : $(".rg-p", el).getAttribute("stroke-dasharray"); $(".dial-b", el).removeAttribute("style");
    $$(".seg button", el).forEach(function (b) { var on = +b.getAttribute("data-x") === x; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    $(".btn", el).textContent = done ? "Again" : "Start"; $(".btn", el).setAttribute("aria-label", (done ? "Start again: " : "Start: ") + e.n);
    $$(".btn.ghost", el).forEach(function (b) { b.hidden = !done; });
  }
  function awake(on) {
    if (WAKE) { WAKE.then(function (l) { l.release(); }, function () { /* never had it */ }); WAKE = null; }
    if (on) { try { WAKE = navigator.wakeLock.request("screen"); WAKE.catch(function () { /* the screen may dim */ }); } catch (e) { WAKE = null; } }
  }
  function toggleDial(el) {
    if (DIAL && DIAL.el === el) { stopDial(); return; }
    stopDial(); stopHold();
    var e = exOf(el), x = +el.getAttribute("data-x"), host = $(".g3-host", el.closest(".ex")), q = [{ w: "Get ready", s: e.sync ? 3 : 5, r: 1 }], i;
    for (i = 1; i <= x; i++) {
      if (i > 1 && e.u === "Side") q.push({ w: "Change sides", s: 5, r: i });
      e.run.forEach(function (b, j) { q.push({ w: b[1], s: b[0], to: b[2], r: i, j: j }); });
    }
    DIAL = { el: el, e: e, x: x, q: q, i: -1, t: 0, all: q.reduce(function (s, b) { return s + b.s; }, 0), past: 0, from: 0, st: e.sync && host && host.__st, last: performance.now() };
    if (DIAL.st) { DIAL.was = DIAL.st.playing; DIAL.st.playing = false; }
    idleDial(el); el.classList.add("run"); $(".btn", el).textContent = "Stop"; $(".btn", el).setAttribute("aria-label", "Stop: " + e.n);
    awake(true); nextStep(); tickDial(DIAL.last);
  }
  function nextStep() {
    var d = DIAL, b = d.q[d.i]; if (b) { d.past += b.s; if (b.to !== undefined) d.from = b.to; }
    b = d.q[++d.i]; if (!b) return false;
    d.n = 0; $(".dial-w", d.el).textContent = b.w;
    $(".dial-n", d.el).textContent = d.x > 1 ? d.e.u + " " + b.r + " of " + d.x : d.e.n;
    return true;
  }
  /* counts only while the page is on screen: a covered or hidden page stops the clock instead of running on */
  function tickDial(now) {
    var d = DIAL; if (!d) return;
    d.t += Math.min(0.25, Math.max(0, (now - d.last) / 1000)); d.last = now;
    while (d.t >= d.q[d.i].s) { d.t -= d.q[d.i].s; if (!nextStep()) { var el = d.el, id = d.e.id; stopDial(); idleDial(el, true); setDid(id, true); return; } }
    var b = d.q[d.i], k = d.t / b.s, left = Math.ceil(b.s - d.t), c = $(".rg-p", d.el), disc = $(".dial-b", d.el), full, s0, j;
    if (left !== d.n) { d.n = left; $(".dial-s", d.el).textContent = left; }
    c.style.strokeDashoffset = (+c.getAttribute("stroke-dasharray") * (1 - (d.past + d.t) / d.all)).toFixed(2);
    if (d.e.run[0].length > 2) {
      full = b.to === undefined ? 0 : d.from + (b.to - d.from) * (0.5 - 0.5 * Math.cos(Math.PI * k));
      if (motion && !matchMedia("(prefers-reduced-motion: reduce)").matches) disc.style.transform = "scale(" + (0.46 + 0.54 * full).toFixed(4) + ")"; else disc.style.opacity = (0.3 + 0.7 * full).toFixed(3);
    }
    if (d.st && motion && d.st.el.isConnected) {      // the figure shows the same moment of the same step
      for (s0 = 0, j = 0; b.j !== undefined && j < b.j; j++) s0 += d.e.run[j][0];
      d.st.playing = false; d.st.seek(b.j === undefined ? 0 : (((b.r - 1) % d.st.reps) * d.st.rep + s0 + d.t) * d.st.fps);
    }
    requestAnimationFrame(tickDial);
  }
  function stopDial() {
    var d = DIAL; if (!d) return; DIAL = null; awake(!!RUN && RUN.on);
    if (d.st) { d.st.playing = d.was; d.st.ui(); d.st.seek(d.st.t * d.st.fps); }
    if (d.el.isConnected) idleDial(d.el);
  }

  /* ───────────── running: the weeks of the plan (run.js) ───────────── */
  /* Week 1 is the week of the first finished workout, or the week that was chosen by hand (S.wk: {level: {Monday: week}}).
     A week that is over moves the plan on when 4 of its workouts were finished. Otherwise it comes again. */
  function mondayOf(k) { return iso(weekStart(parseISO(k))); }
  function ofLevel(l) { return l && l.s === "w" && (l.lv === undefined || l.lv === S.level); }
  function finishedIn(m) { var n = 0, i; for (i = 0; i < 7; i++) if (ofLevel(S.log[iso(addDays(parseISO(m), i))])) n++; return n; }
  function weekCounted(k) {
    var m = mondayOf(k), now = mondayOf(todayISO), set = (S.wk || {})[S.level] || {}, from = "", w = 1;
    Object.keys(set).forEach(function (x) { if (x <= m && x > from) from = x; });
    if (from) w = Math.max(1, set[from] | 0);
    else {
      Object.keys(S.log).forEach(function (x) { if (ofLevel(S.log[x]) && (!from || x < from)) from = x; });
      from = from && mondayOf(from) < now ? mondayOf(from) : now;
    }
    for (; from < m; from = iso(addDays(parseISO(from), 7))) if (from >= now || finishedIn(from) > 3) w++;
    return w;
  }
  function weekOf(k) { return Math.min(weekCounted(k), PLAN.run.weeks(S.level)); }
  /* a day is finished by itself once its run or walk is ticked off, or every set of the strength day */
  function runDone(k) {
    var x = (S.log[k] || {}).x || {}, p = progress(k), main = exList(dayOf(k)).filter(function (e) { return e.ses && e.ses.log === "km"; })[0];
    if (k > todayISO || statusOf(k) === "w" || !p.sT || (main ? !((x[main.id] || { s: [] }).s[0] || [])[2] : p.sD < p.sT)) return false;
    setStatus(k, "w"); return true;
  }
  function weekText(k) { return "Week " + weekOf(k) + " of " + PLAN.run.weeks(S.level); }
  function setWeek(w) {
    var m = mondayOf(sel), all = S.wk || (S.wk = {}), set = {};
    Object.keys(all[S.level] || {}).forEach(function (x) { if (x < m) set[x] = all[S.level][x]; });      // the weeks after this one follow it again
    set[m] = w; all[S.level] = set; touchPrefs(); inPlace(renderAll);
  }
  /* redraw the page without moving the plan overview on the screen. The button that was used keeps the focus */
  function inPlace(draw) {
    var el = $("#roadSec"), y = el.getBoundingClientRect().top, a = document.activeElement, act = el.contains(a) && a.getAttribute("data-act"), i = -1;
    function same() { return [].slice.call(el.querySelectorAll('[data-act="' + act + '"]')); }
    if (act) i = same().indexOf(a);
    draw(); window.scrollBy(0, el.getBoundingClientRect().top - y);
    if (i < 0) return;
    a = same()[i]; if (!a || a.disabled) a = same().filter(function (x) { return !x.disabled; })[0];
    if (a) a.focus({ preventScroll: true });
  }

  function renderRoad() {
    var run = PLAN.run, sec = $("#roadSec"); sec.hidden = !run; if (!run) return;
    var lv = S.level, st = run.stages[lv], n = run.weeks(lv), w = weekOf(sel), m = mondayOf(sel), now = mondayOf(todayISO), done = finishedIn(m), over = weekCounted(sel) > n && m >= now, long = [], top, i;
    for (i = 1; i <= n; i++) long.push(run.long(lv, i));
    top = Math.max.apply(null, long.map(function (x) { return x.v; }));
    function tip(i) { return "<b>Week " + i + (i === w ? m === now ? " · this week" : " · selected" : "") + "</b> " + esc(long[i - 1].text) + (long[i - 1].easy ? " · an easier week" : ""); }
    $("#roadEye").textContent = "Your goal: " + st.goal; $("#roadSub").textContent = st.about;
    $("#roadBody").innerHTML = '<div class="work-bar"><div class="seg" role="group" aria-label="Training level">' + G.LEVELS.map(function (t, i) { return '<button class="' + (i === lv ? "on" : "") + '" data-act="level" data-i="' + i + '" aria-pressed="' + (i === lv) + '">' + t + "</button>"; }).join("") + "</div>" +
      '<div class="wk-set" role="group" aria-label="Week of the plan"><button class="ic" data-act="wk" data-w="' + (w - 1) + '" aria-label="One week back"' + (w < 2 ? " disabled" : "") + ">" + I.minus + '</button><b role="status">' + weekText(sel) + '</b><button class="ic" data-act="wk" data-w="' + (w + 1) + '" aria-label="One week forward"' + (w >= n ? " disabled" : "") + ">" + I.plus + "</button></div></div>" +
      '<div class="tile road"><h3>Your long run each week</h3><p class="road-t" id="roadTip">' + tip(w) + "</p>" +
      '<div class="road-g" role="img" aria-label="Bar chart of the long run in each of the ' + n + ' weeks. The table below has every week.">' + long.map(function (x, i) {
        return '<span class="rb' + (i + 1 === w ? " on" : "") + '" data-w="' + (i + 1) + '"><i style="--h:' + (x.v / top).toFixed(3) + '">' + (i + 1 === n ? '<em class="goal" style="--up:' + Math.max(1, long[i - 1].v / x.v).toFixed(3) + '">10 km</em>' : i + 1 === w ? "<em>" + (lv ? x.v + " km" : x.v + " min") + "</em>" : "") + "</i><small>" + (i + 1) + "</small></span>";
      }).join("") + "</div>" +
      '<p class="mini">' + (over ? "<b>You finished this level.</b> " + (lv < 2 ? "Switch to " + G.LEVELS[lv + 1] + " to get faster, or start this level again." : "Start it again, with your new speeds.")
        : "Finish 4 of the 6 workouts in a week and the plan moves on. Otherwise the week comes again. " + (m > now ? "This is a look ahead." : (m === now ? "This week: " : "In this week: ") + done + " of 6 done.")) + "</p>" +
      (over ? '<button class="btn ghost" data-act="wk" data-w="1">Start again at week 1</button>' : "") + "</div>" +
      (lv ? '<div class="tile spd" id="speeds"><h3>Your speeds</h3><p class="mini">Enter a recent 5 km or 10 km time that you ran as fast as you could.</p>' + speedForm() + '<div id="spdOut" role="status">' + speedOut() + "</div></div>" : "") +
      '<details class="hd"' + ($("#roadBody details[open]") ? " open" : "") + "><summary><span>All " + n + " weeks</span><i>" + I.plus + '</i></summary><div class="hd-b"><table class="wt"><thead><tr><th>Week</th><th>Tuesday</th><th>Thursday</th><th>Saturday</th><th>Running</th></tr></thead><tbody>' + long.map(function (x, i) {
        var r = run.week(lv, i + 1); return "<tr" + (i + 1 === w ? ' class="on" aria-current="true"' : "") + "><th>" + (i + 1) + "</th><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + r[3] + " km</td></tr>";
      }).join("") + '</tbody></table><p class="mini">' + (lv ? "Mondays and Fridays are easy runs, Wednesday is for strength." : "Mondays and Fridays are for walking, Wednesday is for strength.") + "</p></div></details>";
    var g = $(".road-g"), show = function (ev) { var b = ev.target.closest(".rb"); $("#roadTip").innerHTML = tip(b ? +b.getAttribute("data-w") : w); };
    g.addEventListener("pointerover", show); g.addEventListener("click", show);
    g.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse") $("#roadTip").innerHTML = tip(w); });
  }

  /* ───────────── running: your speeds, from a recent race time (S.best: [km, seconds]) ───────────── */
  var bestKm = 10;
  function paces() { return S.level && S.best ? G.paces(S.best[0], S.best[1]) : null; }
  function per(a) { return a.map(fmt).join("–"); }
  function speedForm() {
    var b = S.best; if (b) bestKm = b[0];
    return '<div class="spd-f"><div class="seg" role="group" aria-label="Distance">' + [5, 10].map(function (k) { return '<button data-act="bestkm" data-x="' + k + '" class="' + (k === bestKm ? "on" : "") + '" aria-pressed="' + (k === bestKm) + '">' + k + " km</button>"; }).join("") + "</div>" +
      '<div class="spd-t"><label><input id="bestM" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="–" value="' + (b ? Math.floor(b[1] / 60) : "") + '" aria-label="Minutes"><small>min</small></label><label><input id="bestS" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="00" value="' + (b ? pad(b[1] % 60) : "") + '" aria-label="Seconds"><small>s</small></label></div></div>';
  }
  function speedOut(wrong) {
    var p = paces(), box = function (a, b) { return "<div><b>" + a + "</b><span>" + b + "</span></div>"; };
    if (wrong || !p) return '<p class="mini">' + (wrong ? "Please check that time." : "No recent time? No problem. The effort on each card is all you need.") + "</p>";
    return '<div class="rir">' + box(per(p.easy), "Easy and long, per km") + box(per(p.tempo), "Tempo, per km") + box(per(p.fast), "Intervals, per km") + box(fmt(p.ten), "Your 10 km now") + "</div>";
  }
  function readBest() {
    var m = $("#bestM").value.trim(), s = $("#bestS").value.trim(), t = /^\d+$/.test(m) && /^\d*$/.test(s) && +s < 60 ? m * 60 + +s : 0, ok = t > bestKm * 150 && t < bestKm * 900;
    S.best = ok ? [bestKm, t] : undefined; touchPrefs();
    $("#spdOut").innerHTML = speedOut(!ok && m.length > 1); drawSpeeds();
  }
  function speedLine(z) {
    var p = paces(); if (!S.level || !z) return "";
    return "<h5>Your speed</h5>" + (p ? "<p><b>" + per(p[z]) + "</b> per km</p>" : '<p><button class="lnk" data-scroll="speeds">Add a 5 km or 10 km time</button> to see it.</p>');
  }
  function drawSpeeds() { $$(".eff-v").forEach(function (el) { el.innerHTML = speedLine(el.getAttribute("data-z")); }); }

  /* ───────────── running: the card of a run, a walk or a drill ───────────── */
  function cardOf(id) { return exList(dayOf(sel)).filter(function (x) { return x.id === id; })[0]; }
  function runHTML(e, i) {
    var s = e.ses;
    return '<article class="ex rn" id="ex-' + e.id + '" data-ex="' + e.id + '">' +
      '<header class="ex-h"><span class="ex-n">' + pad(i + 1) + '</span><div class="ex-t"><h3>' + esc(e.n) + "</h3><p>" + esc(e.eq) + '</p></div><div class="ex-c">' + (s.when ? "<span>" + esc(s.when) + "</span>" : "<span>About <b>" + s.min + " min</b></span><span>About <b>" + s.km + " km</b></span>") + "</div></header>" +
      '<div class="ex-g">' + sesHTML(e) + '<div class="ex-m" data-view="photo" style="--ar:' + e.ar + '">' + host3d(e, false) + playerHTML(e, i > 0) + videosHTML(e, "img/" + e.img + "-e.jpg") + "</div>" +
      '<div class="ex-i"><div class="eff"><h5>Effort</h5><div class="eff-b" aria-hidden="true">' + new Array(s.eff[0] + 1).join('<i class="on"></i>') + new Array(11 - s.eff[0]).join("<i></i>") + "</div><p><b>" + s.eff[0] + " of 10</b> " + esc(s.eff[1]) + '</p><div class="eff-v" data-z="' + (s.z || "") + '">' + speedLine(s.z) + "</div></div>" +
      stepsHTML(e) + runLog(e) + "</div></div>" + formHTML(e) + altHTML(e) + "</article>";
  }
  /* what to do today, with the timer: a bar with one piece per step */
  function sesHTML(e) {
    var s = e.ses, q = s.blocks;
    return '<div class="ses"><p class="ses-d">' + esc(s.dose) + '</p><p class="ses-s">' + esc(s.sub) + "</p>" + (s.rows && !q ? "" :
      '<p class="ses-w" role="status"></p><p class="ses-c" role="timer"></p>' +
      (q ? '<div class="ses-b" aria-hidden="true">' + q.map(function (b) { return '<i class="z-' + b[0] + '" style="flex:' + b[1] + '"></i>'; }).join("") + '<b class="ph"></b></div>' : "") + '<p class="ses-x"></p>' +
      '<div class="ses-f"><button class="btn primary" data-act="run">Start timer</button><button class="btn ghost" data-act="runskip" hidden>Skip</button><button class="btn ghost" data-act="runend" hidden>End</button><button class="ic-btn" data-act="runsound"></button></div>' +
      '<p class="ses-n">' + (q ? "It beeps and says what comes next." : "It counts up. Tap End when you are back.") + " Keep this page open and your phone’s sound on. The time goes into your log.</p>") + "</div>";
  }
  function runLog(e) {
    var s = e.ses, lx = ((S.log[sel] || {}).x || {})[e.id] || {}, rows = lx.s || [], html, i;
    function tick(i, what) { var on = !!(rows[i] || [])[2]; return '<button class="tick" data-act="set" data-i="' + i + '" aria-pressed="' + on + '" aria-label="Mark ' + esc(what) + ' done">' + I.check + "</button></div>"; }
    if (s.log === "tick") html = s.rows.map(function (t, i) { return '<div class="lr one' + ((rows[i] || [])[2] ? " done" : "") + '" data-i="' + i + '"><span>' + esc(t) + "</span>" + tick(i, t); }).join("");
    else {
      i = rows[0] || ["", "", 0];
      html = '<div class="lr km' + (i[2] ? " done" : "") + '" data-i="0"><label><input id="w-' + e.id + '-0" inputmode="decimal" autocomplete="off" maxlength="8" placeholder="' + s.km + '" value="' + esc(i[0]) + '" data-f="0" aria-label="Kilometres"><small>km</small></label>' +
        '<label><input id="r-' + e.id + '-0" inputmode="decimal" autocomplete="off" maxlength="8" placeholder="' + s.min + '" value="' + esc(i[1]) + '" data-f="1" aria-label="Minutes, or minutes and seconds like 32:10"><small>min</small></label>' + tick(0, e.n) + '<p class="pace">' + paceHTML(i) + "</p>";
    }
    var o = '<option value="">–</option>'; for (i = 1; i <= 10; i++) o += '<option value="' + i + '"' + (String(lx.rpe) === String(i) ? " selected" : "") + ">" + i + "</option>";
    return '<div class="log"><div class="log-h"><h5>' + (s.log === "tick" ? "Tick it off" : G.X[e.id].km ? "Log your run" : "Log your walk") + '</h5></div><p class="log-swap" hidden></p><div class="log-rows">' + html + "</div>" +
      (s.log === "tick" ? "" : '<div class="log-f"><label class="rpe">Effort<select id="rpe-' + e.id + '" data-f="rpe" aria-label="Effort from 1 to 10">' + o + '</select></label><input class="note-in" id="note-' + e.id + '" data-f="note" maxlength="160" placeholder="How did it feel?" value="' + esc(lx.note || "") + '" aria-label="Notes"></div>') + "</div>";
  }
  function kmOf(v) { v = parseFloat(String(v || "").replace(",", ".")); return v > 0 && v < 500 ? v : 0; }
  /* "32" and "32.5" are minutes, "32:10" minutes and seconds, "1:05:30" hours too */
  function secOf(v) { v = String(v || "").trim().replace(",", "."); return /^\d+(\.\d+)?$/.test(v) ? Math.round(v * 60) : /^\d+(:\d\d?){1,2}$/.test(v) ? v.split(":").reduce(function (a, x) { return a * 60 + +x; }, 0) : 0; }
  function paceHTML(r) { var km = kmOf(r[0]), s = secOf(r[1]); return km && s ? "<b>" + fmt(Math.round(s / km)) + "</b> per km · " + (km / s * 3600).toFixed(1) + " km/h" : ""; }
  /* all kilometres that were run, and the longest run. Walks and the bike don't count */
  function runTotals() {
    var all = 0, top = 0;
    Object.keys(S.log).forEach(function (k) {
      var x = S.log[k].x;
      Object.keys(x).forEach(function (id) {
        var e = G.X[id], a = e && e.km && e.alt[(x[id].a | 0) - 1], km = e && e.km && (!a || a[4] === "treadmill_run") ? kmOf((x[id].s[0] || [])[0]) : 0;
        all += km; if (km > top) top = km;
      });
    });
    return { all: +all.toFixed(1), top: +top.toFixed(1) };
  }
  /* after typing or ticking off: the pace, the totals, and a new 10 km time sets the speeds */
  function logged(id) {
    var r = (dayLog(sel, true).x[id] || { s: [] }).s[0] || ["", ""], el = $("#ex-" + id + " .pace"), km = kmOf(r[0]), s = secOf(r[1]), was = S.best && S.best[1];
    if (el) el.innerHTML = paceHTML(r);
    if (!G.X[id].km) return;
    renderStreak();
    if (!/^(race_run|first_10k)$/.test(id) || km < 9.5 || km > 11 || s < 1500 || s > 9000) return;
    S.best = [10, Math.round(s / km * 10)]; if (S.best[1] === was) return;
    touchPrefs(); inPlace(renderRoad); drawSpeeds(); toast("10 km in " + fmt(S.best[1]), S.level ? "Your speeds are updated." : "Congratulations! Intermediate comes next.");
  }

  /* ───────────── running: the timer ─────────────
     It follows the clock and not the page, so it is still right after the phone was locked or the page was loaded again.
     RUN: id, k: the card and its date · q: its steps, none = it counts up · had, at: the seconds before it was started last, and when that was · on: runs, or pauses · i: the step that was called out · cut: skipped seconds · fin: all steps are done */
  var RUN = null, runT = null, SOUND = true, AC = null;
  function saveRun() { try { if (RUN) localStorage.setItem("gymrun.timer", JSON.stringify(RUN)); else localStorage.removeItem("gymrun.timer"); } catch (e) { /* kept until the page closes */ } }
  function loadRun() {
    try { SOUND = localStorage.getItem("gymrun.sound") !== "off"; RUN = JSON.parse(localStorage.getItem("gymrun.timer")); } catch (e) { RUN = null; }
    if (!RUN || !validISO(RUN.k) || !(Date.now() - RUN.at < 216e5)) RUN = null;      // six hours later nobody is running any more
    if (RUN && RUN.on) { runT = setInterval(tickRun, 250); awake(true); }
  }
  function ranFor() { return RUN.had + (RUN.on ? Math.max(0, (Date.now() - RUN.at) / 1000) : 0); }
  function stepAt(t) { var i = 0; while (i < RUN.q.length && t >= RUN.q[i][1]) t -= RUN.q[i++][1]; return [i, t]; }      // the step, and the seconds into it
  function startRun(id) {
    var e = cardOf(id); if (RUN) endRun();
    RUN = { id: id, k: sel, n: e.n, q: e.ses.blocks || null, tick: e.ses.log === "tick", had: 0, at: 0, on: false, i: -1, cut: 0 }; goRun();
  }
  function goRun() { RUN.at = Date.now(); RUN.on = true; saveRun(); awake(true); clearInterval(runT); runT = setInterval(tickRun, 250); tickRun(); }
  function holdRun() { RUN.had = ranFor(); RUN.on = false; RUN.at = Date.now(); saveRun(); awake(false); clearInterval(runT); drawRun(); }
  function tickRun() {
    var t = ranFor(), p, b, left;
    if (!RUN.q) { if (RUN.i < 0) { RUN.i = 0; callOut("run", "Go"); saveRun(); } drawRun(); return; }
    p = stepAt(t); b = RUN.q[p[0]];
    if (!b) {
      if (!RUN.fin) { RUN.fin = true; holdRun(); callOut("done", "Done"); }
      if (inPlan && PLAN.run) endRun(true);
      return;
    }
    left = Math.ceil(b[1] - p[1]);
    if (p[0] !== RUN.i) { RUN.i = p[0]; RUN.beep = 4; saveRun(); if (p[1] < 4) callOut(b[0], b[2]); }      // a step that was missed while the page slept is not called out late
    else if (left < RUN.beep) { RUN.beep = left; beep([[0, 660, 0.1]]); }      // 3, 2, 1
    drawRun();
  }
  /* the time goes into the log of its day */
  function endRun(all) {
    var r = RUN, t = Math.round(ranFor() - r.cut), rec, e, x;
    if (r.q) t = Math.min(t, r.q.reduce(function (s, b) { return s + b[1]; }, 0) - r.cut);
    RUN = null; clearInterval(runT); saveRun(); awake(!!DIAL);
    if (all || (t >= 60 && !r.tick)) {
      x = dayLog(r.k, true).x; rec = x[r.id] || (x[r.id] = { s: [], rpe: "", note: "" }); if (!rec.s[0]) rec.s[0] = ["", "", 0];
      if (!r.tick && !rec.s[0][1]) rec.s[0][1] = fmt(t);
      rec.s[0][2] = 1; touch(r.k); runDone(r.k); toast(r.n + " done", r.tick ? "" : "Now add your kilometres below.");
    }
    e = r.k === sel && $("#ex-" + r.id) && cardOf(r.id); if (!e) return;
    x = $("#ex-" + r.id); var mine = $(".ses", x).contains(document.activeElement);
    $(".ses", x).outerHTML = sesHTML(e); $(".log", x).outerHTML = runLog(e); syncAlt(x); soundBtns(); refreshAll();
    if (mine) $('.ses [data-act="run"]', x).focus({ preventScroll: true });
  }
  function skipRun() { var p = stepAt(ranFor()), rest = RUN.q[p[0]][1] - p[1]; RUN.had = ranFor() + rest; RUN.cut += rest; RUN.at = Date.now(); saveRun(); tickRun(); }
  function drawRun() {
    var el = inPlan && PLAN.run && RUN.k === sel && $("#ex-" + RUN.id + " .ses"); if (!el) return;
    var t = ranFor(), q = RUN.q, p = q && stepAt(t), b = q && q[p[0]], next = q && q[p[0] + 1], all = q && q.reduce(function (s, x) { return s + x[1]; }, 0);
    if (q && !b) return;
    function put(c, v) { var x = $(c, el); if (x.textContent !== v) x.textContent = v; }
    el.className = "ses run" + (RUN.on ? "" : " wait") + " k-" + (b ? b[0] : "run");
    put(".ses-w", (RUN.on ? "" : "Paused · ") + (b ? b[2] : "Running")); put(".ses-c", fmt(b ? Math.ceil(b[1] - p[1]) : Math.floor(t)));
    put(".ses-x", b ? (next ? "Next: " + next[2].toLowerCase() + ", " + fmt(next[1]) : "Last step") + " · " + fmt(Math.ceil(all - t)) + " left in all" : "");
    if (b) $(".ph", el).style.left = (t / all * 100).toFixed(2) + "%";
    put('[data-act="run"]', RUN.on ? "Pause" : "Go on");
    $('[data-act="runend"]', el).hidden = false; $('[data-act="runskip"]', el).hidden = !b || !/^(Warm-up|Cool-down|Drills)/.test(b[2]);
  }
  function soundBtns() { $$('[data-act="runsound"]').forEach(function (b) { b.innerHTML = SOUND ? I.sound : I.mute; b.title = SOUND ? "Turn the timer’s sound off" : "Turn the timer’s sound on"; b.setAttribute("aria-label", b.title); }); }
  /* notes: [seconds from now, pitch, length] */
  function beep(notes) {
    if (!SOUND) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var asked = Date.now();
      (AC.state === "running" ? Promise.resolve() : AC.resume()).then(function () {
        if (Date.now() - asked < 1000) notes.forEach(function (n) {
          var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + 0.02 + n[0];
          o.frequency.value = n[1]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
          o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + n[2] + 0.05);
        });
      }, function () { /* no sound on this device */ });
    } catch (e) { /* no sound on this device */ }
  }
  /* two notes up: go. Two notes down: slow. Three: done. Then the word is spoken */
  function callOut(kind, word) {
    var slow = /^(walk|easy|drill)$/.test(kind);
    beep(kind === "done" ? [[0, 784, 0.15], [0.18, 988, 0.15], [0.36, 1318, 0.5]] : slow ? [[0, 880, 0.15], [0.2, 587, 0.35]] : [[0, 880, 0.15], [0.2, 1318, 0.35]]);
    try { navigator.vibrate(kind === "done" ? [200, 100, 200, 100, 400] : slow ? [500] : [150, 90, 150]); } catch (e) { /* not on this device */ }
    if (SOUND && window.speechSynthesis && window.SpeechSynthesisUtterance) try { var u = new SpeechSynthesisUtterance(word); u.lang = "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* the notes are enough */ }
  }

  function bookHTML(b, i) {
    return '<details class="hd"' + (i ? "" : " open") + "><summary><span>" + esc(b[0]) + "</span><i>" + I.plus + '</i></summary><div class="hd-b">' + b[1].map(function (p) {
      if (typeof p === "string") return '<p class="rule-t">' + esc(p) + "</p>";
      if (p[0] === "pairs") return '<dl class="rec">' + p[1].map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>";
      return '<ul class="chk' + (p[0] === "bad" ? " bad" : "") + '">' + p[1].map(function (t) { return "<li>" + (p[0] === "bad" ? I.x : I.check) + esc(t) + "</li>"; }).join("") + "</ul>";
    }).join("") + "</div></details>";
  }

  /* ───────────── home: one card per plan ───────────── */
  function planCard(p) {
    usePlan(p);
    var d = dayOf(todayISO), ex = exList(d), st = statusOf(todayISO), run = streaks().cur, mv = demoOf(p.cover);
    return '<a class="plan dc" data-day="' + p.accent + '" href="#' + p.id + '"><div class="hero-demo"><img src="img/plan-' + p.id + '.webp" alt="">' +
      (G3 && G3.has(mv) ? '<div class="g3-host" data-move="' + mv + '" data-t="[' + G.X[p.cover].t.join(",") + ']" data-label="' + esc(G.X[p.cover].n) + ' in 3D" data-mini="1" data-cam="[' + p.cam.join(",") + ']"></div>' : "") + "</div>" +
      '<div class="plan-b"><p class="plan-k">' + esc(p.tag) + "</p>" + (p.head ? "<h3>" + esc(p.head) + "</h3>" : "<h2>" + esc(p.name) + "</h2>") + '<p class="plan-d">' + esc(p.about) + "</p>" +
      '<p class="plan-t"><small>Today</small><b>' + esc(d.title) + "</b><span>" + (st === "w" ? "Workout complete" : d.rest || st === "r" ? "Rest and stretch" : (p.run ? weekText(todayISO) : ex.length + " exercises") + " · ≈ " + estMin(ex) + " min") + "</span></p>" +
      '<p class="plan-f"><span class="btn primary" aria-hidden="true">Open plan</span>' + (run ? '<span class="plan-s">' + I.flame + run + " day streak</span>" : "") + "</p></div></a>";
  }
  function renderHome() {
    var dt = parseISO(todayISO);
    $("#homeEye").textContent = DOWN[dt.getDay()] + " · " + MONTHS[dt.getMonth()].slice(0, 3) + " " + dt.getDate();
    $("#plans").innerHTML = G.PLANS.filter(function (p) { return !p.run; }).map(planCard).join("");
    $("#runs").innerHTML = G.PLANS.filter(function (p) { return p.run; }).map(planCard).join("");      // Running has its own section
    loadDid(); $("#calms").innerHTML = G.CALM.map(calmCard).join("");
    mountMedia($("#home"));
  }

  /* ───────────── which page is showing: #7-day, #6-day, #dumbbells and #running open a plan, #sitting, #headache and #breathing a page of calm.js, anything else is the home screen ───────────── */
  /* a text that a plan can replace. What index.html says is the text of all the others */
  function say(id, text) { var el = $(id); if (el.__text === undefined) el.__text = el.textContent; el.textContent = text || el.__text; }
  function show(p, c) {
    stopDial(); if (CALM && !c) $("#calm").innerHTML = "";
    inPlan = !!p; CALM = c || null;
    $("#home").hidden = inPlan || !!CALM; $("#calm").hidden = !CALM; $("#navBack").hidden = !inPlan && !CALM;
    $("#plan").hidden = $(".dsel").hidden = $(".gnav-links").hidden = $("#navStreak").hidden = !inPlan;
    $("#brandName").textContent = document.title = p ? p.name : c ? c.name : "Gym Tracker";
    $("#footLoad").hidden = !!CALM; say("#footLoad", p && p.load); $("#footNote").textContent = p ? p.foot : c ? G.CALM_NOTE : G.HOME_NOTE;
    stopHold(); stopRest(false); clearTimeout(toast.t); $("#toast").hidden = true;
  }
  function focusPage() { $(inPlan ? "#plan" : CALM ? "#calm" : "#home").focus({ preventScroll: true }); }
  function route() {
    var h = (location.hash || "").slice(1).split("/"), p = G.PLANS.filter(function (x) { return x.id === h[0]; })[0], date = h[1];
    if (DEBUG && validISO(h[0])) { p = G.PLANS[0]; date = h[0]; }      // a date in the address is honoured only by the local test harness
    var c = G.CALM.filter(function (x) { return x.id === h[0]; })[0];
    if (c) { flushNow(); show(null, c); document.documentElement.setAttribute("data-day", c.accent); loadDid(); renderCalm(); mountMedia($("#calm")); syncHeader(); return; }
    if (!p) {
      if (h[0]) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* sandboxed */ } }
      flushNow(); show(null); document.documentElement.setAttribute("data-day", "mon"); renderHome(); syncHeader();
      return;
    }
    usePlan(p); show(p);
    sel = DEBUG && validISO(date) ? date : todayISO;
    calMonth = new Date(parseISO(sel).getFullYear(), parseISO(sel).getMonth(), 1);
    $("#workSub").textContent = p.work; $("#handSub").textContent = p.hand; say("#warmEye", p.before); say("#warmSub", p.warmSub);
    renderHandbook(); renderAll(); drawSync(); pull();
    if (p.run && RUN && RUN.fin) endRun(true);      // a run that ended while another page was open
  }

  /* ───────────── boot ───────────── */
  function renderAll(fromSelect) {
    if (CALM) return;
    if (!inPlan) { renderHome(); return; }
    setAccent();
    renderSelector(); renderHero(); renderRoad(); renderStreak(); renderWarm(); renderWorkout(); renderCool(); renderTips();
    $("#warmTitle").textContent = "Warm-up.";
    mountMedia(document);
    refreshAll();
    if (fromSelect) { /* keep the reader where they are */ }
  }
  function boot() {
    loadRun(); route();
    setMotion(true);
    connect(0);
    window.addEventListener("hashchange", function () { route(); window.scrollTo(0, 0); focusPage(); });
    document.addEventListener("visibilitychange", function () { if (document.hidden) flushNow(); else onReturn(); });
    window.addEventListener("pagehide", flushNow);
    window.addEventListener("focus", onReturn);
    window.addEventListener("resize", syncHeader);
    setInterval(function () { refreshToday(false); }, 60000);
    document.documentElement.classList.add("ready");
  }
  if (DEBUG) window.__gym = { S: S, R: R, select: select, streaks: streaks, progress: progress, setStatus: setStatus, renderAll: renderAll, refreshToday: refreshToday, flushNow: flushNow, sel: function () { return sel; }, today: function () { return todayISO; }, plan: function () { return PLAN.id; }, week: weekOf, timer: function () { return RUN; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
