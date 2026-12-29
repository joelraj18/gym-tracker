/* Poses — a tiny SVG mannequin engine for warm-ups, stretches and exercise diagrams.
   Angles are absolute, in degrees: 0 = pointing down, 90 = pointing right, 180 = up, -90 = left.
   Figures face right (use opts.flip to mirror). Only figures that are on screen are animated. */
(function () {
  "use strict";
  var D2R = Math.PI / 180, NS = "http://www.w3.org/2000/svg";
  var GY = 136;
  var L = { torso: 36, neck: 5, head: 8.5, ua: 19, fa: 17, hand: 5, th: 27, sh: 25, ft: 10 };
  var WD = { Tl: 13, Tu: 13, Nk: 5, ua: 7, fa: 6, ha: 4.5, th: 10, sh: 8, ft: 5 };

  function v(a, l) { return [Math.sin(a * D2R) * l, Math.cos(a * D2R) * l]; }
  function add(p, q) { return [p[0] + q[0], p[1] + q[1]]; }
  function sub(p, q) { return [p[0] - q[0], p[1] - q[1]]; }
  function sc(p, k) { return [p[0] * k, p[1] * k]; }
  function unit(p) { var l = Math.hypot(p[0], p[1]) || 1; return [p[0] / l, p[1] / l]; }
  function ease(u) { return u * u * (3 - 2 * u); }
  function mix(a, b, u) {
    if (typeof a === "number" && typeof b === "number") return a + (b - a) * u;
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map(function (x, i) { return mix(x, b[i], u); });
    if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
      var o = {}, k;
      for (k in a) o[k] = (k in b) ? mix(a[k], b[k], u) : a[k];
      for (k in b) if (!(k in a)) o[k] = b[k];
      return o;
    }
    return u < 0.5 ? a : b;
  }

  /* 2-bone inverse kinematics: returns [mid, end] */
  function ik2(P, T, a, b, bend, straight) {
    var dx = T[0] - P[0], dy = T[1] - P[1], d = Math.hypot(dx, dy) || 0.001, phi = Math.atan2(dy, dx), M, E, dd;
    if (straight) {
      dd = Math.min(d, a + b);
      E = [P[0] + Math.cos(phi) * dd, P[1] + Math.sin(phi) * dd];
      M = [P[0] + (E[0] - P[0]) * a / (a + b), P[1] + (E[1] - P[1]) * a / (a + b)];
      return [M, E];
    }
    dd = Math.min(a + b - 0.01, Math.max(Math.abs(a - b) + 0.01, d));
    var A = Math.acos(Math.max(-1, Math.min(1, (a * a + dd * dd - b * b) / (2 * a * dd))));
    var th = phi - (bend >= 0 ? 1 : -1) * A;
    M = [P[0] + Math.cos(th) * a, P[1] + Math.sin(th) * a];
    E = [P[0] + Math.cos(phi) * dd, P[1] + Math.sin(phi) * dd];
    return [M, E];
  }

  var REF = { elbow: "m", knee: "m", wrist: "e", ankle: "e", tip: "t", toe: "t", hand: "t" };

  function limb(spec, st, kind, key, front, H, Sh, refs) {
    var a = kind === "arm" ? L.ua : L.th, b = kind === "arm" ? L.fa : L.sh, m, e, t, ls;
    if (Array.isArray(spec)) {
      ls = spec[3];
      m = add(st, v(spec[0], a * ls)); e = add(m, v(spec[1], b * ls));
      t = add(e, v(spec[2], (kind === "arm" ? L.hand * ls : L.ft)));
    } else if (spec.pts) {
      m = spec.pts[0]; e = spec.pts[1];
      t = kind === "arm" ? add(e, sc(unit(sub(e, m)), L.hand)) : add(e, v(spec.ft, L.ft));
    } else {
      var T = spec.ik;
      if (typeof T === "string") { var pr = T.split("."); T = refs[pr[0]][REF[pr[1]]]; }
      else { T = T.slice(); if (spec.rel === "hip") T = add(T, H); else if (spec.rel === "sh") T = add(T, Sh); }
      var r = ik2(st, T, a, b, spec.bend, spec.st > 0.5);
      m = r[0]; e = r[1];
      t = kind === "arm" ? add(e, spec.ha != null ? v(spec.ha, L.hand) : sc(unit(sub(e, m)), L.hand)) : add(e, v(spec.ft, L.ft));
    }
    return { m: m, e: e, t: t, free: !Array.isArray(spec) };
  }

  function build(P, hy, probe, front) {
    var H = [P.hx, hy], tb = P.tb || 0, tor = P.tor;
    var uL = v(tor, 1), uU = v(tor + tb, 1);
    var Mid = add(H, sc(uL, L.torso / 2)), N = add(Mid, sc(uU, L.torso / 2)), Sh = sub(N, sc(uU, 3));
    var rS = [-uU[1], uU[0]], rH = [-uL[1], uL[0]];
    var SA = Sh, SB = Sh, HA = H, HB = H;
    if (front) { SA = add(Sh, sc(rS, 10)); SB = sub(Sh, sc(rS, 10)); HA = add(H, sc(rH, 5)); HB = sub(H, sc(rH, 5)); }
    var hd = P.hd != null ? P.hd : tor + tb;
    var o = { H: H, Mid: Mid, N: N, Sh: Sh, Nk: add(N, v(hd, L.neck + 1)), C: add(N, v(hd, L.neck + L.head)), limbs: {} };
    var starts = { S: HB, R: HA, B: SB, A: SA }, kinds = { S: "leg", R: "leg", B: "arm", A: "arm" };
    var order = ["S", "R", "B", "A"], later = [];
    order.forEach(function (k) {
      var sp = P[k];
      if (!Array.isArray(sp) && typeof sp.ik === "string") { later.push(k); return; }
      if (probe && !Array.isArray(sp)) { return; }
      o.limbs[k] = limb(sp, starts[k], kinds[k], k, front, H, Sh, o.limbs);
    });
    if (!probe) later.forEach(function (k) { o.limbs[k] = limb(P[k], starts[k], kinds[k], k, front, H, Sh, o.limbs); });
    o.starts = starts;
    return o;
  }

  function extent(o, gp) {
    var m = -1e9;
    function up(p, r) { if (p && p[1] + r > m) m = p[1] + r; }
    if (gp !== "toe") { up(o.H, 7); up(o.Mid, 6); up(o.Sh, 6); up(o.C, L.head); }
    ["S", "R", "B", "A"].forEach(function (k) {
      var l = o.limbs[k]; if (!l) return;
      if (gp === "toe") { if (k === "R" || k === "S") up(l.t, 2.5); return; }
      up(l.m, 5); up(l.e, 3.5); up(l.t, 2.5);
    });
    return m;
  }

  function solve(P, front, opt) {
    var gy = opt.gy != null ? opt.gy : GY;
    if (P.hy != null) return build(P, P.hy, false, front);
    var probe = build(P, 0, true, front), mx = extent(probe, opt.gp);
    return build(P, gy - mx, false, front);
  }

  /* ───────────── frame normalisation & timelines ───────────── */
  function normLimb(sp, kind, key, front) {
    var footDef = (front && key === "S") ? -90 : 90;
    if (Array.isArray(sp)) {
      var o = sp.slice();
      if (kind === "arm") { if (o[2] == null) o[2] = o[1]; } else { if (o[2] == null) o[2] = footDef; }
      if (o[3] == null) o[3] = 1;
      return o;
    }
    var q = {}; for (var k in sp) q[k] = sp[k];
    if (q.bend == null) q.bend = 1;
    if (q.st == null) q.st = 0;
    if (q.pts) { q.pts = [q.pts[0].slice(), q.pts[1].slice()]; }
    if (kind === "leg" && q.ft == null) q.ft = footDef;
    return q;
  }
  function norm(def, f) {
    var p = {}, k, front = def.view === "front";
    for (k in def.base) p[k] = def.base[k];
    for (k in f) p[k] = f[k];
    var dflt = front ? { hx: 120, tor: 180, tb: 0, A: [7, 7], B: [-7, -7], R: [3, 1], S: [-3, -1] } : { hx: 120, tor: 180, tb: 0, A: [3, 8], B: [-3, -4], R: [2, 2], S: [-2, -2] };
    for (k in dflt) if (p[k] == null) p[k] = dflt[k];
    p.A = normLimb(p.A, "arm", "A", front); p.B = normLimb(p.B, "arm", "B", front);
    p.R = normLimb(p.R, "leg", "R", front); p.S = normLimb(p.S, "leg", "S", front);
    if (p.hd == null) p.hd = null;
    return p;
  }
  function timeline(def, tempo) {
    var fr = def.frames.map(function (f) { return norm(def, f); }), keys = [], total, rest, i;
    if (tempo) {
      var h0 = 0.5, a = tempo[0], b = tempo[1], c = tempo[2];
      keys = [{ t: 0, f: 0 }, { t: h0, f: 0 }, { t: h0 + a, f: 1 }, { t: h0 + a + b, f: 1 }, { t: h0 + a + b + c, f: 0 }];
      return { fr: fr, keys: keys, total: h0 + a + b + c, rest: h0 + a + b / 2 };
    }
    var n = fr.length, dur = def.dur || 3, mode = def.mode || "pp", hold = def.hold || 0;
    if (mode === "loop") {
      for (i = 0; i < n; i++) keys.push({ t: dur * i / (n - 1), f: i });
      return { fr: fr, keys: keys, total: dur, rest: dur * (def.restAt != null ? def.restAt : 0.35) };
    }
    if (mode === "cycle") {
      for (i = 0; i <= n; i++) keys.push({ t: dur * i / n, f: i % n });
      return { fr: fr, keys: keys, total: dur, rest: dur / n };
    }
    var seq = [], k;
    for (i = 0; i < n; i++) seq.push(i);
    for (i = n - 2; i >= 0; i--) seq.push(i);
    var trans = seq.length - 1, mv = dur * (1 - 2 * hold) / trans, t = 0;
    rest = 0;
    keys.push({ t: 0, f: 0 });
    var d0 = dur * hold / 2;
    if (d0 > 0) { t += d0; keys.push({ t: t, f: 0 }); }
    for (k = 1; k < seq.length; k++) {
      t += mv; keys.push({ t: t, f: seq[k] });
      if (seq[k] === n - 1 && k < seq.length - 1 && n > 1) {
        var dw = dur * hold; if (rest === 0) rest = t + dw / 2;
        if (dw > 0) { t += dw; keys.push({ t: t, f: seq[k] }); }
      }
    }
    if (d0 > 0) { t += d0; keys.push({ t: t, f: 0 }); }
    if (rest === 0) rest = dur * 0.5;
    return { fr: fr, keys: keys, total: t, rest: rest };
  }
  function poseAt(tl, t) {
    var K = tl.keys, i;
    t = t % tl.total; if (t < 0) t += tl.total;
    for (i = 0; i < K.length - 1; i++) if (t >= K[i].t && t < K[i + 1].t) break;
    if (i >= K.length - 1) i = K.length - 2;
    var a = K[i], b = K[i + 1];
    if (a.f === b.f) return tl.fr[a.f];
    return mix(tl.fr[a.f], tl.fr[b.f], ease((t - a.t) / (b.t - a.t)));
  }

  /* ───────────── DOM ───────────── */
  function el(n, at, parent) {
    var e = document.createElementNS(NS, n);
    for (var k in at) e.setAttribute(k, at[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var ALIAS = {
    A: ["Aua", "Afa", "Aha"], B: ["Bua", "Bfa", "Bha"], R: ["Rth", "Rsh", "Rft"], S: ["Sth", "Ssh", "Sft"], T: ["Tl", "Tu"]
  };
  function expand(list) {
    var out = {};
    (list || []).forEach(function (k) { (ALIAS[k] || [k]).forEach(function (s) { out[s] = 1; }); });
    return out;
  }
  function widthOf(k) { return k.length === 2 ? WD[k] : WD[k.slice(1)]; }

  function drawProps(g, def) {
    (def.props || []).forEach(function (p) {
      var t = p[0];
      if (t === "wall") {
        var x = p[1], d = p[2] || 1, w = 16;
        el("rect", { x: d > 0 ? x : x - w, y: 8, width: w, height: GY - 6, rx: 3, class: "pf-wall" }, g);
        for (var y = 18; y < GY - 4; y += 12) el("line", { x1: d > 0 ? x + 3 : x - w + 3, y1: y + 6, x2: d > 0 ? x + w - 3 : x - 3, y2: y, class: "pf-hatch" }, g);
      } else if (t === "bgwall") {
        el("rect", { x: p[1], y: 6, width: p[2] - p[1], height: GY - 4, rx: 10, class: "pf-wall" }, g);
      } else if (t === "step") {
        el("rect", { x: p[1], y: GY - p[3], width: p[2] - p[1], height: p[3] + 2, rx: 3, class: "pf-block" }, g);
      } else if (t === "mat") {
        el("rect", { x: 14, y: GY, width: 212, height: 5, rx: 2.5, class: "pf-mat" }, g);
      } else if (t === "pad") {
        el("rect", { x: p[1], y: p[2], width: p[3], height: p[4], rx: 9, class: "pf-block" }, g);
      } else if (t === "seat") {
        el("rect", { x: p[1], y: p[2], width: p[3], height: p[4], rx: 4, class: "pf-block" }, g);
      } else if (t === "jamb") {
        el("rect", { x: p[1], y: 6, width: 7, height: GY - 4, rx: 2, class: "pf-block" }, g);
        el("rect", { x: p[1] + 7, y: 6, width: 22, height: GY - 4, class: "pf-wall" }, g);
      }
    });
  }

  function create(id, opts) {
    opts = opts || {};
    var def = MOVES[id]; if (!def) return null;
    var front = def.view === "front", flip = !!opts.flip;
    var tl = timeline(def, opts.tempo || null);
    var gy = def.gy != null ? def.gy : GY;
    var svg = el("svg", { viewBox: "0 0 240 150", class: "pf", role: "img", "aria-label": opts.label || def.n || id, preserveAspectRatio: "xMidYMid meet" });
    var gGlow = el("g", { class: "pf-glows" }, svg), gProps = el("g", {}, svg);
    el("line", { x1: 10, y1: GY + 2.5, x2: 230, y2: GY + 2.5, class: "pf-floor" }, gProps);
    drawProps(gProps, def);
    /* travelling floor marks: with the hips fixed on screen, the ground slides back so a walk reads as a walk */
    var ticks = [];
    if (def.ticks) { for (var ti = 0; ti < Math.ceil(240 / def.ticks) + 1; ti++) ticks.push(el("line", { y1: GY + 7, y2: GY + 13, class: "pf-floor", "stroke-width": 2.4, "stroke-linecap": "round" }, gProps)); }
    var shadow = el("ellipse", { cx: 120, cy: GY + 2, rx: 34, ry: 2.6, class: "pf-shadow" }, gProps);
    var gFar = el("g", {}, svg), gTor = el("g", {}, svg), gNear = el("g", {}, svg), gHead = el("g", {}, svg), gFx = el("g", {}, svg);
    var hl = expand(def.hl), segs = {}, glows = {};
    function mk(k, parent) {
      segs[k] = el("line", { class: "pf-seg", "stroke-width": widthOf(k) }, parent);
      if (hl[k]) glows[k] = el("line", { class: "pf-glow", "stroke-width": widthOf(k) + 9 }, gGlow);
    }
    ["Tl", "Tu", "Nk"].forEach(function (k) { mk(k, gTor); });
    ["Bua", "Bfa", "Bha", "Sth", "Ssh", "Sft"].forEach(function (k) { mk(k, front ? gNear : gFar); if (!front) segs[k].setAttribute("class", "pf-seg pf-far"); });
    ["Rth", "Rsh", "Rft", "Aua", "Afa", "Aha"].forEach(function (k) { mk(k, gNear); });
    var head = el("circle", { r: L.head, class: "pf-head" }, gHead);
    var nose = front ? null : el("circle", { r: 1.7, class: "pf-nose" }, gHead);
    var band = def.band ? el("line", { class: "pf-band" }, gFx) : null;
    var dbs = [];
    if (def.db) { ["A", "B"].forEach(function (k) { if (def.db === "A" && k === "B") return; dbs.push({ k: k, e: el("rect", { width: 9, height: 9, rx: 3, class: "pf-db" }, gFx) }); }); }
    var X = function (x) { return flip ? 240 - x : x; };
    function setSeg(k, p, q) {
      var e = segs[k]; if (!e) return;
      e.setAttribute("x1", X(p[0]).toFixed(1)); e.setAttribute("y1", p[1].toFixed(1)); e.setAttribute("x2", X(q[0]).toFixed(1)); e.setAttribute("y2", q[1].toFixed(1));
      var g = glows[k]; if (g) { g.setAttribute("x1", X(p[0]).toFixed(1)); g.setAttribute("y1", p[1].toFixed(1)); g.setAttribute("x2", X(q[0]).toFixed(1)); g.setAttribute("y2", q[1].toFixed(1)); }
    }
    function render(P) {
      var o = solve(P, front, def);
      setSeg("Tl", o.H, o.Mid); setSeg("Tu", o.Mid, o.N); setSeg("Nk", o.N, o.Nk);
      var l = o.limbs;
      setSeg("Aua", o.starts.A, l.A.m); setSeg("Afa", l.A.m, l.A.e); setSeg("Aha", l.A.e, l.A.t);
      setSeg("Bua", o.starts.B, l.B.m); setSeg("Bfa", l.B.m, l.B.e); setSeg("Bha", l.B.e, l.B.t);
      setSeg("Rth", o.starts.R, l.R.m); setSeg("Rsh", l.R.m, l.R.e); setSeg("Rft", l.R.e, l.R.t);
      setSeg("Sth", o.starts.S, l.S.m); setSeg("Ssh", l.S.m, l.S.e); setSeg("Sft", l.S.e, l.S.t);
      head.setAttribute("cx", X(o.C[0]).toFixed(1)); head.setAttribute("cy", o.C[1].toFixed(1));
      if (nose) { var nd = P.hd != null ? P.hd : P.tor + (P.tb || 0), np = add(o.C, v(nd - 90, L.head - 1.2)); nose.setAttribute("cx", X(np[0]).toFixed(1)); nose.setAttribute("cy", np[1].toFixed(1)); }
      shadow.setAttribute("cx", X(o.H[0]).toFixed(1));
      if (ticks.length) { var sft = ((P.tx || 0) % def.ticks + def.ticks) % def.ticks; ticks.forEach(function (tk, i) { var tx = X(def.ticks * i - sft + 2).toFixed(1); tk.setAttribute("x1", tx); tk.setAttribute("x2", tx); }); }
      if (band) { band.setAttribute("x1", X(l.A.t[0]).toFixed(1)); band.setAttribute("y1", l.A.t[1].toFixed(1)); band.setAttribute("x2", X(l.B.t[0]).toFixed(1)); band.setAttribute("y2", l.B.t[1].toFixed(1)); }
      dbs.forEach(function (d) { var t = l[d.k].t; d.e.setAttribute("x", (X(t[0]) - 4.5).toFixed(1)); d.e.setAttribute("y", (t[1] - 4.5).toFixed(1)); });
    }
    var h = { svg: svg, def: def, tl: tl, visible: true, t0: performance.now() };
    h.draw = function (t) { render(poseAt(tl, t)); };
    h.drawRest = function () { render(poseAt(tl, tl.rest)); };
    h.drawRest();
    return h;
  }

  /* ───────────── runtime (rAF loop, visibility, pause) ───────────── */
  var list = [], io = null, running = false;
  var P = { paused: false, create: create };
  function tick(now) {
    requestAnimationFrame(tick);
    if (P.paused) return;
    for (var i = 0; i < list.length; i++) { var f = list[i]; if (f.visible) f.draw(f.clock ? f.clock() : (now - f.t0) / 1000); }
  }
  P.prune = function () {
    list = list.filter(function (h) { if (h.host && h.host.isConnected) return true; if (io && h.host) io.unobserve(h.host); return false; });
  };
  P.mount = function (host, id, opts) {
    P.prune();
    var h = create(id, opts); if (!h) return null;
    h.host = host; host.appendChild(h.svg);
    h.visible = false;
    if ("IntersectionObserver" in window) {
      if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.__pf.visible = e.isIntersecting; }); }, { rootMargin: "120px" });
      host.__pf = h; io.observe(host);
    } else h.visible = true;
    list.push(h);
    if (P.paused) h.drawRest();
    if (!running) { running = true; requestAnimationFrame(tick); }
    return h;
  };
  P.setPaused = function (f) { P.paused = !!f; if (f) list.forEach(function (h) { h.drawRest(); }); };
  P.has = function (id) { return !!MOVES[id]; };

  /* ───────────── move library ───────────── */
  var MOVES = {
    /* ---- warm-up: dynamic ---- */
    leg_swings: {
      n: "Leg swings", view: "side", mode: "pp", dur: 1.7, hl: ["R"], props: [["wall", 166, 1]],
      base: { A: { ik: [158, 52], st: 1 }, B: [-30, -40], S: [0, 0, 90] },
      frames: [{ R: [-30, -30, 75] }, { R: [44, 40, 112] }]
    },
    arm_circles: {
      n: "Arm circles", view: "side", mode: "loop", dur: 2.6, hl: ["A", "B"], base: {},
      frames: [0, 90, 180, 270, 360].map(function (a) { return { A: [a, a], B: [a - 35, a - 35] }; })
    },
    walking_lunges: {
      n: "Walking lunges", view: "side", mode: "loop", dur: 6.4, restAt: 0.1667, ticks: 30, hl: ["R", "S"],
      base: { A: [-6, 14], B: [-2, 16], hx: 120 },
      /* hips stay put on screen; tx is how far the body has walked, so planted feet slide back with the floor.
         R (near leg) lunges first, then S, and the cycle repeats. */
      frames: [
        { tx: 0, hy: 96, R: { ik: [154, 133], bend: 1, ft: 62 }, S: { ik: [94, 126], bend: 1, ft: 42 } },
        { tx: 9, hy: 106, R: { ik: [145, 133], bend: 1, ft: 90 }, S: { ik: [86, 126], bend: 1, ft: 42 } },
        { tx: 33, hy: 82, R: { ik: [121, 133], bend: 1, ft: 90 }, S: { ik: [132, 113], bend: 1, ft: 30 } },
        { tx: 60, hy: 96, S: { ik: [154, 133], bend: 1, ft: 62 }, R: { ik: [94, 126], bend: 1, ft: 42 } },
        { tx: 69, hy: 106, S: { ik: [145, 133], bend: 1, ft: 90 }, R: { ik: [86, 126], bend: 1, ft: 42 } },
        { tx: 93, hy: 82, S: { ik: [121, 133], bend: 1, ft: 90 }, R: { ik: [132, 113], bend: 1, ft: 30 } },
        { tx: 120, hy: 96, R: { ik: [154, 133], bend: 1, ft: 62 }, S: { ik: [94, 126], bend: 1, ft: 42 } }
      ]
    },
    high_knees: {
      n: "High knees", view: "side", mode: "cycle", dur: 1.1, hl: ["R", "S"], base: { tor: 177, hy: 80 },
      frames: [
        { R: [88, -8, 60], S: [0, 0, 75], A: [-38, -8], B: [48, 100] },
        { R: [0, 0, 75], S: [0, 0, 75], A: [5, 46], B: [5, 46] },
        { R: [0, 0, 75], S: [88, -8, 60], A: [48, 100], B: [-38, -8] },
        { R: [0, 0, 75], S: [0, 0, 75], A: [5, 46], B: [5, 46] }
      ]
    },
    butt_kicks: {
      n: "Butt kicks", view: "side", mode: "cycle", dur: 1.1, hl: ["R", "S"], base: { tor: 178, hy: 80 },
      frames: [
        { R: [6, -145, -55], S: [0, 0, 80], A: [-38, -8], B: [45, 100] },
        { R: [0, 0, 80], S: [0, 0, 80], A: [4, 46], B: [4, 46] },
        { R: [0, 0, 80], S: [6, -145, -55], A: [45, 100], B: [-38, -8] },
        { R: [0, 0, 80], S: [0, 0, 80], A: [4, 46], B: [4, 46] }
      ]
    },
    /* ---- warm-up: shoulder mobility ---- */
    band_pull_aparts: {
      n: "Band pull-aparts", view: "front", mode: "pp", dur: 2.4, hold: 0.2, hl: ["Tu"], band: true, base: {},
      frames: [
        { A: { ik: [128, 59], bend: 1, st: 1 }, B: { ik: [112, 59], bend: -1, st: 1 } },
        { A: { ik: [175, 52], bend: 1, st: 1 }, B: { ik: [65, 52], bend: -1, st: 1 } }
      ]
    },
    wall_slides: {
      n: "Wall slides", view: "front", mode: "pp", dur: 3, hold: 0.15, hl: ["A", "B"], props: [["bgwall", 62, 178]], base: {},
      frames: [
        { A: [80, 175, 175], B: [-80, -175, -175] },
        { A: [152, 162, 162], B: [-152, -162, -162] }
      ]
    },
    shoulder_dislocates: {
      n: "Shoulder dislocates", view: "front", mode: "pp", dur: 3.2, hold: 0.05, hl: ["A", "B"], band: true, base: {},
      frames: [
        { A: { ik: [157, 90], st: 1 }, B: { ik: [83, 90], st: 1 } },
        { A: { ik: [157, 50], st: 1 }, B: { ik: [83, 50], st: 1 } },
        { A: { ik: [157, 8], st: 1 }, B: { ik: [83, 8], st: 1 } }
      ]
    },
    /* ---- warm-up: hip mobility ---- */
    hip_90_90: {
      n: "90/90 hip switches", view: "front", mode: "pp", dur: 3, hl: ["R", "S"], base: {
        hy: 128, A: { ik: [150, 130], st: 1 }, B: { ik: [90, 130], st: 1 }
      },
      frames: [
        { R: { pts: [[112, 114], [137, 131]] }, S: { pts: [[92, 122], [114, 132]] } },
        { R: { pts: [[136, 106], [148, 131]] }, S: { pts: [[104, 106], [92, 131]] } },
        { R: { pts: [[148, 122], [126, 132]] }, S: { pts: [[128, 114], [103, 131]] } }
      ]
    },
    deep_squat_hold: {
      n: "Deep squat hold", view: "side", mode: "pp", dur: 3.4, hold: 0.22, hl: ["R", "S"], base: {},
      frames: [
        { hx: 120, hy: 81, tor: 180, A: { ik: [122, 86], bend: -1 }, B: { ik: [118, 86], bend: -1 }, R: { ik: [124, 133], bend: 1 }, S: { ik: [116, 133], bend: 1 } },
        { hx: 108, hy: 117, tor: 158, hd: 150, A: { ik: [136, 90], bend: -1 }, B: { ik: [134, 92], bend: -1 }, R: { ik: [129, 133], bend: 1 }, S: { ik: [123, 133], bend: 1 } }
      ]
    },
    hip_circles: {
      n: "Hip circles", view: "front", mode: "loop", dur: 3.2, hl: ["Tl"], base: {
        hy: 81, A: { ik: [14, -2], rel: "hip", bend: 1 }, B: { ik: [-14, -2], rel: "hip", bend: -1 }
      },
      frames: [
        { hx: 120, tor: 180, R: { ik: [127, 133], st: 1 }, S: { ik: [113, 133], st: 1 } },
        { hx: 128, tor: 191, R: { ik: [127, 133], st: 1 }, S: { ik: [113, 133], st: 1 } },
        { hx: 120, tor: 180, R: { ik: [127, 133], st: 1 }, S: { ik: [113, 133], st: 1 } },
        { hx: 112, tor: 169, R: { ik: [127, 133], st: 1 }, S: { ik: [113, 133], st: 1 } },
        { hx: 120, tor: 180, R: { ik: [127, 133], st: 1 }, S: { ik: [113, 133], st: 1 } }
      ]
    },
    /* ---- warm-up: light activation ---- */
    glute_bridge: {
      n: "Glute bridge", view: "side", mode: "pp", dur: 2.6, hold: 0.2, hl: ["Rth", "Sth", "Tl"], props: [["mat"]],
      base: { tor: -90, hd: -90, A: [90, 90], B: [88, 88] },
      frames: [
        { hx: 111, hy: 129.5, R: { ik: [136, 133], bend: 1, ft: 90 }, S: { ik: [138, 133], bend: 1, ft: 90 } },
        { hx: 108.8, hy: 117.2, tor: -70, R: { ik: [136, 133], bend: 1, ft: 90 }, S: { ik: [138, 133], bend: 1, ft: 90 } }
      ]
    },
    dead_bug: {
      n: "Dead bug", view: "side", mode: "cycle", dur: 5, hl: ["Tl"], props: [["mat"]],
      base: { hx: 120, hy: 129.5, tor: -90, hd: -90 },
      frames: [
        { A: [180, 180], B: [176, 176], R: [180, 90, 90], S: [176, 92, 90] },
        { A: [263, 263], B: [176, 176], R: [180, 90, 90], S: [100, 100, 118] },
        { A: [180, 180], B: [176, 176], R: [180, 90, 90], S: [176, 92, 90] },
        { A: [180, 180], B: [263, 263], R: [100, 100, 118], S: [176, 92, 90] }
      ]
    },
    scap_pushups: {
      n: "Scapular push-ups", view: "side", mode: "pp", dur: 2.2, hl: ["Tu"], props: [["mat"]],
      base: {
        hx: 124, hy: 104.5, hd: 100, A: { ik: [155, 128], st: 1 }, B: { ik: [152, 128], st: 1 },
        R: { ik: [76, 124], bend: 1, ft: 22 }, S: { ik: [74, 124], bend: 1, ft: 22 }
      },
      frames: [{ tor: 108 }, { tor: 117 }]
    },
    /* ---- stretches ---- */
    doorway_chest: {
      n: "Doorway chest stretch", view: "front", mode: "pp", dur: 3.4, hold: 0.3, hl: ["A", "Tu"], props: [["jamb", 150]], base: {
        A: { pts: [[149, 48], [149, 31]] }, B: [-8, -8]
      },
      frames: [{ hx: 120, tor: 180, hd: 180 }, { hx: 125, tor: 184, hd: 192, B: [-14, -10] }]
    },
    cross_body: {
      n: "Cross-body arm stretch", view: "front", mode: "pp", dur: 3.2, hold: 0.3, hl: ["A"], base: {},
      frames: [
        { A: [6, 6], B: [-6, -6] },
        { A: [-93, -88], B: [-20, 164] }
      ]
    },
    childs_pose: {
      n: "Child's pose", view: "side", mode: "pp", dur: 3.6, hold: 0.3, hl: ["Tl", "Tu"], props: [["mat"]], base: {
        R: { ik: [96, 132], bend: 1, ft: -90 }, S: { ik: [93, 132], bend: 1, ft: -90 }
      },
      frames: [
        { hx: 120, hy: 104, tor: 180, A: [6, 12], B: [2, 8] },
        { hx: 97, hy: 116, tor: 80, hd: 90, A: [78, 78], B: [82, 82] }
      ]
    },
    cat_cow: {
      n: "Cat-cow", view: "side", mode: "pp", dur: 3.4, hl: ["Tl", "Tu"], props: [["mat"]], base: {
        hx: 110, hy: 104, R: { ik: [85, 133], bend: 1, ft: -90 }, S: { ik: [82, 133], bend: 1, ft: -90 },
        A: { ik: [146, 128], st: 1 }, B: { ik: [143, 128], st: 1 }
      },
      frames: [
        { tor: 100, tb: 30, hd: 128 },
        { tor: 125, tb: -55, hd: 52 }
      ]
    },
    overhead_tricep: {
      n: "Overhead tricep stretch", view: "front", mode: "pp", dur: 3.2, hold: 0.3, hl: ["A", "Tu"], base: {},
      frames: [
        { tor: 180, A: [6, 6], B: { ik: [107, 84], bend: -1 } },
        { tor: 189, A: [172, -42, -42], B: { ik: [128, 32], bend: -1 } }
      ]
    },
    wrist_stretch: {
      n: "Wrist stretch", view: "side", mode: "pp", dur: 3.2, hold: 0.3, hl: ["Afa", "Aha"], base: {},
      frames: [
        { A: [10, 14, 14], B: { ik: [118, 85], bend: -1 } },
        { A: [84, 84, 158], B: { ik: [152, 43], bend: -1 } }
      ]
    },
    bicep_wall: {
      n: "Bicep wall stretch", view: "side", mode: "pp", dur: 3.2, hold: 0.3, hl: ["A"], props: [["wall", 82, -1]], base: {
        A: { ik: [87, 50], st: 1 }, R: { ik: [125, 133], bend: 1, ft: 90 }, S: { ik: [118, 133], bend: 1, ft: 90 }
      },
      frames: [{ hx: 122, hy: 81.5, tor: 180, hd: 180, B: [4, 8] }, { hx: 119, hy: 81.5, tor: 175, hd: 168, B: [14, 30] }]
    },
    quad_standing: {
      n: "Standing quad stretch", view: "side", mode: "pp", dur: 3.2, hold: 0.3, hl: ["Rth"], props: [["wall", 168, 1]], base: {
        S: [0, 0, 90], B: { ik: [162, 52], st: 1 }
      },
      frames: [
        { R: [0, 0, 90], A: { ik: [122, 86], st: 1 } },
        { R: [5, -155, -150], A: { ik: [112, 84], st: 1 } }
      ]
    },
    couch_stretch: {
      n: "Couch stretch", view: "side", mode: "pp", dur: 3.4, hold: 0.3, hl: ["Sth"], props: [["wall", 100, -1], ["mat"]], base: {
        R: { ik: [149, 133], bend: 1, ft: 90 }, A: { ik: "R.knee", bend: -1 }, B: { ik: "R.knee", bend: -1 }
      },
      frames: [
        { hx: 110.4, hy: 104.2, tor: 158, S: [-5, -173, -173] },
        { hx: 121.5, hy: 107.5, tor: 180, S: [-30, -173, -173] }
      ]
    },
    toe_touch: {
      n: "Standing toe touch", view: "side", mode: "pp", dur: 3.6, hold: 0.3, hl: ["Rth", "Sth", "Tl"], base: {
        hy: 81.5, R: { ik: [124, 133], bend: 1, ft: 90 }, S: { ik: [121, 133], bend: 1, ft: 90 }
      },
      frames: [
        { hx: 120, tor: 180, tb: 0, hd: 180, A: [4, 8], B: [-4, 0] },
        { hx: 106, tor: 62, tb: 8, hd: 40, A: [-22, -22], B: [-18, -18] }
      ]
    },
    seated_fold: {
      n: "Seated forward fold", view: "side", mode: "pp", dur: 3.6, hold: 0.3, hl: ["Sth", "Rth", "Tl"], props: [["mat"]], base: {
        hx: 90, hy: 129.5, R: [90, 90, 150], S: [88, 88, 150]
      },
      frames: [
        { tor: 180, tb: 0, hd: 180, A: { ik: [118, 108], st: 1 }, B: { ik: [112, 108], st: 1 } },
        { tor: 125, tb: -35, hd: 100, A: { ik: [146, 122], st: 1 }, B: { ik: [143, 124], st: 1 } }
      ]
    },
    pigeon: {
      n: "Pigeon pose", view: "side", mode: "pp", dur: 3.6, hold: 0.3, hl: ["Rth", "Rsh"], props: [["mat"]], base: {
        hx: 118, hy: 128, R: { pts: [[146, 131], [130, 134]], ft: 90 }, S: { pts: [[91, 129], [66, 128]], ft: -90 }
      },
      frames: [
        { tor: 178, tb: 0, hd: 176, A: { ik: [148, 128], st: 1 }, B: { ik: [152, 128], st: 1 } },
        { tor: 100, tb: -20, hd: 92, A: { ik: [162, 129], st: 1 }, B: { ik: [166, 129], st: 1 } }
      ]
    },
    figure4: {
      n: "Figure-4 stretch", view: "side", mode: "pp", dur: 3.4, hold: 0.3, hl: ["Rth", "Rsh"], props: [["mat"]], base: {
        hx: 108, hy: 129.5, tor: -90, hd: -90
      },
      frames: [
        { A: { ik: [111, 129], st: 1 }, B: { ik: [109, 129], st: 1 }, R: [120, 50, 90], S: [118, 50, 90] },
        { A: { ik: [108, 106], st: 1 }, B: { ik: [106, 108], st: 1 }, S: [172, 75, 90], R: { ik: [111.8, 102.8], bend: 1, ft: 90 } }
      ]
    },
    wall_calf: {
      n: "Wall calf stretch", view: "side", mode: "pp", dur: 4.2, hold: 0.16, hl: ["Sth", "Ssh"], props: [["wall", 168, 1]], base: {
        A: { ik: [164.5, 54], st: 1, ha: 180 }, B: { ik: [164.5, 58], st: 1, ha: 180 }
      },
      frames: [
        { hx: 131, hy: 81.5, tor: 180, hd: 180, R: { ik: [138, 133], bend: 1, ft: 90 }, S: { ik: [131, 133], bend: 1, ft: 90 } },
        { hx: 112, hy: 87, tor: 152, hd: 150, R: { ik: [138, 133], bend: 1, ft: 90 }, S: { ik: [88, 133], bend: 1, ft: 90 } },
        { hx: 112, hy: 90, tor: 152, hd: 150, R: { ik: [138, 133], bend: 1, ft: 90 }, S: { ik: [88, 133], bend: 1, ft: 90 } }
      ]
    },
    step_drop: {
      n: "Step drop stretch", view: "side", mode: "pp", dur: 3.2, hold: 0.3, hl: ["Rsh", "Ssh"], gy: 122, gp: "toe", props: [["step", 121, 175, 14]], base: {
        hx: 116, A: [20, 40], B: [10, 30]
      },
      frames: [
        { R: [0, 0, 68], S: [-2, -2, 68] },
        { R: [0, 0, 114], S: [-2, -2, 114] }
      ]
    },
    /* ---- exercise diagrams (frames: START, END) ---- */
    db_side_raise: {
      n: "Dumbbell side raise", view: "front", hl: ["Aua", "Bua"], db: true, base: {},
      frames: [
        { A: [8, 10, 10], B: [-8, -10, -10] },
        { A: [88, 80, 80], B: [-88, -80, -80] }
      ]
    },
    machine_reverse_fly: {
      n: "Machine reverse fly", view: "front", hl: ["Aua", "Afa"], db: "A", props: [["pad", 100, 36, 40, 54], ["seat", 96, 98, 48, 7]], base: {
        hy: 98, B: [-4, -8],
        R: { pts: [[140, 102], [140, 132]], ft: 90 }, S: { pts: [[100, 102], [100, 132]], ft: -90 }
      },
      frames: [
        { A: [50, 78, 78, 0.45] },
        { A: [92, 90, 90, 1] }
      ]
    }
  };
  P.moves = MOVES;
  window.Poses = P;
})();
