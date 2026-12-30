/* 7-Day Gym · real-time 3D form demos.
   - an original athlete figure: a sculpted, skinned body on a solved skeleton, hands with thumbs, feet with toes
   - simple gym equipment
   - two-key movements played at the plan's tempo; one demo loop is 30 seconds = 900 frames at 30 fps
   - a small orbit viewer with a guided tour of the plan's form cues
   three.js is loaded on demand. If it, or WebGL, is unavailable the page keeps its photo demo. */
(function () {
  "use strict";
  var DEG = Math.PI / 180, T = null;
  /* three.js r159, the last release with a classic (non-module) build; tried in order */
  var SRC = (window.GYM3D_SRC ? [window.GYM3D_SRC] : []).concat([
    "three.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js",
    "https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js",
    "https://unpkg.com/three@0.159.0/build/three.min.js"
  ]);

  /* ───────── vectors and quaternions on plain arrays (the solver does not need three.js) ───────── */
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function norm(a) { var l = len(a); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; }
  function perp(a, n) { var d = dot(a, n); return [a[0] - d * n[0], a[1] - d * n[1], a[2] - d * n[2]]; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mixn(a, b, u) { return a + (b - a) * u; }
  function lerp(a, b, u) { return [mixn(a[0], b[0], u), mixn(a[1], b[1], u), mixn(a[2], b[2], u)]; }
  function slerp(a, b, u) {
    a = norm(a); b = norm(b);
    var c = clamp(dot(a, b), -1, 1), th = Math.acos(c);
    if (th < 1e-4) return a;
    var s = Math.sin(th);
    return add(mul(a, Math.sin((1 - u) * th) / s), mul(b, Math.sin(u * th) / s));
  }
  function qmul(a, b) {
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  }
  function qrot(q, v) {
    var x = v[0], y = v[1], z = v[2], qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    var ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
    return [ix * qw - iw * qx - iy * qz + iz * qy, iy * qw - iw * qy - iz * qx + ix * qz, iz * qw - iw * qz - ix * qy + iy * qx];
  }
  function qaxis(ax, ang) { var s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; }
  /* yaw about Y, then pitch about X (positive = lean forward, +Y toward +Z), then roll about Z */
  function qeuler(pitch, yaw, roll) { return qmul(qmul(qaxis([0, 1, 0], yaw), qaxis([1, 0, 0], pitch)), qaxis([0, 0, 1], roll)); }
  function qbasis(x, y, z) {
    var m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], tr = m00 + m11 + m22, S;
    if (tr > 0) { S = Math.sqrt(tr + 1) * 2; return [(m21 - m12) / S, (m02 - m20) / S, (m10 - m01) / S, 0.25 * S]; }
    if (m00 > m11 && m00 > m22) { S = Math.sqrt(1 + m00 - m11 - m22) * 2; return [0.25 * S, (m01 + m10) / S, (m02 + m20) / S, (m21 - m12) / S]; }
    if (m11 > m22) { S = Math.sqrt(1 + m11 - m00 - m22) * 2; return [(m01 + m10) / S, 0.25 * S, (m12 + m21) / S, (m02 - m20) / S]; }
    S = Math.sqrt(1 + m22 - m00 - m11) * 2; return [(m02 + m20) / S, (m12 + m21) / S, 0.25 * S, (m10 - m01) / S];
  }
  /* frame whose +Y is y and whose +Z is as close to zHint as it can be */
  function qYZ(y, zHint) {
    y = norm(y);
    var z = perp(zHint, y);
    if (len(z) < 1e-4) z = perp([0, 0, 1], y);
    if (len(z) < 1e-4) z = perp([1, 0, 0], y);
    z = norm(z);
    return qbasis(cross(y, z), y, z);
  }
  function qZY(z, yHint) {
    z = norm(z);
    var y = perp(yHint, z);
    if (len(y) < 1e-4) y = perp([0, 1, 0], z);
    if (len(y) < 1e-4) y = perp([0, 0, 1], z);
    y = norm(y);
    return qbasis(cross(y, z), y, z);
  }
  function ease(x) { return 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1)); }
  function extend(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

  /* ───────── skeleton ───────── */
  var B = { hipW: 0.095, lumY: 0.10, lumZ: -0.015, abd: 0.17, thx: 0.275, neckZ: -0.012, neck: 0.085, shW: 0.205, shY: 0.225, ua: 0.30, fa: 0.265, th: 0.44, sh: 0.43, ankle: 0.08 };
  /* fingers: x toward the thumb side, y along the hand; lengths of the three phalanges */
  var FING = [
    { x: 0.030, y: 0.094, L: [0.040, 0.024, 0.020], r: 0.0088 },
    { x: 0.010, y: 0.097, L: [0.044, 0.027, 0.021], r: 0.0090 },
    { x: -0.010, y: 0.093, L: [0.041, 0.025, 0.021], r: 0.0086 },
    { x: -0.029, y: 0.085, L: [0.032, 0.019, 0.018], r: 0.0078 }
  ];
  var THUMB = { x: 0.036, y: 0.022, z: 0.010, L: [0.040, 0.032, 0.026], r: 0.0105 };
  var GRIP = { y: 0.078, z: 0.031, r: 0.0145 };

  function ik2(a, c, l1, l2, pole) {
    var d = sub(c, a), Dd = len(d), mx = (l1 + l2) * 0.9995, mn = Math.abs(l1 - l2) + 1e-4;
    var Dc = Math.min(mx, Math.max(mn, Dd)), ax = Dd > 1e-6 ? mul(d, 1 / Dd) : [0, -1, 0];
    var cosA = clamp((l1 * l1 + Dc * Dc - l2 * l2) / (2 * l1 * Dc), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    var b = perp(pole, ax);
    if (len(b) < 1e-4) b = perp([0, 0, 1], ax);
    b = norm(b);
    return { mid: add(a, add(mul(ax, l1 * cosA), mul(b, l1 * sinA))), end: add(a, mul(ax, Dc)), short: Dd - Dc };
  }
  /* a chain of phalanges hugging a handle of radius R centred at (cy, cz) in the hand's y-z plane.
     sgn +1 wraps like the fingers (from +y round to +z), -1 like the thumb. Returns absolute angles. */
  function hug(py, pz, L, cy, cz, R, sgn) {
    var out = [];
    for (var k = 0; k < L.length; k++) {
      var dy = cy - py, dz = cz - pz, Dd = Math.sqrt(dy * dy + dz * dz), toC = Math.atan2(dz, dy), l = L[k];
      var c = (Dd * Dd + l * l - R * R) / (2 * Dd * l);
      var touch = c >= 1 ? 0 : c <= -1 ? Math.PI : Math.acos(c);
      var tan = Dd > R ? Math.asin(R / Dd) : Math.PI / 2;
      var a = toC - sgn * (Dd > R * 1.001 ? Math.max(touch, tan) : touch);
      out.push(a); py += Math.cos(a) * l; pz += Math.sin(a) * l;
    }
    return out;
  }
  function rel(abs) {
    var out = [], prev = 0;
    for (var i = 0; i < abs.length; i++) { var d = abs[i] - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; out.push(d); prev = abs[i]; }
    return out;
  }
  function fingerPose(A) {
    var g = A.grip, f = [], i, c = A.curl == null ? 0.25 : A.curl;
    if (g) {
      for (i = 0; i < 4; i++) f.push(rel(hug(FING[i].y, 0.006, FING[i].L, g.y, g.z, g.r + FING[i].r + 0.0008, 1)));
      return { f: f, t: rel(hug(THUMB.y, THUMB.z, THUMB.L, g.y, g.z, g.r + THUMB.r + 0.0008, -1)), yaw: 6 * DEG, spread: 0 };
    }
    for (i = 0; i < 4; i++) f.push([c * 80 * DEG + 0.04, c * 95 * DEG + 0.05, c * 60 * DEG + 0.03]);
    return { f: f, t: [c * 30 * DEG + 0.1, c * 35 * DEG + 0.08, c * 40 * DEG + 0.05], yaw: mixn(42, 14, c) * DEG, spread: (1 - c) * (A.spread == null ? 0.5 : A.spread) };
  }

  function solve(P) {
    var K = { J: {} }, J = K.J, r = (P.root && P.root.r) || [0, 0, 0];
    var qP = qeuler(r[0] * DEG, r[1] * DEG, r[2] * DEG), pP = P.root.p;
    function sp(q, a) { a = a || [0, 0, 0]; return qmul(q, qeuler(a[0] * DEG, a[2] * DEG, a[1] * DEG)); }   // [flex, side, twist]
    var pL = add(pP, qrot(qP, [0, B.lumY, B.lumZ])), qA = sp(qP, P.lumbar);
    var pT = add(pL, qrot(qA, [0, B.abd, 0])), qT = sp(qA, P.thorax);
    var pN = add(pT, qrot(qT, [0, B.thx, B.neckZ])), qN = sp(qT, P.neck);
    var pH = add(pN, qrot(qN, [0, B.neck, 0])), qH = sp(qN, P.head);
    K.pelvis = { p: pP, q: qP }; K.abdomen = { p: pL, q: qA }; K.thorax = { p: pT, q: qT }; K.neck = { p: pN, q: qN }; K.head = { p: pH, q: qH };
    J.hips = pP; J.chest = add(pT, qrot(qT, [0, 0.17, 0.13])); J.back = add(pT, qrot(qT, [0, 0.15, -0.13])); J.head = add(pH, qrot(qH, [0, 0.12, 0]));
    J.belly = add(pL, qrot(qA, [0, 0.07, 0.11])); J.lowback = add(pL, qrot(qA, [0, 0.05, -0.11]));

    [1, -1].forEach(function (s) {
      var n = s > 0 ? "L" : "R";
      /* arm */
      var so = P["sh" + n] || P.sh || [0, 0];
      var S = add(pT, qrot(qT, [s * (B.shW - Math.abs(so[0]) * 0.3), B.shY + so[1], so[0]]));
      var own = P["arm" + n], A = own || P.arms, mx = (!own && s < 0) ? -1 : 1;
      function M(v) { return [v[0] * mx, v[1], v[2]]; }
      var E, W, u, f, bend, Yh = null, Zh = null, gq = A.grip || GRIP, grip = A.flat ? null : (A.grip || (A.g ? GRIP : null));
      if (A.dir) {                                                   // forward kinematics in the chest's frame (x = outward)
        u = norm(qrot(qT, [A.dir[0] * s, A.dir[1], A.dir[2]]));
        bend = norm(perp(qrot(qT, [A.bend[0] * s, A.bend[1], A.bend[2]]), u));
        var th = (A.el || 0) * DEG;
        f = add(mul(u, Math.cos(th)), mul(bend, Math.sin(th)));
        E = add(S, mul(u, B.ua)); W = add(E, mul(f, B.fa));
      } else {                                                       // inverse kinematics to a grip point or a wrist position
        var pole = M(A.pole || [0.3, -1, -0.3]);
        if (A.g) {
          Yh = norm(M(A.fwd)); Zh = norm(perp(M(A.pn), Yh));
          W = sub(sub(M(A.g), mul(Yh, gq.y)), mul(Zh, gq.z));
        } else W = M(A.w);
        var ra = ik2(S, W, B.ua, B.fa, pole);
        E = ra.mid; W = ra.end;
        u = norm(sub(E, S)); f = norm(sub(W, E));
        bend = perp(f, u);
        if (len(bend) < 0.03) bend = perp(mul(pole, -1), u);
        bend = norm(bend);
      }
      if (!Yh) {                                                     // the hand continues the forearm
        var cs = dot(f, u), sn = dot(f, bend), c = add(mul(u, -sn), mul(bend, cs)), h = mul(cross(u, bend), s);
        var pr = (A.pron == null ? 90 : A.pron) * DEG;               // 0 palm to the flexed side, 90 thumb to it, 180 back of the hand to it
        Zh = norm(add(mul(c, Math.cos(pr)), mul(h, Math.sin(pr))));
        Yh = f;
        if (A.wrist) {                                               // wrist flexion (+ toward the palm)
          var wa = A.wrist * DEG, y2 = add(mul(Yh, Math.cos(wa)), mul(Zh, Math.sin(wa))), z2 = add(mul(Zh, Math.cos(wa)), mul(Yh, -Math.sin(wa)));
          Yh = y2; Zh = z2;
        }
      }
      var Xh = cross(Yh, Zh), gp = gq;
      K["uarm" + n] = { p: S, q: qYZ(u, bend) };
      K["farm" + n] = { p: E, q: qYZ(f, A.fz ? M(A.fz) : Zh) };
      K["hand" + n] = { p: W, q: qbasis(Xh, Yh, Zh) };
      K["fing" + n] = fingerPose(extend(A, { grip: grip }));
      K["grip" + n] = { p: add(add(W, mul(Yh, gp.y)), mul(Zh, gp.z)), x: Xh, y: Yh, z: Zh };
      J["shoulder" + n] = S; J["elbow" + n] = E; J["wrist" + n] = W; J["grip" + n] = K["grip" + n].p;

      /* leg */
      var Hp = add(pP, qrot(qP, [s * B.hipW, 0, 0]));
      var ownL = P["leg" + n], Lg = ownL || P.legs, lx = (!ownL && s < 0) ? -1 : 1;
      function Mx(v) { return [v[0] * lx, v[1], v[2]]; }
      var yaw = (Lg.yaw || 0) * DEG, pit = (Lg.pitch || 0) * DEG;   // toes out, toes down
      var fz = Lg.fdir ? norm(Mx(Lg.fdir)) : [s * Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), Math.cos(yaw) * Math.cos(pit)];
      var fy = Lg.up ? Mx(Lg.up) : [0, 1, 0];
      var An = Lg.a ? Mx(Lg.a) : [Lg.f[0] * lx, B.ankle, Lg.f[1]];
      var kp = Mx(Lg.pole || [0.2, 0.1, 1]);
      var rl = ik2(Hp, An, B.th, B.sh, kp), Kn = rl.mid;
      An = rl.end;
      var ty = norm(sub(Kn, Hp)), sy = norm(sub(An, Kn)), kf = perp(sub(Kn, mul(add(Hp, An), 0.5)), ty);
      if (len(kf) < 0.02) kf = perp(kp, ty);
      kf = norm(kf);
      K["thigh" + n] = { p: Hp, q: qYZ(ty, kf) };
      K["shin" + n] = { p: Kn, q: qYZ(sy, add(kf, mul(fz, 0.6))) };
      K["foot" + n] = { p: An, q: qZY(fz, fy) };
      K["toe" + n] = (Lg.toe || 0) * DEG;
      J["hip" + n] = Hp; J["knee" + n] = Kn; J["ankle" + n] = An;
      J["foot" + n] = add(An, qrot(K["foot" + n].q, [0, -0.06, 0.10]));
    });
    J.feet = mul(add(J.footL, J.footR), 0.5); J.hands = mul(add(J.gripL, J.gripR), 0.5);
    return K;
  }

  /* blend two pose specs. Directions turn along an arc; everything else moves in a straight line. */
  var DIRS = { dir: 1, bend: 1, fwd: 1, pn: 1, pole: 1, fdir: 1, up: 1 };
  function mixPose(a, b, u) {
    var o = {}, k;
    for (k in a) {
      var x = a[k], y = b[k];
      if (y === undefined) o[k] = x;
      else if (typeof x === "number") o[k] = mixn(x, y, u);
      else if (Array.isArray(x)) o[k] = DIRS[k] ? slerp(x, y, u) : x.map(function (v, i) { return mixn(v, y[i], u); });
      else if (x && typeof x === "object") o[k] = mixPose(x, y, u);
      else o[k] = u < 0.5 ? x : y;
    }
    return o;
  }

  /* how far a full breath swells the belly and the ribs (share of their depth), and how deep the back lies behind the spine */
  var AIR = { belly: 0.17, chest: 0.075, back: 0.10 };

  /* the pose of a move at u (0 = start, 1 = end): a straight blend of its two poses, unless the move draws its own path with at(u) */
  function poseAt(d, u) { return d.at ? d.at(u) : mixPose(d.k0, d.k1, u); }

  /* ───────── three.js: loading, materials, geometry ───────── */
  var loading = null, FIGSRC = window.GYM3D_FIG_SRC || "gym3d-fig.js";
  function script(src, ms) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"), done = false;
      function fin(ok) { if (done) return; done = true; clearTimeout(to); if (ok) res(s); else { s.remove(); rej(new Error("failed " + src)); } }
      var to = setTimeout(function () { fin(false); }, ms);
      s.src = src; s.async = true; s.onload = function () { fin(true); }; s.onerror = function () { fin(false); };
      document.head.appendChild(s);
    });
  }
  function load() {
    if (loading) return loading;
    var lib = new Promise(function (res, rej) {
      if (window.THREE && window.THREE.WebGLRenderer) { T = window.THREE; STAT.src = "page"; res(T); return; }
      var i = 0;
      (function next() {
        if (i >= SRC.length) { rej(new Error("3D library unavailable")); return; }
        var src = SRC[i++];
        script(src, 9000).then(function () {
          if (window.THREE && window.THREE.WebGLRenderer) { T = window.THREE; STAT.src = (/^https?:\/\/([^\/]+)/.exec(src) || [0, "local"])[1]; res(T); } else next();
        }, next);
      })();
    });
    var fig = window.GYM3D_FIG ? Promise.resolve() : script(FIGSRC, 20000).then(function () { if (!window.GYM3D_FIG) throw new Error("figure data unavailable"); });
    loading = Promise.all([lib, fig]).then(function () { return T; });
    return loading;
  }
  /* ask the browser once, not once per demo: every probe holds one of its few WebGL contexts, and too many makes it
     drop the real renderer. Ask again only if the renderer was lost, so a dead GPU still falls back to software drawing. */
  var glOK = null;
  function webglOK() {
    if (/[?&]soft=1/.test(location.search)) return false;
    if (glOK !== null && !(GLR && GLR.lost)) return glOK;
    try { var c = document.createElement("canvas"); glOK = !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { glOK = false; }
    return glOK;
  }

  var GEO = {}, MAT = null;
  function geo(key, make) { return GEO[key] || (GEO[key] = make()); }
  function mats() {
    if (MAT) return MAT;
    function m(c, rough, metal) { return new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal || 0 }); }
    MAT = { skin: m(SKIN, 0.58), cloth: m(CLOTH, 0.74), band: m(0x34343b, 0.6), shoe: m(0x26262b, 0.55), sole: m(0xe6e6ea, 0.7), hair: m(0x1d1512, 0.9), eye: m(0x15100d, 0.4), sock: m(0x3a3a41, 0.9),
      pad: m(0x2a2a2f, 0.55), wood: m(0xc29a6b, 0.72), pillow: m(0xe9e9ee, 0.92), frame: m(0x9ba1a9, 0.42, 0.35), steel: m(0xcfd3d9, 0.3, 0.55), plate: m(0x1c1c20, 0.7), rubber: m(0x26262a, 0.9), mat: m(0x3a3a40, 0.9), stack: m(0x55595f, 0.5, 0.3) };
    return MAT;
  }
  function mesh(parent, g, material, pos, scale, rot) {
    var o = new T.Mesh(g, material);
    if (pos) o.position.set(pos[0], pos[1], pos[2]);
    if (scale) o.scale.set(scale[0], scale[1], scale[2]);
    if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
    o.castShadow = true; o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  function gSphere() { return geo("s", function () { return new T.SphereGeometry(1, 28, 20); }); }
  function gCap(r, l, seg) { return geo("c" + r + "|" + l + "|" + (seg || 16), function () { return new T.CapsuleGeometry(r, l, 6, seg || 16); }); }
  function gCyl(rt, rb, h, seg) { return geo("y" + rt + "|" + rb + "|" + h + "|" + (seg || 20), function () { return new T.CylinderGeometry(rt, rb, h, seg || 20); }); }
  function gBox(w, h, d) { return geo("b" + w + "|" + h + "|" + d, function () { return new T.BoxGeometry(w, h, d); }); }
  /* a padded slab: w across (x), t thick (y), l long (z), centred */
  function gPad(w, t, l, r) {
    return geo("p" + w + "|" + t + "|" + l + "|" + r, function () {
      var s = new T.Shape(), x = w / 2 - r, y = t / 2 - r;
      s.moveTo(-x, -t / 2 + r - r); s.absarc(x, -y, r, -Math.PI / 2, 0, false); s.absarc(x, y, r, 0, Math.PI / 2, false); s.absarc(-x, y, r, Math.PI / 2, Math.PI, false); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI, false);
      var g = new T.ExtrudeGeometry(s, { depth: l - 2 * r, bevelEnabled: true, bevelSize: r * 0.9, bevelThickness: r, bevelSegments: 3, curveSegments: 6 });
      g.translate(0, 0, -(l - 2 * r) / 2);
      return g;
    });
  }

  var CLOTH = 0x232329, SKIN = 0xc68a62, HAIR = 0x1b1411;

  /* ───────── the athlete's meshes ─────────
     gym3d-fig.js holds the body and the head, sculpted offline as distance fields in the solver's rest pose:
     positions (16 bit), normals, four bone weights, and per vertex the muscle it belongs to and its ambient occlusion. */
  function unpack(B, off) {
    var bin = atob(B.b64), n = B.n, m = B.m, u8 = new Uint8Array(bin.length), i, k, o = 0;
    for (i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    function take(Ty, count) { var len = count * Ty.BYTES_PER_ELEMENT, a = new Ty(u8.buffer.slice(o, o + len)); o += len; return a; }
    var qp = take(Uint16Array, n * 3), qn = take(Int8Array, n * 3), si = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4), mu = take(Uint8Array, n), mw = take(Uint8Array, n), ao = take(Uint8Array, n), ix = take(Uint16Array, m * 3);
    var pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), w = new Float32Array(n * 4), info = new Uint8Array(n * 4), lo = B.lo, hi = B.hi;
    off = off || [0, 0, 0];
    for (i = 0; i < n; i++) {
      for (k = 0; k < 3; k++) { pos[i * 3 + k] = lo[k] + qp[i * 3 + k] / 65535 * (hi[k] - lo[k]) - off[k]; nrm[i * 3 + k] = qn[i * 3 + k] / 127; }
      var sum = sw[i * 4] + sw[i * 4 + 1] + sw[i * 4 + 2] + sw[i * 4 + 3] || 1;
      for (k = 0; k < 4; k++) w[i * 4 + k] = sw[i * 4 + k] / sum;
      info[i * 4] = mu[i]; info[i * 4 + 1] = mw[i]; info[i * 4 + 2] = ao[i];
    }
    var g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nrm, 3));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(w, 4));
    g.setAttribute("aInfo", new T.BufferAttribute(info, 4, false));
    g.setIndex(new T.BufferAttribute(ix, 1));
    g.computeBoundingSphere();
    return g;
  }
  function figGeo() {
    return geo("fig", function () {
      var F = window.GYM3D_FIG, hp = F.body.rest.head.p;
      return { body: unpack(F.body), head: unpack(F.head, hp), headOff: hp };
    });
  }
  /* The clothes, hair and beard are painted per pixel from the rest-pose position, so their edges stay crisp at any zoom.
     These masks mirror the ones the sculpting scripts used for the cloth's thickness. */
  function glslF(v) { return (Math.round(v * 1e5) / 1e5).toFixed(5); }
  function paintGLSL(kind) {
    var F = window.GYM3D_FIG, th = F.body.rest.thighL, tu = qrot(th.q, [0, 1, 0]);
    var common = "uniform vec3 uSkin; uniform vec3 uDark; uniform vec3 uHeatCol; uniform vec3 uHoldCol; uniform float uBlink; uniform vec3 uOff; varying vec3 vRest; varying vec3 vInfo;\n" +
      "float g3sm(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }\n" +
      "float g3aa(float m) { float w = max(fwidth(m), 0.0003); return smoothstep(-w, w, m); }\n";
    if (kind === "body") return common +
      "vec4 g3paint(vec3 p) {\n" +
      "  float X = abs(p.x), Y = p.y, Z = p.z, t = g3sm(-0.045, 0.0, Z);\n" +
      "  float ex = X / (0.076 + 0.004 * t), ey = (Y - 1.505) / (0.062 + 0.043 * t);\n" +
      "  float neck = (sqrt(ex * ex + ey * ey) - 1.0) * 0.08;\n" +
      "  float edge = 0.132 + 0.083 * g3sm(1.450, 1.305, Y);\n" +
      "  float arm = Y > 1.265 ? edge - X : 1.0;\n" +
      "  float tank = min(min(neck, arm), min(0.215 - X, min(Y - 0.96, 1.56 - Y)));\n" +
      "  float along = dot(vec3(X, Y, Z) - vec3(" + th.p.map(glslF).join(", ") + "), vec3(" + tu.map(glslF).join(", ") + "));\n" +
      "  float shorts = min(min(1.050 - Y, 0.222 - along), 0.26 - X);\n" +
      "  float c = g3aa(max(tank, shorts));\n" +
      "  float band = g3aa(min(min(1.050 - Y, Y - 1.024), shorts)) * 0.09;\n" +
      "  return vec4(mix(uSkin, uDark + band, c), c);\n" +
      "}\n";
    return common +
      "float g3hl(float z) {\n" +
      "  if (z < -0.040) return mix(1.650, 1.690, clamp((z + 0.080) / 0.040, 0.0, 1.0));\n" +
      "  if (z < 0.0) return mix(1.690, 1.722, (z + 0.040) / 0.040);\n" +
      "  if (z < 0.040) return mix(1.722, 1.742, z / 0.040);\n" +
      "  return mix(1.742, 1.752, clamp((z - 0.040) / 0.026, 0.0, 1.0));\n" +
      "}\n" +
      "float g3bl(float z) {\n" +
      "  if (z < 0.012) return mix(1.722, 1.684, clamp((z + 0.016) / 0.028, 0.0, 1.0));\n" +
      "  if (z < 0.035) return mix(1.684, 1.656, (z - 0.012) / 0.023);\n" +
      "  if (z < 0.060) return mix(1.656, 1.647, (z - 0.035) / 0.025);\n" +
      "  return mix(1.647, 1.653, clamp((z - 0.060) / 0.025, 0.0, 1.0));\n" +
      "}\n" +
      "vec4 g3paint(vec3 p) {\n" +
      "  float X = abs(p.x), Y = p.y, Z = p.z;\n" +
      "  float wob = 0.0016 * sin(X * 330.0 + Z * 190.0) * sin(Z * 260.0 - Y * 140.0);\n" +
      "  float hair = g3sm(-0.002, 0.014, Y - g3hl(Z) + wob);\n" +
      "  float lx = X / 0.018, ly = (Y - 1.640) / 0.0056;\n" +
      "  float lips = Z > 0.07 ? g3aa((1.0 - lx * lx - ly * ly) * 0.005) : 0.0;\n" +
      "  float beard = g3sm(-0.002, 0.011, g3bl(Z) - Y + wob) * g3sm(-0.030, -0.016, Z) * 0.92 * (1.0 - lips);\n" +
      "  float brow = Z > 0.06 ? g3aa(min(0.0027 - abs(Y - (1.7125 - 0.07 * abs(X - 0.03))), min(X - 0.012, 0.052 - X))) * 0.88 : 0.0;\n" +
      "  float ex = (X - 0.031) / 0.0088, ey = (Y - 1.694) / 0.0050;\n" +
      "  float eye = Z > 0.06 ? g3aa((1.0 - ex * ex - ey * ey) * 0.004) : 0.0;\n" +
      "  vec3 col = mix(uSkin, uSkin * vec3(0.86, 0.70, 0.68), lips);\n" +
      "  float dark = max(hair, max(beard, brow));\n" +
      "  float strand = 0.86 + 0.14 * sin((Y + Z * 0.55) * 1500.0 + sin(X * 260.0) * 2.2);\n" +
      "  col = mix(col, uDark * strand, dark);\n" +
      "  return vec4(mix(col, vec3(0.012, 0.009, 0.008), eye * (1.0 - uBlink)), dark);\n" +
      "}\n";
  }
  function paintMat(kind, U) {
    var m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: kind === "body" ? 0.66 : 0.6, metalness: 0 });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uSkin = U.uSkin; sh.uniforms.uDark = kind === "body" ? U.uCloth : U.uHair; sh.uniforms.uHeatCol = U.uHeatCol; sh.uniforms.uHoldCol = U.uHoldCol; sh.uniforms.uBlink = U.uBlink; sh.uniforms.uHeat = U.uHeat; sh.uniforms.uHold = U.uHold; sh.uniforms.uSide = U.uSide;
      sh.uniforms.uOff = { value: kind === "body" ? new T.Vector3() : new T.Vector3().fromArray(figGeo().headOff) };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 aInfo; uniform float uHeat[16]; uniform float uHold[16]; uniform float uSide; uniform vec3 uOff; varying vec3 vRest; varying vec3 vInfo;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position + uOff; int g3i = int(aInfo.x + 0.5); vInfo = vec3(uHeat[g3i] * aInfo.y / 255.0, aInfo.z / 255.0, uHold[g3i] * aInfo.y / 255.0); if (uSide != 0.0) vInfo.x *= smoothstep(-0.015, 0.03, vRest.x * uSide);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\n" + paintGLSL(kind))
        .replace("#include <color_fragment>", "#include <color_fragment>\nvec4 g3p = g3paint(vRest); vec3 g3c = mix(g3p.rgb, g3p.rgb * vec3(1.04, 0.80, 0.76), (1.0 - vInfo.y) * 0.55 * (1.0 - g3p.a)); g3c = mix(g3c, uHeatCol, vInfo.x * 0.66); g3c = mix(g3c, uHoldCol, vInfo.z * 0.58); diffuseColor.rgb = g3c * (0.32 + 0.68 * vInfo.y);")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.82, g3p.a);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHeatCol * vInfo.x * 0.34 + uHoldCol * vInfo.z * 0.22; { float g3f = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6); totalEmissiveRadiance += vec3(0.95, 0.42, 0.28) * g3f * 0.20 * (1.0 - g3p.a) * (1.0 - vInfo.x - vInfo.z); }");
    };
    m.customProgramCacheKey = function () { return "g3paint-" + kind; };
    return m;
  }

  /* ───────── the athlete ───────── */
  function Figure() {
    var M = mats(), root = new T.Group(), parts = {}, self = this, S = gSphere(), F = window.GYM3D_FIG, G = figGeo();
    var U = { uSkin: { value: new T.Color(SKIN) }, uCloth: { value: new T.Color(CLOTH) }, uHair: { value: new T.Color(HAIR) }, uHeatCol: { value: new T.Color(0xff7a14) }, uHoldCol: { value: new T.Color(0x1f8fff) }, uBlink: { value: 0 }, uHeat: { value: new Float32Array(16) }, uHold: { value: new Float32Array(16) }, uSide: { value: 0 } };   // uSide: 1 = only the left side lights up, -1 = only the right
    function part(name) { var g = new T.Group(); parts[name] = g; root.add(g); return g; }
    function ell(p, mat, c, s, rot) { return mesh(p, S, mat, c, s, rot); }

    /* body: one skinned mesh; every bone is set straight from the solver, so the bones sit side by side under the root */
    var bones = F.body.bones.map(function (name) {
      var b = new T.Bone(), r = F.body.rest[name];
      b.name = name; b.position.set(r.p[0], r.p[1], r.p[2]); b.quaternion.set(r.q[0], r.q[1], r.q[2], r.q[3]);
      root.add(b); return b;
    });
    root.updateMatrixWorld(true);
    var body = new T.SkinnedMesh(G.body, paintMat("body", U));
    body.userData.swKind = "body"; body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false;
    root.add(body); body.bind(new T.Skeleton(bones));

    var hd = part("head");
    mesh(hd, G.head, paintMat("head", U)).userData.swKind = "head"; this.U = U;

    function arm(s) {
      var n = s > 0 ? "L" : "R", ts = -s;
      var hn = part("hand" + n), fj = [];
      ell(hn, M.skin, [0, 0.05, 0.002], [0.043, 0.051, 0.017]);
      ell(hn, M.skin, [ts * 0.026, 0.032, 0.009], [0.021, 0.03, 0.016]);
      ell(hn, M.skin, [0, 0.004, 0], [0.027, 0.02, 0.021]);
      FING.forEach(function (Fg) {
        var j = [], parent = hn, y = Fg.y, x = ts * Fg.x, z = 0.006;
        for (var k = 0; k < 3; k++) {
          var g = new T.Group(); g.position.set(x, y, z); parent.add(g);
          mesh(g, gCap(Fg.r, Fg.L[k], 8), M.skin, [0, Fg.L[k] / 2, 0]);
          j.push(g); parent = g; x = 0; y = Fg.L[k]; z = 0;
        }
        fj.push(j);
      });
      var tb = new T.Group(); tb.position.set(ts * THUMB.x, THUMB.y, THUMB.z); hn.add(tb);
      var tj = [], tp = tb, ty = 0;
      for (var k = 0; k < 3; k++) {
        var g = new T.Group(); g.position.set(0, ty, 0); tp.add(g);
        mesh(g, gCap(THUMB.r, THUMB.L[k], 8), M.skin, [0, THUMB.L[k] / 2, 0]);
        tj.push(g); tp = g; ty = THUMB.L[k];
      }
      hn.userData = { f: fj, tb: tb, t: tj, ts: ts };
    }
    function leg(s) {
      var n = s > 0 ? "L" : "R";
      var sh = part("shin" + n);
      mesh(sh, gCyl(0.037, 0.041, 0.075), M.sock, [0, 0.388, 0]);
      ell(sh, M.sock, [0, 0.43, 0], [0.037, 0.037, 0.038]);
      var ft = part("foot" + n);
      mesh(ft, gCap(0.046, 0.1), M.shoe, [0, -0.034, 0.026], [1, 0.9, 1], [Math.PI / 2, 0, 0]);
      ell(ft, M.shoe, [0, -0.008, -0.02], [0.042, 0.05, 0.054]);
      mesh(ft, gCap(0.049, 0.1), M.sole, [0, -0.068, 0.026], [1, 1, 0.24], [Math.PI / 2, 0, 0]);
      var toe = new T.Group(); toe.position.set(0, -0.052, 0.118); ft.add(toe);
      ell(toe, M.shoe, [0, 0.008, 0.032], [0.046, 0.034, 0.05]);
      ell(toe, M.sole, [0, -0.018, 0.032], [0.048, 0.011, 0.052]);
      ft.userData.toe = toe;
    }
    arm(1); arm(-1); leg(1); leg(-1);

    this.root = root; this.parts = parts;
    this.apply = function (K) {
      var i, k, o;
      for (i = 0; i < bones.length; i++) { k = K[bones[i].name]; o = bones[i]; o.position.set(k.p[0], k.p[1], k.p[2]); o.quaternion.set(k.q[0], k.q[1], k.q[2], k.q[3]); }
      for (var name in parts) { k = K[name]; o = parts[name]; if (k) { o.position.set(k.p[0], k.p[1], k.p[2]); o.quaternion.set(k.q[0], k.q[1], k.q[2], k.q[3]); } }
      ["L", "R"].forEach(function (n) {
        var ud = parts["hand" + n].userData, fp = K["fing" + n];
        for (var a = 0; a < 4; a++) {
          for (var j = 0; j < 3; j++) ud.f[a][j].rotation.x = fp.f[a][j];
          ud.f[a][0].rotation.z = -ud.ts * (1.5 - a) * 0.09 * fp.spread;
        }
        ud.tb.rotation.z = -ud.ts * fp.yaw;
        for (var b = 0; b < 3; b++) ud.t[b].rotation.x = fp.t[b];
        parts["foot" + n].userData.toe.rotation.x = -K["toe" + n];
      });
    };
    /* muscle roles: moving (primary), assisting (secondary), holding (isometric stabilisers) */
    var RL = { p: [], s: [], h: [], on: true };
    this.heat = function (prim, sec, color, on, hold) {
      var names = F.body.mus, ix = function (k) { return names.indexOf(k); }, ok = function (i) { return i > 0; };
      RL.p = (prim || []).map(ix).filter(ok);
      RL.s = (sec || []).map(ix).filter(ok).filter(function (i) { return RL.p.indexOf(i) < 0; });
      RL.h = (hold || []).map(ix).filter(ok).filter(function (i) { return RL.p.indexOf(i) < 0; });
      RL.s = RL.s.filter(function (i) { return RL.h.indexOf(i) < 0; });
      RL.on = !!on; this.R = RL; this.pulse(1, 1);
    };
    /* a: how hard the moving muscles work right now (0..1); b: how hard the holders brace */
    this.pulse = function (a, b) {
      var h = U.uHeat.value, g = U.uHold.value, i;
      for (i = 0; i < 16; i++) { h[i] = 0; g[i] = 0; }
      if (!RL.on) return;
      RL.s.forEach(function (j) { h[j] = 0.2 + 0.32 * a; });
      RL.p.forEach(function (j) { h[j] = 0.34 + 0.66 * a; });
      RL.h.forEach(function (j) { g[j] = 0.55 + 0.35 * b; });
    };
    /* breathing and blinking: small, slow, human */
    this.live = function (t, eff) {
      var br = Math.sin(t * 2.2 * (1 + 0.4 * eff)) * 0.5 + 0.5, k = 0.011 + 0.006 * eff;
      bones.forEach(function (o) {
        if (o.name === "thorax") o.scale.set(1 + k * br, 1 + 0.002 * br, 1 + 1.6 * k * br);
        else if (o.name === "abdomen") o.scale.set(1 + 0.5 * k * br, 1, 1 + 0.9 * k * br);
      });
      var ph = (t % 4.3) / 0.16; U.uBlink.value = ph < 1 ? Math.sin(ph * Math.PI) : 0;
    };
    /* breathing demos: u = how full the lungs are. The belly swells forward and the ribs widen, the back stays where it is */
    this.air = function (u, A) {
      bones.forEach(function (o) {
        var b = o.name === "abdomen" ? AIR.belly * A.belly * u : o.name === "thorax" ? AIR.chest * A.chest * u : 0, v;
        if (!b) return;
        o.scale.set(1 + (o.name === "thorax" ? 0.6 : 0.25) * b, 1, 1 + b);
        v = new T.Vector3(0, 0, AIR.back * b).applyQuaternion(o.quaternion); o.position.add(v);
      });
    };
    this.dispose = function () { body.material.dispose(); };
  }

  /* ───────── equipment ───────── */
  function barbell(M) {
    var g = new T.Group();
    mesh(g, gCyl(0.0145, 0.0145, 1.32, 16), M.steel, null, null, [0, 0, Math.PI / 2]);
    [1, -1].forEach(function (s) {
      mesh(g, gCyl(0.025, 0.025, 0.4, 16), M.steel, [s * 0.86, 0, 0], null, [0, 0, Math.PI / 2]);
      mesh(g, gCyl(0.036, 0.036, 0.03, 16), M.steel, [s * 0.672, 0, 0], null, [0, 0, Math.PI / 2]);
      mesh(g, gCyl(0.17, 0.17, 0.04, 36), M.plate, [s * 0.712, 0, 0], null, [0, 0, Math.PI / 2]);
      mesh(g, gCyl(0.12, 0.12, 0.03, 32), M.rubber, [s * 0.75, 0, 0], null, [0, 0, Math.PI / 2]);
      mesh(g, gCyl(0.05, 0.05, 0.078, 20), M.steel, [s * 0.731, 0, 0], null, [0, 0, Math.PI / 2]);
      mesh(g, gCyl(0.033, 0.033, 0.035, 16), M.frame, [s * 0.8, 0, 0], null, [0, 0, Math.PI / 2]);
    });
    return g;
  }
  function placeBar(bar, K) {
    var a = K.gripL.p, b = K.gripR.p, d = norm(sub(a, b));
    bar.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    var x = d, z = norm(perp([0, 0, 1], x)), y = cross(z, x), q = qbasis(x, y, z);   // x axis along the hands
    bar.quaternion.set(q[0], q[1], q[2], q[3]);
  }
  /* an adjustable bench: the back pad rises at `deg` from a hinge at (0, hy, 0); the lifter faces +z */
  function bench(M, deg, hy) {
    var g = new T.Group(), a = deg * DEG, sa = 8 * DEG;
    var back = mesh(g, gPad(0.3, 0.07, 1.0, 0.022), M.pad, [0, hy + Math.sin(a) * 0.5 - Math.cos(a) * 0.035, -Math.cos(a) * 0.5 - Math.sin(a) * 0.035]);
    back.rotation.x = a;                                                             // slab's +z end tips down, so its -z end rises toward the head
    mesh(g, gPad(0.3, 0.07, 0.36, 0.022), M.pad, [0, hy + Math.sin(sa) * 0.2 - 0.035, 0.03 + Math.cos(sa) * 0.19], null, [-sa, 0, 0]);
    mesh(g, gBox(0.07, 0.05, 1.3), M.frame, [0, 0.03, -0.22]);
    mesh(g, gBox(0.42, 0.045, 0.07), M.frame, [0, 0.025, 0.4]);                         // ends just inside the feet
    mesh(g, gBox(0.6, 0.045, 0.07), M.frame, [0, 0.025, -0.84]);
    mesh(g, gBox(0.06, hy - 0.08, 0.06), M.frame, [0, (hy - 0.08) / 2 + 0.03, 0.2]);
    var sy = hy + Math.sin(a) * 0.62 - 0.09;
    mesh(g, gBox(0.06, sy, 0.06), M.frame, [0, sy / 2 + 0.03, -Math.cos(a) * 0.62 - 0.02]);
    mesh(g, gBox(0.05, 0.05, 0.5), M.frame, [0, hy - 0.075, -0.16], null, [-0.5, 0, 0]);
    return g;
  }
  function floorMat(M, w, l, z) { var g = new T.Group(); mesh(g, gPad(w, 0.012, l, 0.005), M.mat, [0, 0.006, z || 0]); return g; }
  /* a rod between two points that is re-aimed every frame (machine arms, cables, handles) */
  function stick(parent, r, material, seg) { return mesh(parent, gCyl(r, r, 1, seg || 12), material); }
  function aim(m, a, b) {
    var d = sub(b, a), L = len(d), q = qYZ(L > 1e-6 ? d : [0, 1, 0], [0, 0, 1]);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(1, Math.max(L, 1e-4), 1); m.quaternion.set(q[0], q[1], q[2], q[3]);
  }
  /* pec deck: a seat with an upright back pad, a weight stack behind, and two arms hanging from pivots above the shoulders.
     Returns a function that swings each arm so its handle sits in the given grip (or parks it out to the side). */
  function pecDeck(scene, M, seatY, axis) {                          // axis {x, z, r}: levers of the fixed length r on an axis above the shoulder
    var g = new T.Group(), top = 1.60, pz = axis ? axis.z : -0.10, px = axis ? axis.x : 0.31;
    mesh(g, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, 0.30]);
    mesh(g, gBox(0.07, 0.045, 1.0), M.frame, [0, 0.022, -0.16]);
    mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.62]);
    mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, 0.13]);
    mesh(g, gPad(0.38, 0.07, 0.40, 0.022), M.pad, [0, seatY - 0.035, 0.12]);
    mesh(g, gPad(0.30, 0.07, 0.66, 0.022), M.pad, [0, seatY + 0.40, -0.215], null, [Math.PI / 2 - 0.10, 0, 0]);
    mesh(g, gBox(0.09, top + 0.06, 0.09), M.frame, [0, (top + 0.06) / 2, -0.30]);
    mesh(g, gBox(0.30, 1.0, 0.15), M.stack, [0, 0.56, -0.47]);
    for (var i = 0; i < 9; i++) mesh(g, gBox(0.31, 0.012, 0.155), M.frame, [0, 0.15 + i * 0.1, -0.47]);
    mesh(g, gBox(0.05, top + 0.06, 0.05), M.frame, [0.2, (top + 0.06) / 2, -0.58]);
    mesh(g, gBox(0.05, top + 0.06, 0.05), M.frame, [-0.2, (top + 0.06) / 2, -0.58]);
    mesh(g, gBox(0.76, 0.07, 0.09), M.frame, [0, top + 0.035, pz - 0.02]);
    mesh(g, gBox(0.09, 0.07, 0.50), M.frame, [0, top + 0.035, -0.34]);
    scene.add(g);
    function arm(s) {
      var hub = mesh(g, gCyl(0.05, 0.05, 0.10, 20), M.steel, [s * px, top - 0.03, pz]);
      return { s: s, hub: hub, a: stick(g, 0.024, M.frame), b: stick(g, 0.024, M.frame), h: stick(g, 0.0165, M.rubber, 16), k: mesh(g, gSphere(), M.frame, null, [0.03, 0.03, 0.03]) };
    }
    var arms = { L: arm(1), R: arm(-1) };
    function set(A, grip, park) {
      var c = grip ? grip.p : park, ax = grip ? norm(grip.x) : [0, 1, 0];
      if (ax[1] < 0) ax = mul(ax, -1);
      var hi = add(c, mul(ax, 0.085)), lo = sub(c, mul(ax, 0.085)), y = top - 0.07, elbow = [hi[0] + ax[0] * 0.1, y, hi[2] + ax[2] * 0.1];
      if (axis) { var w = norm([elbow[0] - A.s * px, 0, elbow[2] - pz]); elbow = [A.s * px + w[0] * axis.r, y, pz + w[2] * axis.r]; }
      aim(A.h, lo, hi); aim(A.b, hi, elbow); aim(A.a, [A.s * px, y, pz], elbow);
      A.k.position.set(elbow[0], elbow[1], elbow[2]);
    }
    return function (K, which) {
      var side = axis ? px + axis.r : 0.74, back = axis ? pz : -0.02;
      set(arms.L, which === "L" ? K.gripL : null, [side, seatY + 0.60, back]);
      set(arms.R, which === "R" ? K.gripR : null, [-side, seatY + 0.60, back]);
    };
  }
  /* a cable column with a low pulley, standing at x. Returns the pulley point and a function that runs the cable to a stirrup handle in the grip. */
  function cableColumn(scene, M, x, pulleyY) {
    var g = new T.Group(), s = x < 0 ? 1 : -1, H = 2.06;
    mesh(g, gBox(0.56, 0.04, 0.62), M.frame, [x - s * 0.08, 0.02, 0]);
    mesh(g, gBox(0.055, H, 0.055), M.frame, [x, H / 2, 0.15]);
    mesh(g, gBox(0.055, H, 0.055), M.frame, [x, H / 2, -0.15]);
    mesh(g, gBox(0.10, 0.06, 0.40), M.frame, [x, H, 0]);
    mesh(g, gBox(0.17, 0.95, 0.22), M.stack, [x - s * 0.14, 0.56, 0]);
    for (var i = 0; i < 8; i++) mesh(g, gBox(0.175, 0.012, 0.225), M.frame, [x - s * 0.14, 0.16 + i * 0.1, 0]);
    mesh(g, gCyl(0.008, 0.008, H - 0.1, 8), M.steel, [x - s * 0.14, H / 2, 0.06]);
    mesh(g, gCyl(0.008, 0.008, H - 0.1, 8), M.steel, [x - s * 0.14, H / 2, -0.06]);
    var pul = [x + s * 0.085, pulleyY, 0];
    mesh(g, gBox(0.10, 0.09, 0.05), M.frame, [x + s * 0.045, pulleyY, 0]);
    mesh(g, gCyl(0.042, 0.042, 0.022, 24), M.steel, pul, null, [Math.PI / 2, 0, 0]);
    mesh(g, gCyl(0.05, 0.05, 0.022, 24), M.steel, [x, H - 0.09, 0], null, [Math.PI / 2, 0, 0]);
    var grip = stick(g, 0.016, M.rubber, 16), sa = stick(g, 0.0045, M.steel, 8), sb = stick(g, 0.0045, M.steel, 8), cable = stick(g, 0.0035, M.plate, 8), ring = mesh(g, gSphere(), M.steel, null, [0.011, 0.011, 0.011]);
    scene.add(g);
    return function (G) {
      var ax = norm(G.x), a = add(G.p, mul(ax, 0.062)), b = sub(G.p, mul(ax, 0.062)), to = norm(sub(pul, G.p)), r = add(G.p, mul(to, 0.115));
      aim(grip, b, a); aim(sa, a, r); aim(sb, b, r); aim(cable, r, pul); ring.position.set(r[0], r[1], r[2]);
    };
  }

  /* ───────── movements ─────────
     Each returns start (k0) and end (k1) poses in the plan's sense: tempo [a, b, c] = k0→k1 in a s, hold b s, back in c s. */
  var MOVES = {};
  function standing(extra) {
    return extend({ root: { p: [0, 0.945, 0], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0],
      arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8, pron: 90, curl: 0.3 }, legs: { f: [0.11, 0], yaw: 8, pole: [0.1, 0, 1] } }, extra || {});
  }
  MOVES.stand = function () {
    var k = standing();
    return { k0: k, k1: k, tempo: [2, 1, 2], frame: { c: [0, 0.92, 0], r: 1.02 }, cues: [{ t: "", v: "tq" }], heat: { p: [], s: [] }, build: function () { return function () {}; } };
  };

  function pressVar(deg, o) {
    o = o || {};
    var al = deg * DEG, d = [0, Math.sin(al), -Math.cos(al)], n = [0, Math.cos(al), Math.sin(al)], hy = 0.5;
    var rootP = add(add([0, hy, 0], mul(d, 0.1)), mul(n, 0.142));
    var base = { root: { p: rootP, r: [-(90 - deg) + 5, 0, 0] }, lumbar: [-5, 0, 0], thorax: [0, 0, 0], neck: [3, 0, 0], head: [3, 0, 0], sh: [-0.02, -0.012],
      legs: { f: [0.27, 0.41], yaw: 16, pole: [0.3, 0.3, 1] } };
    var K = solve(extend(base, { arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 10 } }));
    var S = K.J.shoulderL, tq = K.thorax.q, gx = o.gx || 0.34, bar = 0.0145;
    var chest = add(K.thorax.p, qrot(tq, [0, 0.165, 0.124]));
    var bot = add(chest, mul(qrot(tq, [0, 0, 1]), bar + 0.012));
    function hand(tilt) { var t = tilt * DEG; return { fwd: [0, Math.cos(t), -Math.sin(t)], pn: [0, Math.sin(t), Math.cos(t)] }; }
    var hT = hand(14), hB = hand(24), lat = gx - S[0];
    var reach = Math.sqrt(Math.pow((B.ua + B.fa) * 0.985, 2) - lat * lat);
    var top = [0, S[1] + reach + GRIP.y * hT.fwd[1] + GRIP.z * hT.pn[1], S[2] + GRIP.y * hT.fwd[2] + GRIP.z * hT.pn[2]];
    function key(b, h) { return extend(base, { arms: { g: [gx, b[1], b[2]], fwd: h.fwd, pn: h.pn, pole: [0.42, -1, 0.3] } }); }
    return {
      k0: key(top, hT), k1: key(bot, hB), tempo: [2, 1, 2],
      frame: { c: [0, 0.86, -0.1], r: 1.22 },
      views: { tq: [38, 14, 1], front: [0, 12, 1], side: [90, 5, 0.96], back: [172, 30, 1], top: [0, 66, 0.92], grip: [58, 16, 0.3, "gripL"], elbow: [8, 44, 0.5, "elbowL"], spine: [100, 6, 0.6, "lowback"], feet: [32, 10, 0.46, "feet"] },
      cues: [
        { t: "Grip slightly wider than your shoulders, thumbs wrapped around the bar", v: "grip", pins: ["gripL"] },
        { t: "Elbows point down and out, 45–75° from your sides, never straight out", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Shoulder blades pulled back, a small natural arch, hips stay on the seat", v: "spine", pins: ["back", "lowback"] },
        { t: "Feet flat and wide, drive them into the floor", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower the bar to your upper chest, wrists stacked over elbows", v: "side", pins: ["chest", "wristL"] },
        { t: "Press up and slightly back", v: "tq", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["chest", "delts"], s: ["triceps"] },
      build: function (scene, M) {
        scene.add(bench(M, deg, hy));
        if (o.db) return twoDB(M, scene);
        var b = barbell(M); scene.add(b);
        if (o.smith) [1, -1].forEach(function (sg) { mesh(scene, gBox(0.07, 2.2, 0.07), M.frame, [sg * 1.02, 1.1, -0.12]); mesh(scene, gBox(0.05, 2.0, 0.03), M.steel, [sg * 0.99, 1.1, -0.12]); mesh(scene, gBox(0.07, 0.04, 0.5), M.frame, [sg * 1.02, 0.02, -0.12]); });
        return function (Ks) { placeBar(b, Ks); };
      }
    };
  }
  MOVES.incline_press = function () { return pressVar(38); };

  function pushVar(H, hx, pole) {
    var az = -0.66, ay = 0.148, leg = 0.866;
    function pose(al) {
      var a = al * DEG;
      return { root: { p: [0, ay + leg * Math.sin(a), az + leg * Math.cos(a)], r: [90 - al, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-4, 0, 0], head: [-6, 0, 0], sh: [0, 0],
        legs: { a: [0.075, ay, az], fdir: [0, -1, 0.22], up: [0, 0.25, 1], toe: 62, pole: [0, -1, 0.3] }, arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 } };
    }
    function angleFor(sy) {                                          // the body angle that puts the shoulders at height sy
      var lo = 0, hi = 78;
      for (var i = 0; i < 26; i++) { var m = (lo + hi) / 2; if (solve(pose(m)).J.shoulderL[1] < sy) lo = m; else hi = m; }
      return (lo + hi) / 2;
    }
    var wy = 0.019 + H, lat = hx - 0.205, reach = Math.sqrt(Math.pow((B.ua + B.fa) * 0.975, 2) - lat * lat);
    var a0 = angleFor(wy + reach), a1 = angleFor(0.185 + H), S0 = solve(pose(a0)).J.shoulderL;
    var g = [hx, -0.012 + H, S0[2] - 0.03 + GRIP.y];
    function key(al, sh) { var k = pose(al); k.arms = { g: g, fwd: [0.14, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.02, spread: 0.7, pole: pole }; k.sh = sh; return k; }
    return {
      k0: key(a0, [0.012, 0]), k1: key(a1, [-0.014, 0]), tempo: [2, 1, 2],
      frame: { c: [0, 0.3, 0.12], r: 1.06 },
      views: { tq: [42, 16, 1], front: [0, 8, 0.9], side: [90, 3, 0.94], back: [180, 14, 0.95], top: [0, 80, 0.98], grip: [62, 38, 0.3, "gripL"], elbow: [12, 62, 0.5, "elbowL"], spine: [90, 4, 0.66, "hips"], feet: [128, 12, 0.36, "feet"] },
      cues: [
        { t: "Hands flat, slightly wider than your shoulders, fingers forward", v: "grip", pins: ["gripL"] },
        { t: "Elbows point back at about 45° from your body, not out to the sides", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "One straight line from head to heels, hips neither sagging nor piking", v: "spine", pins: ["head", "hips", "ankleL"] },
        { t: "Feet together on the balls of your feet, legs straight", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower until your chest nearly touches the floor", v: "side", pins: ["chest"] },
        { t: "Neck long, eyes on the floor just ahead of your hands", v: "tq", pins: ["head"] }
      ],
      heat: { p: ["chest"], s: ["triceps", "delts"] },
      build: function (scene, M) {
        scene.add(floorMat(M, 0.9, 2.0, 0.12));
        if (H > 0) { mesh(scene, gPad(0.34, 0.1, 0.9, 0.03), M.pad, [0, H - 0.05, g[2] - 0.2]); [0.15, -0.55].forEach(function (z) { [0.09, -0.09].forEach(function (x) { mesh(scene, gBox(0.05, H - 0.1, 0.05), M.frame, [x, (H - 0.1) / 2 + 0.01, g[2] + z]); }); }); }
        return function () {};
      }
    };
  }
  MOVES.push_up = function () { return pushVar(0, 0.285, [0.82, 0.35, -1]); };

  MOVES.machine_fly = function () {
    var seatY = 0.47, grip = { y: 0.078, z: 0.031, r: 0.0165 };
    function key(dir, bend, sh) {
      return { root: { p: [0, seatY + 0.098, 0], r: [-6, 0, 0] }, lumbar: [-4, 0, 0], thorax: [-2, 0, 0], neck: [5, 0, 0], head: [4, 0, 0], shL: sh, shR: [-0.012, -0.006],
        legs: { f: [0.21, 0.44], yaw: 12, pole: [0.35, 0.4, 1] },
        armL: { dir: dir, bend: bend, el: 20, pron: 0, grip: grip },
        armR: { g: [-0.13, seatY + 0.185, 0.27], fwd: [0.24, -0.12, 1], pn: [0, -1, -0.1], flat: true, curl: 0.3, spread: 0.2, pole: [-1, -0.25, -0.75] } };
    }
    return {
      k0: key([0.985, -0.06, -0.14], [0, 0, 1], [-0.022, -0.006]), k1: key([0.20, -0.07, 0.98], [-1, 0, 0.12], [0.004, -0.004]), tempo: [2, 1, 3],
      frame: { c: [0, 0.86, -0.06], r: 1.18 },
      views: { tq: [34, 12, 1], front: [0, 8, 1], side: [90, 5, 1], back: [158, 22, 1], top: [0, 72, 0.9], grip: [28, 12, 0.3, "gripL"], elbow: [14, 52, 0.5, "elbowL"], spine: [96, 6, 0.6, "lowback"], feet: [26, 10, 0.5, "feet"] },
      cues: [
        { t: "Neutral grip: thumb on top, palm facing forward, then in as you close", v: "grip", pins: ["gripL"] },
        { t: "Elbow at shoulder height with a slight bend that never changes", v: "elbow", pins: ["elbowL"] },
        { t: "Sit tall, chest up, back and head on the pad, shoulders down", v: "spine", pins: ["back", "lowback"] },
        { t: "Feet flat and planted, knees over ankles", v: "feet", pins: ["footL", "footR"] },
        { t: "Sweep the arm in a wide arc and squeeze your chest at the end", v: "top", pins: ["chest", "gripL"] },
        { t: "Open slowly for 3 seconds, stop when the chest is stretched", v: "front", pins: ["shoulderL"] }
      ],
      heat: { p: ["chest"], s: ["delts", "biceps"] },
      build: function (scene, M) { var swing = pecDeck(scene, M, seatY); return function (K) { swing(K, "L"); }; }
    };
  };

  MOVES.cable_side_raise = function () {
    var px = -0.62, grip = { y: 0.078, z: 0.031, r: 0.016 };
    function key(dir, bend, sh, el) {
      return standing({ shL: sh, shR: [0, 0], neck: [0, 0, 0], head: [0, 0, 0],
        legs: { f: [0.14, 0], yaw: 10, pole: [0.1, 0, 1] },
        armL: { dir: dir, bend: bend, el: el, pron: 90, grip: grip },
        armR: { dir: [-0.24, -1, -0.04], bend: [0, 0, 1], el: 10, pron: 90, curl: 0.35 } });
    }
    return {
      k0: key([-0.16, -0.95, 0.27], [0, 0.1, 1], [0, 0], 14), k1: key([0.985, -0.09, 0.15], [0, -0.3, 1], [0, 0.006], 16), tempo: [2, 1, 3],
      frame: { c: [-0.12, 0.98, 0], r: 1.2 },
      views: { tq: [30, 10, 1], front: [0, 6, 1], side: [-90, 6, 1], back: [180, 10, 1], top: [0, 70, 0.9], grip: [24, 14, 0.3, "gripL"], elbow: [8, 16, 0.5, "elbowL"], spine: [180, 8, 0.62, "back"], feet: [20, 12, 0.48, "feet"] },
      cues: [
        { t: "Neutral grip, thumb forward. At the top your palm faces the floor", v: "grip", pins: ["gripL"] },
        { t: "Lead with the elbow and keep it slightly bent, wrist no higher than the elbow", v: "elbow", pins: ["elbowL", "wristL"] },
        { t: "Stand tall and still: no leaning, no shrugging", v: "spine", pins: ["shoulderL", "shoulderR"] },
        { t: "Side-on to the pulley, feet hip-width, weight even", v: "feet", pins: ["footL", "footR"] },
        { t: "Stop when your hand reaches shoulder height", v: "front", pins: ["shoulderL", "gripL"] },
        { t: "Lower for 3 seconds and keep tension at the bottom", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["delts"], s: ["traps"] },
      build: function (scene, M) { var run = cableColumn(scene, M, px - 0.085, 0.14); return function (K) { run(K.gripL); }; }
    };
  };

  /* ───────── more equipment ───────── */
  function dumbbell(M) {
    var g = new T.Group();
    mesh(g, gCyl(0.0145, 0.0145, 0.15, 14), M.steel, null, null, [0, 0, Math.PI / 2]);
    [1, -1].forEach(function (s) {
      mesh(g, gCyl(0.058, 0.058, 0.05, 6), M.plate, [s * 0.1, 0, 0], null, [0, 0, Math.PI / 2]);
      mesh(g, gCyl(0.03, 0.03, 0.03, 12), M.steel, [s * 0.072, 0, 0], null, [0, 0, Math.PI / 2]);
    });
    return g;
  }
  function putOn(o, G) { o.position.set(G.p[0], G.p[1], G.p[2]); var q = qbasis(G.x, G.y, G.z); o.quaternion.set(q[0], q[1], q[2], q[3]); }
  function strBar(M, w, plate) {
    var g = new T.Group();
    mesh(g, gCyl(0.0145, 0.0145, w, 16), M.steel, null, null, [0, 0, Math.PI / 2]);
    [1, -1].forEach(function (s) {
      mesh(g, gCyl(0.022, 0.022, 0.04, 16), M.steel, [s * w / 2, 0, 0], null, [0, 0, Math.PI / 2]);
      if (plate) mesh(g, gCyl(plate, plate, 0.04, 28), M.plate, [s * (w / 2 - 0.05), 0, 0], null, [0, 0, Math.PI / 2]);
    });
    return g;
  }
  function mid(a, b) { return mul(add(a, b), 0.5); }
  /* a free-standing cable tower at (x, z) whose pulley faces the way ry points; run(point) strings the cable from the pulley to that point */
  function tower(scene, M, x, z, ry, py) {
    var g = new T.Group(), H = 2.1, i;
    g.position.set(x, 0, z); g.rotation.y = ry;
    mesh(g, gBox(0.62, 0.04, 0.72), M.frame, [0, 0.02, -0.06]);
    [1, -1].forEach(function (s) { mesh(g, gBox(0.055, H, 0.055), M.frame, [s * 0.17, H / 2, 0]); });
    mesh(g, gBox(0.44, 0.06, 0.2), M.frame, [0, H, 0]);
    mesh(g, gBox(0.27, 1.0, 0.2), M.stack, [0, 0.56, -0.26]);
    for (i = 0; i < 8; i++) mesh(g, gBox(0.275, 0.012, 0.205), M.frame, [0, 0.16 + i * 0.1, -0.26]);
    mesh(g, gBox(0.30, 0.09, 0.05), M.frame, [0, py, 0.07]);
    mesh(g, gCyl(0.045, 0.045, 0.022, 24), M.steel, [0, py, 0.12], null, [0, 0, Math.PI / 2]);
    scene.add(g);
    var c = Math.cos(ry), s = Math.sin(ry), pul = [x + 0.12 * s, py, z + 0.12 * c], cab = null;
    return { pul: pul, run: function (p) { if (!cab) cab = stick(scene, 0.0035, M.plate, 8); aim(cab, pul, p); } };
  }
  function def(o) {
    o.tempo = o.tempo || [2, 1, 2];
    o.cues = o.cues && o.cues.map(function (c) { return extend(c, {}); });      // a copy: demos built from the same options don't share their captions
    o.views = extend({ tq: [34, 12, 1], front: [0, 8, 1], side: [90, 6, 1], back: [172, 14, 1], top: [0, 72, 0.95] }, o.views || {});
    return o;
  }
  var FR = { c: [0, 0.96, 0.04], r: 1.3 };
  function twoDB(M, scene) {
    var a = dumbbell(M), b = dumbbell(M); scene.add(a); scene.add(b);
    return function (K) { putOn(a, K.gripL); putOn(b, K.gripR); };
  }

  /* ───────── standing dumbbell / bar work ───────── */
  MOVES.hammer_curl = function () {
    var base = standing({ sh: [0, 0] });
    function key(g, fwd, pole) { return extend(base, { arms: { g: g, fwd: fwd, pn: [-1, 0, 0], pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.205, 0.80, 0.03], [0, -1, 0], [0.3, -1, -0.5]), k1: key([0.20, 1.38, 0.25], [0, 0.7, 0.714], [0.3, -1, -0.8]),
      frame: FR,
      views: { grip: [40, 10, 0.3, "gripL"], elbow: [62, 8, 0.55, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Neutral grip: palms face each other, thumbs point up like holding a hammer", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows pinned to your ribs, they never drift forward", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Stand tall, ribs down, no leaning back to swing the weight", v: "spine", pins: ["back", "lowback"] },
        { t: "Feet hip-width, knees soft, weight even", v: "feet", pins: ["footL", "footR"] },
        { t: "Curl up until the forearm is near vertical, squeeze, wrists straight", v: "tq", pins: ["wristL", "wristR"] },
        { t: "Lower for 2 seconds all the way to straight arms", v: "front", pins: ["gripL"] }
      ],
      heat: { p: ["biceps", "forearms"], s: ["delts"] },
      build: function (scene, M) { return twoDB(M, scene); }
    });
  };

  MOVES.db_side_raise = function () {
    var base = standing({ sh: [0, 0] });
    function key(g, fwd, pn, pole) { return extend(base, { arms: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.20, 0.80, 0.07], [0, -1, 0], [-1, 0, 0], [0.2, -1, -0.6]), k1: key([0.80, 1.40, 0.07], [1, 0.0, 0.05], [0, -1, 0.1], [0.1, 1, -0.5]), tempo: [2, 1, 3],
      frame: FR,
      views: { grip: [30, 10, 0.3, "gripL"], elbow: [0, 6, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Palms in at the start, finish with palms down and little finger slightly higher", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Lead with the elbows, a soft bend that stays fixed, wrists never above elbows", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Chest up, no swinging, shoulders down away from your ears", v: "spine", pins: ["shoulderL", "shoulderR"] },
        { t: "Feet hip-width and planted", v: "feet", pins: ["footL", "footR"] },
        { t: "Raise to shoulder height and stop, the arms form a T", v: "front", pins: ["gripL", "gripR"] },
        { t: "Lower slowly for 3 seconds", v: "tq", pins: ["elbowL"] }
      ],
      heat: { p: ["delts"], s: ["traps"] },
      build: function (scene, M) { return twoDB(M, scene); }
    });
  };

  MOVES.db_overhead_press = function () {
    var base = standing({ sh: [0, 0], legs: { f: [0.13, 0], yaw: 10, pole: [0.1, 0, 1] } });
    function key(g, pole) { return extend(base, { arms: { g: g, fwd: [0, 1, 0], pn: [0, 0, 1], pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.30, 1.50, 0.07], [0.6, -1, -0.1]), k1: key([0.17, 2.03, 0.02], [0.4, -1, -0.2]),
      frame: { c: [0, 1.05, 0.04], r: 1.5 },
      views: { grip: [30, 14, 0.32, "gripL"], elbow: [0, 6, 0.6, "elbowL"], spine: [90, 4, 0.7, "lowback"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Palms face forward, dumbbells level with your ears, wrists straight over elbows", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows just in front of the body, slightly out, forearms vertical", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Ribs down, glutes tight, no arching of the low back", v: "spine", pins: ["lowback", "belly"] },
        { t: "Feet shoulder-width, knees unlocked", v: "feet", pins: ["footL", "footR"] },
        { t: "Press straight up and finish with biceps by your ears", v: "front", pins: ["gripL", "gripR"] },
        { t: "Lower to shoulder level under control", v: "tq", pins: ["elbowL"] }
      ],
      heat: { p: ["delts"], s: ["triceps", "traps"] },
      build: function (scene, M) { return twoDB(M, scene); }
    });
  };

  MOVES.overhead_ext = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0], armR: { dir: [0.1, -1, 0.1], bend: [0, 0, 1], el: 25, pron: 90, curl: 0.4 } });
    function key(g, fwd, pn, pole) { return extend(base, { armL: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.12, 2.07, -0.02], [0, 1, 0], [0, 0, 1], [0, 0.5, 1]), k1: key([0.13, 1.57, -0.17], [0, -1, -0.15], [0, 0.15, -1], [0.2, 1, 0.1]),
      frame: { c: [0, 1.1, 0.0], r: 1.45 },
      views: { grip: [50, 20, 0.32, "gripL"], elbow: [0, 6, 0.6, "elbowL"], spine: [90, 4, 0.7, "lowback"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Hold the dumbbell with the thumb wrapped, palm facing forward at the top", v: "grip", pins: ["gripL"] },
        { t: "Elbow points at the ceiling and stays close to your head", v: "elbow", pins: ["elbowL"] },
        { t: "Ribs down, core tight, do not lean back", v: "spine", pins: ["lowback", "belly"] },
        { t: "Feet hip-width, weight even", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower the weight behind your head until the forearm hangs", v: "side", pins: ["elbowL", "wristL"] },
        { t: "Extend fully by squeezing the triceps", v: "front", pins: ["gripL"] }
      ],
      heat: { p: ["triceps"], s: ["delts"] },
      build: function (scene, M) { var d = dumbbell(M); scene.add(d); return function (K) { putOn(d, K.gripL); }; }
    });
  };

  MOVES.barbell_shrug = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0] });
    function key(y, up) { return extend(base, { shL: [0, up], shR: [0, up], arms: { g: [0.26, y, 0.13], fwd: [0, -1, 0], pn: [0, 0, -1], pole: [0.4, 0, -1], grip: GRIP } }); }
    return def({
      k0: key(0.76, 0), k1: key(0.835, 0.075),
      frame: FR,
      views: { grip: [30, 14, 0.3, "gripL"], elbow: [30, 6, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Overhand grip just outside the thighs, thumbs wrapped, arms straight", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Arms stay straight, no curling, elbows point to the floor", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Tall spine, head neutral, shoulders go straight up, not rolling", v: "spine", pins: ["back", "shoulderL"] },
        { t: "Feet hip-width, knees soft", v: "feet", pins: ["footL", "footR"] },
        { t: "Shrug toward the ears and squeeze the traps at the top", v: "front", pins: ["shoulderL", "shoulderR"] },
        { t: "Lower for 2 seconds all the way down", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["traps"], s: ["forearms"] },
      build: function (scene, M) { var b = barbell(M); scene.add(b); return function (K) { placeBar(b, K); }; }
    });
  };

  /* hip-hinge poses: the pelvis goes back over fixed feet, the spine stays one straight line */
  function hinge(hip, pitch, lumb) {
    return { root: { p: hip, r: [pitch, 0, 0] }, lumbar: [lumb || 0, 0, 0], thorax: [0, 0, 0], neck: [-pitch * 0.35, 0, 0], head: [-pitch * 0.2, 0, 0], sh: [0, 0],
      arms: { dir: [0.1, -1, 0], bend: [0, 0, 1], el: 6 },
      legs: { a: [0.13, 0.08, 0.02], fdir: [0, 0, 1], up: [0, 1, 0], pole: [0.1, 0.5, 1] } };
  }
  MOVES.db_rdl = function () {
    var p0 = hinge([0, 0.94, -0.02], 4), p1 = hinge([0, 0.855, -0.28], 62);
    function key(b, g, pn) { return extend(b, { arms: { g: g, fwd: [0, -1, 0], pn: pn, pole: [0.3, 0, -1], grip: GRIP } }); }
    var K1 = solve(p1), S1 = K1.J.shoulderL;
    return def({
      k0: key(p0, [0.22, 0.78, 0.07], [0, 0, -1]), k1: key(p1, [0.22, S1[1] - 0.565 - 0.03, S1[2] + 0.02], [0, 0, -1]), tempo: [3, 1, 2],
      frame: { c: [0, 0.85, -0.1], r: 1.35 },
      views: { grip: [40, 14, 0.3, "gripL"], elbow: [60, 6, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Overhand grip, dumbbells in front of the thighs, arms straight", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows locked straight, they are hooks, not a rowing motion", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Flat back from head to tailbone, chest proud, hips push straight back", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Feet hip-width, a soft knee bend that does not change", v: "feet", pins: ["footL", "footR", "kneeL"] },
        { t: "Slide the weights down your legs until you feel the hamstrings stretch", v: "side", pins: ["hips", "gripL"] },
        { t: "Drive the hips forward to stand, squeeze the glutes at the top", v: "tq", pins: ["hips"] }
      ],
      heat: { p: ["hams", "glutes"], s: ["lowback", "forearms"] },
      build: function (scene, M) { return twoDB(M, scene); }
    });
  };

  MOVES.barbell_row = function () {
    var p0 = hinge([0, 0.865, -0.26], 48), K = solve(p0), S = K.J.shoulderL;
    function key(g, pole) { return extend(p0, { arms: { g: g, fwd: [0, -1, 0.05], pn: [0, 0, -1], pole: pole, grip: GRIP } }); }
    var Kb = solve(p0), bel = Kb.J.belly;
    return def({
      k0: key([0.25, S[1] - 0.565 - 0.03, S[2] + 0.03], [0.4, 0, -1]), k1: key([0.25, bel[1] - 0.045, bel[2] + 0.10], [0.4, 0.5, -1]),
      frame: { c: [0, 0.85, -0.05], r: 1.35 },
      views: { grip: [40, 14, 0.3, "gripL"], elbow: [90, 6, 0.55, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Overhand grip a little wider than your shoulders, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows travel back and up past the ribs, about 45° from the body", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Flat back at about 45°, neck long, no rounding or jerking up", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Feet hip-width, knees softly bent, weight mid-foot", v: "feet", pins: ["footL", "footR"] },
        { t: "Pull the bar to the lower ribs and squeeze the shoulder blades", v: "side", pins: ["gripL", "back"] },
        { t: "Lower for 2 seconds until the arms are straight", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["lats", "back"], s: ["biceps", "traps", "lowback"] },
      build: function (scene, M) { var b = barbell(M); scene.add(b); return function (K) { placeBar(b, K); }; }
    });
  };

  /* ───────── standing cable work ───────── */
  function cableStand(name, o) {
    MOVES[name] = function () {
      var base = standing({ sh: [0, 0] });
      function key(a) { return extend(base, { arms: { g: a.g, fwd: a.fwd, pn: a.pn, pole: a.pole, grip: GRIP } }); }
      return def({
        k0: key(o.a), k1: key(o.b), frame: FR, tempo: o.tempo,
        views: extend({ front: [24, 8, 1], grip: [34, 12, 0.3, "gripL"], elbow: [70, 6, 0.55, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] }, o.views || {}),
        cues: o.cues, heat: o.heat,
        build: function (scene, M) {
          var tw = tower(scene, M, 0, o.tz, Math.PI, o.py), bar = strBar(M, o.w || 0.5); scene.add(bar);
          return function (K) { placeBar(bar, K); tw.run(mid(K.gripL.p, K.gripR.p)); };
        }
      });
    };
  }
  cableStand("cable_curl", {
    py: 0.16, tz: 0.95, w: 0.5, a: { g: [0.17, 0.82, 0.12], fwd: [0, -1, 0], pn: [0, 0, 1], pole: [0.3, -1, -0.5] }, b: { g: [0.17, 1.36, 0.27], fwd: [0, 0.707, 0.707], pn: [0, 0.707, -0.707], pole: [0.3, -1, -0.8] },
    cues: [
      { t: "Underhand grip, palms up, hands shoulder-width on the straight bar", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows stay pinned to your sides, pointing at the floor", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Stand tall, ribs down, no swinging or leaning back", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet hip-width, a step back from the stack so the cable stays tight", v: "feet", pins: ["footL", "footR"] },
      { t: "Curl until the forearms are vertical and squeeze the biceps", v: "tq", pins: ["wristL", "wristR"] },
      { t: "Lower for 2 seconds, keep tension at the bottom", v: "front", pins: ["gripL"] }
    ], heat: { p: ["biceps"], s: ["forearms"] }
  });
  cableStand("cable_reverse_curl", {
    py: 0.16, tz: 0.95, w: 0.5, a: { g: [0.17, 0.82, 0.12], fwd: [0, -1, 0], pn: [0, 0, -1], pole: [0.3, -1, -0.5] }, b: { g: [0.17, 1.34, 0.27], fwd: [0, 0.707, 0.707], pn: [0, -0.707, 0.707], pole: [0.3, -1, -0.8] },
    cues: [
      { t: "Overhand grip, palms down, hands shoulder-width", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows pinned to your sides, they do not move forward", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Stand tall, no swinging, wrists stay straight, not bent back", v: "spine", pins: ["back", "wristL"] },
      { t: "Feet hip-width, weight even", v: "feet", pins: ["footL", "footR"] },
      { t: "Curl to forearms vertical and squeeze the top of the forearms", v: "tq", pins: ["wristL", "wristR"] },
      { t: "Lower for 2 seconds under control", v: "front", pins: ["gripL"] }
    ], heat: { p: ["forearms"], s: ["biceps"] }
  });
  cableStand("cable_pushdown", {
    py: 2.0, tz: 0.65, w: 0.5, a: { g: [0.12, 1.10, 0.34], fwd: [0, 0, 1], pn: [0, -1, 0], pole: [0.2, -1, -0.4] }, b: { g: [0.12, 0.80, 0.10], fwd: [0, -0.99, 0.12], pn: [0, -0.12, -0.99], pole: [0.2, -1, -0.6] },
    cues: [
      { t: "Overhand grip, hands shoulder-width on the bar", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows pinned to your ribs, pointing down and back", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Stand tall with a slight forward lean, ribs down, back straight", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet hip-width, one foot slightly forward if it helps balance", v: "feet", pins: ["footL", "footR"] },
      { t: "Push down until the arms are fully straight and squeeze the triceps", v: "tq", pins: ["gripL", "gripR"] },
      { t: "Let the bar rise to chest level for 2 seconds, elbows stay put", v: "front", pins: ["elbowL"] }
    ], heat: { p: ["triceps"], s: ["forearms"] }
  });

  /* ───────── seated and lying machines ───────── */
  function seated(seatY, lean) {
    return { root: { p: [0, seatY + 0.098, -0.02], r: [lean, 0, 0] }, lumbar: [-3, 0, 0], thorax: [-2, 0, 0], neck: [4 - lean * 0.3, 0, 0], head: [3, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
      legs: { f: [0.2, 0.44], yaw: 12, pole: [0.35, 0.4, 1] } };
  }
  function vHandle(scene, M) {
    var a = stick(scene, 0.016, M.rubber, 14), b = stick(scene, 0.016, M.rubber, 14), ca = stick(scene, 0.005, M.steel, 8), cb = stick(scene, 0.005, M.steel, 8), cc = stick(scene, 0.0035, M.plate, 8), ring = mesh(scene, gSphere(), M.steel, null, [0.014, 0.014, 0.014]);
    return function (K, pul, up) {
      var pts = [K.gripL, K.gripR], hs = [a, b], cs = [ca, cb], p = mid(K.gripL.p, K.gripR.p), r = add(p, up);
      for (var i = 0; i < 2; i++) { var G = pts[i], ax = norm(G.x); aim(hs[i], sub(G.p, mul(ax, 0.07)), add(G.p, mul(ax, 0.07))); aim(cs[i], add(G.p, mul(ax, 0.07)), r); }
      aim(cc, r, pul); ring.position.set(r[0], r[1], r[2]);
    };
  }
  function pulldown(name, o) {
    MOVES[name] = function () {
      var seatY = 0.47, base = seated(seatY, o.lean), K0 = solve(base), S = K0.J.shoulderL, C = K0.J.chest, L = (B.ua + B.fa) * 0.985, gx = o.gx;
      var reach = Math.sqrt(L * L - Math.pow(Math.abs(gx - S[0]), 2));
      function key(a) { return extend(base, { arms: { g: a.g, fwd: a.fwd, pn: a.pn, pole: a.pole, grip: GRIP } }); }
      return def({
        k0: key({ g: [gx, S[1] + reach + 0.07, S[2] + 0.03], fwd: o.f0, pn: o.p0, pole: o.pole0 }), k1: key({ g: [gx, C[1] + o.dy, C[2] + o.dz], fwd: o.f1, pn: o.p1, pole: o.pole1 }), tempo: [2, 1, 2],
        frame: { c: [0, 1.15, 0.0], r: 1.5 },
        views: extend({ front: [24, 8, 1.1], grip: [30, 14, 0.32, "gripL"], elbow: [10, 8, 0.65, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [34, 12, 0.5, "feet"] }, o.views || {}),
        cues: o.cues, heat: o.heat,
        build: function (scene, M) {
          var g = new T.Group(); scene.add(g);
          mesh(g, gBox(0.62, 0.045, 0.07), M.frame, [0, 0.022, 0.20]);
          mesh(g, gBox(0.07, 0.045, 1.3), M.frame, [0, 0.022, -0.35]);
          mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.95]);
          mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, 0.1]);
          mesh(g, gPad(0.38, 0.07, 0.40, 0.022), M.pad, [0, seatY - 0.035, 0.0]);
          [1, -1].forEach(function (s) { mesh(g, gBox(0.07, 2.3, 0.07), M.frame, [s * 0.22, 1.15, -0.6]); });
          mesh(g, gBox(0.5, 0.07, 0.07), M.frame, [0, 2.3, -0.6]);
          mesh(g, gBox(0.09, 0.07, 1.0), M.frame, [0, 2.26, -0.1]);
          mesh(g, gBox(0.30, 1.1, 0.2), M.stack, [0, 0.62, -0.82]);
          for (var i = 0; i < 9; i++) mesh(g, gBox(0.305, 0.012, 0.205), M.frame, [0, 0.12 + i * 0.1, -0.82]);
          mesh(g, gBox(0.09, 0.07, 0.07), M.frame, [0, 0.0, 0]);
          mesh(g, gCyl(0.04, 0.04, 0.03, 20), M.steel, [0, 2.26, 0.30], null, [0, 0, Math.PI / 2]);
          mesh(g, gCyl(0.045, 0.045, 0.34, 18), M.pad, [0.0, seatY + 0.22, 0.25], null, [0, 0, Math.PI / 2]);
          mesh(g, gBox(0.05, 0.28, 0.05), M.frame, [0.2, seatY + 0.09, 0.25]); mesh(g, gBox(0.05, 0.28, 0.05), M.frame, [-0.2, seatY + 0.09, 0.25]);
          var pul = [0, 2.26, 0.30];
          if (o.v) { var vh = vHandle(scene, M); return function (K) { vh(K, pul, [0, 0.14, 0.02]); }; }
          var cab = stick(scene, 0.0035, M.plate, 8);
          var bar = strBar(M, 1.15, 0.0); scene.add(bar);
          return function (K) { placeBar(bar, K); aim(cab, pul, mid(K.gripL.p, K.gripR.p)); };
        }
      });
    };
  }
  pulldown("wide_pulldown", {
    lean: -8, gx: 0.40, dy: 0.06, dz: 0.10, f0: [0, 1, 0], p0: [0, 0, 1], pole0: [0.3, -1, 0.1], f1: [-0.25, 0.93, 0.25], p1: [0, -0.26, 0.96], pole1: [0.6, -1, -0.4],
    cues: [
      { t: "Overhand grip, hands wider than your shoulders, thumbs wrapped around the bar", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows point down and slightly out, driving toward your hips", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Chest up, a small lean back (about 10°), no swinging, ribs down", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet flat, thighs locked under the pad", v: "feet", pins: ["footL", "footR"] },
      { t: "Pull the bar to your upper chest and squeeze the shoulder blades", v: "side", pins: ["chest", "gripL"] },
      { t: "Let the bar rise for 2 seconds until the arms are straight", v: "front", pins: ["gripL", "gripR"] }
    ], heat: { p: ["lats"], s: ["biceps", "back", "traps"] }
  });
  pulldown("close_pulldown", {
    lean: -12, gx: 0.065, v: true, dy: -0.03, dz: 0.13, f0: [0, 1, 0.05], p0: [-1, 0, 0], pole0: [0.2, -1, 0.3], f1: [0, 0.85, 0.5], p1: [-1, 0, 0], pole1: [0.15, -1, -0.5],
    cues: [
      { t: "Neutral grip on the V-handle: palms face each other, thumbs around the handle", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows travel down and back, tight to your sides, pointing at the floor", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Chest up, lean back only about 15°, stay tall through the spine", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet flat, thighs locked under the pad", v: "feet", pins: ["footL", "footR"] },
      { t: "Pull the handle to the top of the chest and squeeze the lats", v: "side", pins: ["chest", "gripL"] },
      { t: "Return for 2 seconds until the arms are straight and the lats stretch", v: "front", pins: ["gripL", "gripR"] }
    ], heat: { p: ["lats"], s: ["biceps", "back"] }
  });

  MOVES.seated_row = function () {
    var seatY = 0.40;
    function pose(lean) {
      return { root: { p: [0, seatY + 0.098, -0.05], r: [lean, 0, 0] }, lumbar: [-2, 0, 0], thorax: [-2, 0, 0], neck: [4 - lean * 0.4, 0, 0], head: [2, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.15, 0.31, 0.74], fdir: [0, 1, 0.22], up: [0, 0.22, -1], pole: [0.05, 1, 0.2] } };
    }
    var p0 = pose(10), p1 = pose(-4), K0 = solve(p0), K1 = solve(p1);
    function key(p, g) { return extend(p, { arms: { g: g, fwd: [0, -0.05, 1], pn: [-1, 0, 0], pole: [0.1, -0.3, -1], grip: GRIP } }); }
    return def({
      k0: key(p0, [0.07, K0.J.shoulderL[1] - 0.17, K0.J.shoulderL[2] + 0.62]), k1: key(p1, [0.07, K1.J.belly[1] + 0.02, K1.J.belly[2] + 0.11]), tempo: [2, 1, 2],
      frame: { c: [0, 0.8, 0.25], r: 1.45 },
      views: { front: [28, 8, 1.1], grip: [30, 12, 0.32, "gripL"], elbow: [90, 40, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [40, 12, 0.5, "feet"] },
      cues: [
        { t: "Neutral grip on the V-handle, thumbs wrapped, palms face each other", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Drive the elbows straight back past your ribs, close to your sides", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Sit tall, chest up, lean back only slightly at the finish, no rocking", v: "spine", pins: ["back", "lowback"] },
        { t: "Feet braced on the plate, knees softly bent", v: "feet", pins: ["footL", "footR", "kneeL"] },
        { t: "Pull the handle to your navel and squeeze the shoulder blades", v: "side", pins: ["belly", "gripL"] },
        { t: "Return for 2 seconds, let the shoulders stretch forward, spine stays tall", v: "front", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["lats", "back"], s: ["biceps", "traps", "lowback"] },
      build: function (scene, M) {
        var tw = tower(scene, M, 0, 1.55, Math.PI, 0.34), vh = vHandle(scene, M);
        mesh(scene, gPad(0.34, 0.07, 0.5, 0.022), M.pad, [0, seatY - 0.035, -0.05]);
        mesh(scene, gBox(0.07, 0.04, 2.0), M.frame, [0, 0.02, 0.6]);
        mesh(scene, gBox(0.55, 0.05, 0.3), M.frame, [0, 0.31, 0.88], null, [-0.25, 0, 0]);
        mesh(scene, gBox(0.07, seatY - 0.08, 0.07), M.frame, [0, (seatY - 0.08) / 2 + 0.03, -0.05]);
        return function (K) { vh(K, tw.pul, [0, 0, 0.1]); };
      }
    });
  };

  MOVES.machine_reverse_fly = function () {
    var seatY = 0.47, base = { root: { p: [0, seatY + 0.098, -0.02], r: [10, 0, 0] }, lumbar: [3, 0, 0], thorax: [3, 0, 0], neck: [-3, 0, 0], head: [-2, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
      legs: { f: [0.2, 0.44], yaw: 12, pole: [0.35, 0.4, 1] } };
    var K0 = solve(base), S = K0.J.shoulderL, hub = [0, S[1] + 0.02, 0.62];
    function key(g, fwd, pn, pole) { return extend(base, { arms: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.15, S[1] - 0.04, S[2] + 0.42], [0.02, 0, 1], [-1, 0, 0.02], [0.2, -0.3, -1]), k1: key([0.62, S[1] - 0.03, S[2] + 0.0], [1, 0, -0.1], [0.1, 0, 1], [0.1, 0.2, 1]), tempo: [2, 1, 3],
      frame: { c: [0, 1.0, 0.15], r: 1.4 },
      views: { front: [26, 20, 1.1], grip: [34, 12, 0.32, "gripL"], elbow: [0, 70, 0.7, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [30, 12, 0.5, "feet"] },
      cues: [
        { t: "Neutral grip, palms face each other, thumbs around the handles", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows stay softly bent and at shoulder height, lead with the elbows", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Chest against the pad, spine long, shoulders down, no shrugging", v: "spine", pins: ["chest", "back"] },
        { t: "Feet flat on the floor, knees over ankles", v: "feet", pins: ["footL", "footR"] },
        { t: "Sweep the arms back and out, squeeze the rear delts at the end", v: "top", pins: ["gripL", "gripR"] },
        { t: "Return slowly for 3 seconds with no bouncing", v: "tq", pins: ["elbowL"] }
      ],
      heat: { p: ["delts"], s: ["back", "traps"] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, -0.3]);
        mesh(g, gBox(0.07, 0.045, 1.4), M.frame, [0, 0.022, 0.3]);
        mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, 0.95]);
        mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, -0.07]);
        mesh(g, gPad(0.38, 0.07, 0.4, 0.022), M.pad, [0, seatY - 0.035, -0.08]);
        mesh(g, gBox(0.09, 1.55, 0.09), M.frame, [0, 0.78, 0.62]);
        mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, 0.86]);
        mesh(g, gPad(0.32, 0.07, 0.36, 0.022), M.pad, [0, seatY + 0.42, 0.30], null, [Math.PI / 2 + 0.1, 0, 0]);
        mesh(g, gBox(0.06, seatY + 0.2, 0.06), M.frame, [0, (seatY + 0.2) / 2, 0.45]);
        mesh(g, gCyl(0.05, 0.05, 0.12, 20), M.steel, [0, hub[1], hub[2]], null, [Math.PI / 2, 0, 0]);
        var L = { a: stick(g, 0.024, M.frame), h: stick(g, 0.0165, M.rubber, 16) }, R = { a: stick(g, 0.024, M.frame), h: stick(g, 0.0165, M.rubber, 16) };
        function set(A, G) { var ax = norm(G.x); aim(A.h, sub(G.p, mul(ax, 0.07)), add(G.p, mul(ax, 0.07))); aim(A.a, hub, G.p); }
        return function (K) { set(L, K.gripL); set(R, K.gripR); };
      }
    });
  };

  /* ───────── leg machines ───────── */
  MOVES.leg_press = function () {
    var al = 40 * DEG, d = [0, Math.sin(al), Math.cos(al)], tdir = [0, Math.sin(38 * DEG), -Math.cos(38 * DEG)], nrm = [0, Math.cos(38 * DEG), Math.sin(38 * DEG)], P = [0, 0.40, 0];
    function pose(D) {
      var A = add(add(P, mul(d, D)), [0.075, 0, 0]);
      return { root: { p: P, r: [-52, 0, 0] }, lumbar: [-3, 0, 0], thorax: [-2, 0, 0], neck: [8, 0, 0], head: [8, 0, 0], sh: [0, 0],
        arms: { g: [0.27, 0.56, 0.12], fwd: [0, 0, 1], pn: [-1, 0, 0], pole: [0.4, -1, -0.2], grip: GRIP },
        legs: { a: A, fdir: [0, d[2], -d[1]], up: mul(d, -1), pole: [0.35, d[2], -d[1]], toe: 0 } };
    }
    return def({
      k0: pose(0.55), k1: pose(0.84), tempo: [2, 1, 2],
      frame: { c: [0, 0.75, 0.35], r: 1.5 },
      views: { tq: [48, 14, 1], front: [24, 12, 1.1], side: [90, 4, 1], grip: [50, 20, 0.34, "gripL"], elbow: [30, 10, 0.7, "hipL"], spine: [100, 6, 0.8, "lowback"], feet: [20, 22, 0.55, "feet"] },
      cues: [
        { t: "Hands hold the side handles, shoulders and head stay on the pad", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees track over the toes, pointing the same way as your feet, never caving in", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Back and hips flat on the pad, tailbone never curls off the seat", v: "spine", pins: ["lowback", "hips"] },
        { t: "Feet shoulder-width, centered on the platform, toes slightly out", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower until the knees reach about 90°, no deeper than your hips allow", v: "side", pins: ["kneeL", "hipL"] },
        { t: "Press through the whole foot and stop just short of locking the knees", v: "tq", pins: ["footL", "footR"] }
      ],
      heat: { p: ["quads", "glutes"], s: ["hams", "calves"] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        var q = qbasis([1, 0, 0], nrm, cross([1, 0, 0], nrm));
        var back = mesh(g, gPad(0.46, 0.09, 0.95, 0.025), M.pad, add(add(P, mul(tdir, 0.40)), mul(nrm, -0.10))); back.quaternion.set(q[0], q[1], q[2], q[3]);
        mesh(g, gPad(0.46, 0.09, 0.42, 0.025), M.pad, [0, 0.27, 0.16], null, [-0.14, 0, 0]);
        [1, -1].forEach(function (s) {
          var a = [s * 0.34, 0.14, 0.1], b = add(a, mul(d, 1.5));
          var r = stick(g, 0.035, M.frame, 10); aim(r, a, b);
          mesh(g, gBox(0.07, 0.34, 0.5), M.frame, [s * 0.34, 0.17, 0.35]);
          mesh(g, gBox(0.05, 0.05, 0.4), M.frame, [s * 0.30, 0.52, 0.12]);
        });
        var plate = mesh(g, gBox(0.74, 0.045, 0.52), M.steel), slab = mesh(g, gBox(0.64, 0.28, 0.12), M.frame);
        var pl1 = mesh(g, gCyl(0.15, 0.15, 0.04, 28), M.plate, null, null, [0, 0, Math.PI / 2]), pl2 = mesh(g, gCyl(0.15, 0.15, 0.04, 28), M.plate, null, null, [0, 0, Math.PI / 2]);
        return function (K) {
          var a = mid(K.J.ankleL, K.J.ankleR), pc = add(mid(K.J.footL, K.J.footR), mul(d, 0.04));
          plate.position.set(pc[0], pc[1], pc[2]); var qq = qbasis([1, 0, 0], d, cross([1, 0, 0], d)); plate.quaternion.set(qq[0], qq[1], qq[2], qq[3]);
          var sc = add(pc, mul(d, 0.18)); slab.position.set(sc[0], sc[1], sc[2]); slab.quaternion.set(qq[0], qq[1], qq[2], qq[3]);
          pl1.position.set(0.42, sc[1] + 0.0, sc[2]); pl2.position.set(-0.42, sc[1], sc[2]);
        };
      }
    });
  };

  function legExt(curl) {
    var seatY = 0.46;
    function pose(A, fd) {
      return { root: { p: [0, seatY + 0.098, -0.02], r: [-6, 0, 0] }, lumbar: [-3, 0, 0], thorax: [-2, 0, 0], neck: [6, 0, 0], head: [4, 0, 0], sh: [0, 0],
        arms: { g: [0.27, 0.66, 0.16], fwd: [0, -0.2, 1], pn: [-1, 0, 0], pole: [0.4, -1, -0.2], grip: GRIP },
        legs: { a: A, fdir: fd, up: [0, fd[2], -fd[1]], pole: [0.1, 1, 0], yaw: 8 } };
    }
    return def({
      k0: pose([0.13, 0.13, 0.50], [0.05, 0.1, 1]), k1: pose([0.13, 0.50, 0.85], [0.05, 0.55, 0.83]), tempo: [2, 1, 2],
      frame: { c: [0, 0.6, 0.25], r: 1.3 },
      views: { tq: [48, 14, 1], front: [14, 8, 1.1], side: [90, 4, 1], grip: [50, 20, 0.34, "gripL"], elbow: [30, 10, 0.7, "kneeL"], spine: [90, 4, 0.8, "back"], feet: [30, 18, 0.55, "feet"] },
      cues: [
        { t: "Hold the side handles so your hips stay down on the seat", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knee in line with the machine's pivot, toes pointing up or slightly out", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Back against the pad, sit tall, hips do not lift as you straighten", v: "spine", pins: ["back", "hips"] },
        { t: "The shin pad rests just above the ankles, feet relaxed", v: "feet", pins: ["footL", "footR"] },
        { t: "Straighten the legs until the thighs are fully tensed, pause and squeeze", v: "side", pins: ["kneeL", "ankleL"] },
        { t: "Lower for 2 seconds, stop at 90° at the knee, no dropping the weight", v: "tq", pins: ["kneeL"] }
      ],
      heat: { p: ["quads"], s: [] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, 0.55]);
        mesh(g, gBox(0.07, 0.045, 1.4), M.frame, [0, 0.022, -0.02]);
        mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.7]);
        mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, 0.1]);
        mesh(g, gPad(0.40, 0.07, 0.5, 0.022), M.pad, [0, seatY - 0.035, 0.12]);
        mesh(g, gPad(0.34, 0.07, 0.7, 0.022), M.pad, [0, seatY + 0.40, -0.25], null, [Math.PI / 2 - 0.12, 0, 0]);
        mesh(g, gBox(0.09, 1.2, 0.09), M.frame, [0, 0.6, -0.35]);
        mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.6]);
        mesh(g, gBox(0.05, 0.05, 0.4), M.frame, [0.29, 0.62, 0.2]); mesh(g, gBox(0.05, 0.05, 0.4), M.frame, [-0.29, 0.62, 0.2]);
        var piv = [0, seatY - 0.06, 0.42], pad = mesh(g, gCyl(0.045, 0.045, 0.40, 20), M.pad, null, null, [0, 0, Math.PI / 2]), arm = stick(g, 0.022, M.frame), hub = mesh(g, gCyl(0.045, 0.045, 0.1, 18), M.steel, piv, null, [0, 0, Math.PI / 2]);
        return function (K) {
          [1, -1].forEach(function () {});
          var a = mid(K.J.ankleL, K.J.ankleR), k = mid(K.J.kneeL, K.J.kneeR), sd = norm(sub(k, a)), n = norm(perp([0, 0, 1], sd)), p = add(add(a, mul(sd, 0.09)), mul(n, curl ? -0.075 : 0.075));
          pad.position.set(p[0], p[1], p[2]); aim(arm, piv, p);
        };
      }
    });
  }
  MOVES.leg_extension = function () { return legExt(false); };

  MOVES.leg_curl = function () {
    var benchY = 0.30, rp = [0, benchY + 0.12, 0.0];
    function pose(A, pole) {
      return { root: { p: rp, r: [90, 0, 0] }, lumbar: [-3, 0, 0], thorax: [0, 0, 0], neck: [-18, 0, 0], head: [-12, 0, 0], sh: [0, 0],
        arms: { g: [0.24, benchY + 0.12, 0.62], fwd: [0, -0.2, 1], pn: [-1, 0, 0], pole: [0.8, -0.3, -0.4], grip: GRIP },
        legs: { a: A, fdir: [0, 0.3, -1], up: [0, -1, 0.3], pole: pole } };
    }
    return def({
      k0: pose([0.09, benchY + 0.10, -0.86], [0, -1, 0]), k1: pose([0.09, benchY + 0.12 + 0.40, -0.34], [0, -0.67, -0.74]), tempo: [2, 1, 2],
      frame: { c: [0, 0.4, -0.15], r: 1.3 },
      views: { tq: [145, 24, 1], front: [0, 16, 1.1], side: [90, 4, 1], back: [0, 12, 1], top: [0, 78, 0.95], grip: [130, 30, 0.34, "gripL"], elbow: [60, 10, 0.7, "kneeL"], spine: [90, 6, 0.8, "lowback"], feet: [150, 20, 0.55, "feet"] },
      cues: [
        { t: "Hold the front handles, forearms relaxed, shoulders down", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees line up with the machine's pivot, just off the edge of the pad", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Hips pressed flat to the bench, low back neutral, never arching up", v: "spine", pins: ["lowback", "hips"] },
        { t: "The roller sits just above the heels, toes pulled toward the shins", v: "feet", pins: ["footL", "footR"] },
        { t: "Curl the heels toward your glutes and squeeze the hamstrings", v: "side", pins: ["kneeL", "ankleL"] },
        { t: "Lower for 2 seconds until the legs are almost straight", v: "tq", pins: ["ankleL"] }
      ],
      heat: { p: ["hams"], s: ["calves", "glutes"] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gPad(0.34, 0.08, 1.15, 0.025), M.pad, [0, benchY - 0.04, -0.12]);
        mesh(g, gPad(0.34, 0.08, 0.3, 0.025), M.pad, [0, benchY - 0.12, 0.5], null, [0.4, 0, 0]);
        mesh(g, gBox(0.07, 0.04, 1.5), M.frame, [0, 0.02, -0.1]);
        mesh(g, gBox(0.7, 0.04, 0.07), M.frame, [0, 0.02, 0.5]); mesh(g, gBox(0.7, 0.04, 0.07), M.frame, [0, 0.02, -0.75]);
        mesh(g, gBox(0.07, benchY - 0.1, 0.07), M.frame, [0, (benchY - 0.1) / 2 + 0.03, 0.2]); mesh(g, gBox(0.07, benchY - 0.1, 0.07), M.frame, [0, (benchY - 0.1) / 2 + 0.03, -0.45]);
        mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.95]);
        mesh(g, gBox(0.05, 0.05, 0.3), M.frame, [0.27, 0.36, 0.62]); mesh(g, gBox(0.05, 0.05, 0.3), M.frame, [-0.27, 0.36, 0.62]);
        var piv = [0, benchY + 0.02, -0.52], pad = mesh(g, gCyl(0.045, 0.045, 0.40, 20), M.pad, null, null, [0, 0, Math.PI / 2]), arm = stick(g, 0.022, M.frame), hub = mesh(g, gCyl(0.045, 0.045, 0.2, 18), M.steel, piv, null, [0, 0, Math.PI / 2]);
        return function (K) {
          var a = mid(K.J.ankleL, K.J.ankleR), k = mid(K.J.kneeL, K.J.kneeR), sd = norm(sub(a, k)), n = [0, -sd[2], sd[1]], p = add(add(a, mul(sd, -0.07)), mul(n, 0.075));
          pad.position.set(p[0], p[1], p[2]); aim(arm, piv, p);
        };
      }
    });
  };

  MOVES.calf_raise = function () {
    var by = 0.165, bz = 0.10;
    function pose(deg) {
      var t = deg * DEG, offY = -0.06 * Math.cos(t) - 0.10 * Math.sin(t), offZ = -0.06 * Math.sin(t) + 0.10 * Math.cos(t), A = [0.12, by - offY, bz - offZ];
      return { root: { p: [0, A[1] + 0.85, A[2] - 0.02], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0],
        arms: { g: [0.30, 1.0, 0.03], fwd: [0, -0.1, 1], pn: [-1, 0, 0], pole: [0.4, -1, -0.3], grip: GRIP },
        legs: { a: A, fdir: [0, -Math.sin(t), Math.cos(t)], up: [0, Math.cos(t), Math.sin(t)], pole: [0.05, 0.1, 1], toe: Math.max(0, deg) * 0.5 } };
    }
    return def({
      k0: pose(-18), k1: pose(52), tempo: [2, 1, 2],
      frame: { c: [0, 0.9, 0.0], r: 1.4 },
      views: { front: [24, 8, 1.1], grip: [40, 14, 0.34, "gripL"], elbow: [90, 6, 0.6, "kneeL"], spine: [90, 4, 0.8, "back"], feet: [60, 14, 0.5, "feet"] },
      cues: [
        { t: "Hold the side handles, shoulders square under the pads", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees straight but not locked, they stay still the whole time", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Stand tall, head up, no leaning forward to cheat the lift", v: "spine", pins: ["back", "head"] },
        { t: "Balls of the feet on the platform edge, heels hang off, toes straight ahead", v: "feet", pins: ["footL", "footR"] },
        { t: "Rise as high as you can on your toes, pause and squeeze the calves", v: "side", pins: ["ankleL"] },
        { t: "Lower for 2 seconds into a full heel stretch below the platform", v: "tq", pins: ["ankleL"] }
      ],
      heat: { p: ["calves"], s: [] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.8, 0.04, 1.2), M.frame, [0, 0.02, -0.1]);
        mesh(g, gBox(0.62, 0.10, 0.5), M.mat, [0, 0.09, 0.35]);
        mesh(g, gBox(0.09, 1.95, 0.09), M.frame, [0, 0.99, -0.55]);
        mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.75]);
        var yoke = mesh(g, gBox(0.5, 0.05, 0.1), M.frame), lev = stick(g, 0.025, M.frame), pl = mesh(g, gBox(0.15, 0.07, 0.2), M.pad), pr = mesh(g, gBox(0.15, 0.07, 0.2), M.pad);
        mesh(g, gBox(0.05, 0.05, 0.4), M.frame, [0.31, 1.0, -0.12]); mesh(g, gBox(0.05, 0.05, 0.4), M.frame, [-0.31, 1.0, -0.12]);
        return function (K) {
          var a = K.J.shoulderL, b = K.J.shoulderR, y = a[1] + 0.07;
          pl.position.set(a[0] * 0.8, y, a[2] - 0.01); pr.position.set(b[0] * 0.8, y, b[2] - 0.01);
          yoke.position.set(0, y + 0.03, a[2] - 0.12); aim(lev, [0, y + 0.03, a[2] - 0.12], [0, y + 0.03, -0.55]);
        };
      }
    });
  };

  function thrustVar(o) {
    var benchY = o.floor ? 0 : 0.42, tgt = o.floor ? [0, 0.075, -0.40] : [0, benchY + 0.03, -0.40];
    function pose(al) {
      var p = { root: { p: [0, 0, 0], r: [-(90 - al), 0, 0] }, lumbar: [2, 0, 0], thorax: [0, 0, 0], neck: [16, 0, 0], head: [10, 0, 0], sh: [0, 0],
        arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { a: [0.17, 0.08, 0.52], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.25, 1, 0.3], yaw: 12 } };
      if (o.legL) { p.legL = o.legL; p.legR = o.legR; }
      var K = solve(p), b = K.J.back; p.root.p = [tgt[0] - b[0], tgt[1] - b[1], tgt[2] - b[2]];
      var K2 = solve(p), bar = add(K2.J.hips, qrot(K2.pelvis.q, [0, -0.01, 0.15]));
      p.arms = o.nobar ? { g: [0.22, bar[1] + 0.02, bar[2] - 0.04], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [1, 0.1, 0.1] } : o.db ? { g: [0.055, bar[1] + 0.045, bar[2]], fwd: [0, 0, 1], pn: [0, -1, 0], pole: [0.6, 0.1, 0.1], grip: GRIP } : { g: [o.machine ? 0.30 : 0.34, bar[1] + (o.machine ? 0.0 : 0.03), bar[2]], fwd: [0, 0, 1], pn: o.machine ? [-1, 0, 0] : [0, -1, 0], pole: [1, 0.1, 0.1], grip: GRIP };
      return p;
    }
    return def({
      k0: pose(o.a0 == null ? 30 : o.a0), k1: pose(o.a1 == null ? -4 : o.a1), tempo: [2, 1, 2],
      frame: { c: [0, 0.5, 0.1], r: 1.25 },
      views: { tq: [48, 14, 1], front: [20, 10, 1.1], side: [90, 4, 1], back: [168, 16, 1], grip: [50, 25, 0.34, "gripL"], elbow: [30, 10, 0.7, "kneeL"], spine: [90, 4, 0.8, "lowback"], feet: [30, 18, 0.55, "feet"] },
      cues: [
        { t: "Hands rest on the bar just outside the hips to keep it steady", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees open slightly in line with the toes, shins vertical at the top", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Upper back on the bench, chin tucked, ribs down: finish with a flat back, no overarching", v: "spine", pins: ["lowback", "back", "head"] },
        { t: "Feet flat about hip-width, heels under the knees at the top", v: "feet", pins: ["footL", "footR"] },
        { t: "Drive through the heels, lift until shoulders, hips and knees form one line, squeeze the glutes", v: "side", pins: ["hips", "kneeL"] },
        { t: "Lower for 2 seconds until the hips almost touch the floor", v: "tq", pins: ["hips"] }
      ],
      heat: { p: ["glutes"], s: ["hams", "quads"] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        if (!o.floor) mesh(g, gPad(0.34, 0.1, 0.9, 0.03), M.pad, [0, benchY - 0.05, -0.8]);
        if (!o.floor) mesh(g, gBox(0.07, benchY - 0.08, 0.07), M.frame, [0.1, (benchY - 0.1) / 2 + 0.03, -0.45]);
        if (!o.floor) { mesh(g, gBox(0.5, 0.04, 0.07), M.frame, [0, 0.02, -0.45]); mesh(g, gBox(0.5, 0.04, 0.07), M.frame, [0, 0.02, -1.15]);
        mesh(g, gBox(0.07, benchY - 0.08, 0.07), M.frame, [0.1, (benchY - 0.1) / 2 + 0.03, -1.15]); mesh(g, gBox(0.07, benchY - 0.08, 0.07), M.frame, [-0.1, (benchY - 0.1) / 2 + 0.03, -1.15]); mesh(g, gBox(0.07, benchY - 0.08, 0.07), M.frame, [-0.1, (benchY - 0.1) / 2 + 0.03, -0.45]); }
        mesh(g, gPad(1.0, 0.012, 2.4, 0.005), M.mat, [0, 0.006, -0.1]);
        if (o.nobar) return function () {};
        if (o.db) { var d = dumbbell(M); scene.add(d); return function (K) { var p = add(K.J.hips, qrot(K.pelvis.q, [0, -0.01, 0.15])); d.position.set(p[0], p[1], p[2]); }; }
        if (o.machine) {
          var pd = mesh(g, gCyl(0.06, 0.06, 0.4, 20), M.pad, null, null, [0, 0, Math.PI / 2]), la = stick(g, 0.022, M.frame), lb = stick(g, 0.022, M.frame);
          mesh(g, gBox(0.07, 0.5, 0.07), M.frame, [0.3, 0.27, 0.95]); mesh(g, gBox(0.07, 0.5, 0.07), M.frame, [-0.3, 0.27, 0.95]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, 1.15]);
          return function (K) { var p = add(K.J.hips, qrot(K.pelvis.q, [0, -0.01, 0.15])); pd.position.set(p[0], p[1], p[2]); aim(la, [0.2, p[1], p[2]], [0.3, 0.50, 0.95]); aim(lb, [-0.2, p[1], p[2]], [-0.3, 0.50, 0.95]); };
        }
        var b = barbell(M), pad = mesh(g, gCyl(0.035, 0.035, 0.34, 18), M.pad, null, null, [0, 0, Math.PI / 2]); scene.add(b);
        return function (K) { var p = add(K.J.hips, qrot(K.pelvis.q, [0, -0.01, 0.15])); b.position.set(p[0], p[1], p[2]); pad.position.set(p[0], p[1], p[2]); };
      }
    });
  }
  MOVES.hip_thrust = function () { return thrustVar({}); };

  MOVES.db_row = function () {
    var benchY = 0.45;
    function pose(rowg, pole) {
      return { root: { p: [0.02, 0.88, -0.20], r: [72, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-22, 0, 0], head: [-12, 0, 0], sh: [0, 0],
        armL: { g: [0.30, benchY + 0.03, 0.26], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.05, spread: 0.5, pole: [0.5, -1, -0.2] },
        armR: { g: rowg, fwd: [0, -1, 0.05], pn: [1, 0, 0], pole: pole, grip: GRIP },
        legL: { a: [0.28, benchY + 0.07, -0.56], fdir: [0, 0.1, -1], up: [0, -1, 0.1], pole: [0.1, -0.2, 1] },
        legR: { a: [-0.22, 0.08, -0.12], fdir: [-0.1, 0, 1], up: [0, 1, 0], pole: [-0.1, 0.1, 1] } };
    }
    var K0 = solve(pose([-0.2, 0.3, 0.3], [0, 0, 0.1])), S = K0.J.shoulderR;
    return def({
      k0: pose([S[0] - 0.015, S[1] - 0.565 - 0.075, S[2] + 0.03], [-0.1, 0.1, -1]), k1: pose([-0.19, 0.67, 0.07], [-0.1, 1, -0.5]), tempo: [2, 1, 2],
      frame: { c: [0, 0.65, -0.05], r: 1.4 },
      views: { tq: [40, 16, 1], front: [20, 10, 1.1], side: [90, 4, 1], back: [-150, 20, 1], top: [0, 76, 0.95], grip: [-50, 20, 0.34, "gripR"], elbow: [-110, 10, 0.7, "elbowR"], spine: [-90, 6, 0.8, "back"], feet: [40, 18, 0.55, "feet"] },
      cues: [
        { t: "Neutral grip on the dumbbell, thumb wrapped, wrist straight", v: "grip", pins: ["gripR"] },
        { t: "Elbow travels back and up past the ribs, staying close to the body", v: "elbow", pins: ["elbowR"] },
        { t: "Flat back parallel to the floor, hips and shoulders square, no twisting", v: "spine", pins: ["back", "lowback", "head"] },
        { t: "One hand and knee on the bench, the other foot planted wide under the hip", v: "feet", pins: ["footR", "kneeL"] },
        { t: "Pull the weight to your hip, not your chest, and squeeze the shoulder blade", v: "side", pins: ["gripR", "back"] },
        { t: "Lower for 2 seconds to a full arm stretch", v: "tq", pins: ["gripR"] }
      ],
      heat: { p: ["lats"], s: ["back", "biceps", "traps"] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gPad(0.30, 0.1, 1.0, 0.03), M.pad, [0.28, benchY - 0.05, 0.0]);
        mesh(g, gBox(0.5, 0.04, 0.07), M.frame, [0.28, 0.02, 0.4]); mesh(g, gBox(0.5, 0.04, 0.07), M.frame, [0.28, 0.02, -0.4]);
        [0.4, -0.4].forEach(function (z) { mesh(g, gBox(0.07, benchY - 0.08, 0.07), M.frame, [0.28, (benchY - 0.1) / 2 + 0.03, z]); });
        var d = dumbbell(M); scene.add(d);
        return function (K) { putOn(d, K.gripR); };
      }
    });
  };

  /* ───────── bench work ───────── */
  function benchBase(deg) {
    var al = deg * DEG, d = [0, Math.sin(al), -Math.cos(al)], n = [0, Math.cos(al), Math.sin(al)], hy = 0.5;
    var rootP = add(add([0, hy, 0], mul(d, 0.1)), mul(n, 0.142));
    return { hy: hy, base: { root: { p: rootP, r: [-(90 - deg) + 5, 0, 0] }, lumbar: [-5, 0, 0], thorax: [0, 0, 0], neck: [3, 0, 0], head: [3, 0, 0], sh: [-0.02, -0.012], legs: { f: [0.27, 0.41], yaw: 16, pole: [0.3, 0.3, 1] }, arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 10 } } };
  }
  MOVES.incline_db_curl = function () {
    var deg = 45, bb = benchBase(deg), K = solve(bb.base);
    function loc(v) { var q = K.thorax.q; return norm(qrot([-q[0], -q[1], -q[2], q[3]], v)); }          // a world direction in the chest's frame
    function key(dir, el) { return extend(bb.base, { arms: { dir: loc(dir), bend: loc([0, 0, 1]), el: el, pron: 0, grip: GRIP } }); }
    return def({
      k0: key([0.12, -1, -0.03], 3), k1: key([0.12, -1, 0.12], 138), tempo: [2, 1, 2],
      frame: { c: [0, 0.85, -0.1], r: 1.3 },
      views: { tq: [38, 14, 1], front: [0, 12, 1], side: [90, 5, 1], back: [172, 30, 1], top: [0, 66, 0.92], grip: [50, 16, 0.32, "gripL"], elbow: [90, 6, 0.55, "elbowL"], spine: [100, 6, 0.6, "back"], feet: [32, 10, 0.46, "feet"] },
      cues: [
        { t: "Palms face forward (underhand), thumbs wrapped, wrists straight", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows hang straight down behind the body line and stay there: full biceps stretch", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Back and head fully on the pad, shoulders back and down, no lifting off the bench", v: "spine", pins: ["back", "head"] },
        { t: "Feet flat on the floor, knees at about 90°", v: "feet", pins: ["footL", "footR"] },
        { t: "Curl up until the forearms touch the biceps without swinging the elbows forward", v: "side", pins: ["gripL", "elbowL"] },
        { t: "Lower for 2 seconds to straight arms for the full stretch", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["biceps"], s: ["forearms"] },
      build: function (scene, M) { scene.add(bench(M, deg, bb.hy)); return twoDB(M, scene); }
    });
  };

  function skullVar(deg) {
    var bb = benchBase(deg), K = solve(bb.base), S = K.J.shoulderL;
    function key(g, fwd, pn, pole) { return extend(bb.base, { arms: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.12, S[1] + 0.62, S[2] - 0.0], [0, 1, 0], [0, 0, 1], [0.1, 1, 0.1]), k1: key([0.12, S[1] + 0.27, S[2] - 0.31], [0, 0.1, -0.99], [0, 0.99, 0.1], [0.1, 1, 0.3]), tempo: [2, 1, 2],
      frame: { c: [0, 0.8, -0.15], r: 1.25 },
      views: { tq: [38, 14, 1], front: [0, 12, 1], side: [90, 5, 1], back: [172, 30, 1], top: [0, 66, 0.92], grip: [50, 16, 0.32, "gripL"], elbow: [90, 6, 0.55, "elbowL"], spine: [100, 6, 0.6, "back"], feet: [32, 10, 0.46, "feet"] },
      cues: [
        { t: "Narrow overhand grip on the bar, hands about shoulder-width, wrists straight", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows point at the ceiling and stay shoulder-width, never flaring out", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Back and head on the bench, ribs down, lower back neutral", v: "spine", pins: ["back", "lowback"] },
        { t: "Feet flat on the floor, wide for balance", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower the bar toward the top of your forehead by bending only the elbows", v: "side", pins: ["gripL", "elbowL"] },
        { t: "Extend by squeezing the triceps, stop just short of lock-out", v: "tq", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["triceps"], s: ["delts", "forearms"] },
      build: function (scene, M) { scene.add(bench(M, deg, bb.hy)); var b = strBar(M, 0.9, 0.1); scene.add(b); return function (K) { placeBar(b, K); }; }
    });
  }
  MOVES.skullcrusher = function () { return skullVar(20); };

  MOVES.cable_crunch = function () {
    function pose(lx, th, nk) {
      var p = { root: { p: [0, 0.50, 0.0], r: [6, 0, 0] }, lumbar: [lx, 0, 0], thorax: [th, 0, 0], neck: [nk, 0, 0], head: [nk * 0.5, 0, 0], sh: [0, 0],
        arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { a: [0.15, 0.10, -0.40], fdir: [0, 0, -1], up: [0, -1, 0], pole: [0, 0.1, 1], yaw: 0 } };
      var K = solve(p), q = K.thorax.q, hd = K.J.head;
      p.arms = { g: add(hd, qrot(q, [0.16, -0.01, -0.02])), fwd: qrot(q, [0, 0.9, 0.3]), pn: qrot(q, [-1, 0, 0]), pole: qrot(q, [0.3, -1, 0.6]), grip: GRIP };
      return p;
    }
    return def({
      k0: pose(6, 6, 0), k1: pose(34, 40, 14), tempo: [2, 1, 2],
      frame: { c: [0, 0.85, -0.2], r: 1.4 },
      views: { front: [24, 10, 1.1], grip: [40, 12, 0.32, "gripL"], elbow: [90, 10, 0.6, "elbowL"], spine: [90, 6, 0.8, "belly"], feet: [150, 18, 0.55, "feet"] },
      cues: [
        { t: "Hold the rope handles beside your ears and keep them there the whole time", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows point down toward your knees as you crunch", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Round the spine, ribs toward hips: it is a crunch, not a hip hinge", v: "spine", pins: ["belly", "lowback", "back"] },
        { t: "Kneel hip-width with the hips fixed above the knees, shins on the floor", v: "feet", pins: ["kneeL", "footL"] },
        { t: "Squeeze the abs hard at the bottom", v: "side", pins: ["belly", "head"] },
        { t: "Return slowly for 2 seconds, keep the abs tight", v: "tq", pins: ["belly"] }
      ],
      heat: { p: ["abs"], s: [] },
      build: function (scene, M) {
        scene.add(floorMat(M, 0.8, 1.2, -0.2));
        var tw = tower(scene, M, 0, -0.9, 0, 2.0), vh = vHandle(scene, M);
        return function (K) { vh(K, tw.pul, [0, 0.12, -0.12]); };
      }
    });
  };

  /* ───────── alternatives: the same pattern with another tool (ids are "<exercise>~<n>") ───────── */
  function alias(id, base) { MOVES[id] = function () { return MOVES[base](); }; }
  function derive(id, base, fn) { MOVES[id] = function () { var m = MOVES[base](); return fn(m) || m; }; }
  function cue(m, v, t, pins) { for (var i = 0; i < m.cues.length; i++) if (m.cues[i].v === v) { m.cues[i] = pins ? extend(m.cues[i], { t: t, pins: pins }) : extend(m.cues[i], { t: t }); return; } }
  function eachKey(m, fn) { m.k0 = fn(m.k0, 0); m.k1 = fn(m.k1, 1); }
  function armsOf(k, patch) { return extend(k, { arms: extend(k.arms, patch) }); }
  var BANDM = null;
  function bandMat() { return BANDM || (BANDM = new T.MeshStandardMaterial({ color: 0xff9500, roughness: 0.55 })); }
  /* a resistance band: a loop under the feet (or anchored somewhere) running to a handle in each hand */
  function bandBuild(anchorL, anchorR) {
    return function (scene, M) {
      var a = stick(scene, 0.009, bandMat(), 8), b = stick(scene, 0.009, bandMat(), 8), ha = stick(scene, 0.017, M.rubber, 12), hb = stick(scene, 0.017, M.rubber, 12);
      return function (K) {
        aim(a, anchorL(K), K.gripL.p); aim(b, anchorR(K), K.gripR.p);
        [[ha, K.gripL], [hb, K.gripR]].forEach(function (p) { var ax = norm(p[1].x); aim(p[0], sub(p[1].p, mul(ax, 0.06)), add(p[1].p, mul(ax, 0.06))); });
      };
    };
  }
  function underFeet(K) { return [0.11, 0.03, 0.03]; }
  function underFeetR(K) { return [-0.11, 0.03, 0.03]; }
  function barOnly(bar) { return function (scene, M) { var b = bar(M); scene.add(b); return function (K) { placeBar(b, K); }; }; }
  function ezBar(M) { return strBar(M, 0.7, 0.09); }
  function smithPosts(scene, M, z) { [1, -1].forEach(function (sg) { mesh(scene, gBox(0.07, 2.2, 0.07), M.frame, [sg * 1.02, 1.1, z]); mesh(scene, gBox(0.05, 2.0, 0.03), M.steel, [sg * 0.99, 1.1, z]); mesh(scene, gBox(0.07, 0.04, 0.5), M.frame, [sg * 1.02, 0.02, z]); }); }

  /* chest */
  MOVES["incline_press~0"] = function () {
    var m = pressVar(38, { db: true });
    cue(m, "grip", "Palms face forward, dumbbells at the sides of your chest, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "side", "Lower until the dumbbells sit beside your upper chest, wrists over elbows", ["chest", "wristL"]);
    cue(m, "tq", "Press up and slightly in, the dumbbells meet over your upper chest", ["gripL", "gripR"]);
    return m;
  };
  MOVES["incline_press~1"] = function () {
    var m = pressVar(38, { smith: true });
    cue(m, "grip", "Grip just wider than your shoulders; rotate the bar to unlock the Smith hooks", ["gripL", "gripR"]);
    cue(m, "tq", "The bar runs on fixed rails, so set your bench so the bar lowers to your upper chest", ["gripL", "gripR"]);
    return m;
  };
  MOVES["push_up~1"] = function () {
    var m = pressVar(0, { db: true });
    cue(m, "grip", "Palms face forward or slightly in, dumbbells over the mid chest, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows point down and out about 45–60° from your sides, never flared to 90°", ["elbowL", "elbowR"]);
    cue(m, "spine", "Shoulder blades pinched back and down, a small natural arch, glutes on the bench", ["back", "lowback"]);
    cue(m, "side", "Lower until the dumbbells are level with your chest, then press up and together", ["chest", "wristL"]);
    return m;
  };
  MOVES["push_up~0"] = function () {
    var m = pushVar(0.30, 0.285, [0.82, 0.35, -1]);
    cue(m, "grip", "Hands flat on the bench, slightly wider than your shoulders, fingers forward", ["gripL", "gripR"]);
    cue(m, "side", "Body stays one straight line from head to heels, lower your chest to the bench edge", ["chest"]);
    cue(m, "feet", "Feet together on the balls of your feet, legs straight", ["footL", "footR"]);
    return m;
  };
  MOVES["cable_pushdown~2"] = function () {
    var m = pushVar(0, 0.125, [0.25, 0.35, -1]);
    cue(m, "grip", "Hands flat under the chest, index fingers and thumbs close together or shoulder-width at most", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows brush your sides, pointing back toward your hips: this loads the triceps", ["elbowL", "elbowR"]);
    return m;
  };
  MOVES["skullcrusher~0"] = function () {
    var m = skullVar(0);
    cue(m, "spine", "Lie flat with the head and back on the bench, ribs down, lower back neutral", ["back", "lowback"]);
    return m;
  };
  MOVES["skullcrusher~1"] = function () {
    var m = pressVar(0, { gx: 0.145 });
    cue(m, "grip", "Narrow overhand grip, hands about shoulder-width or just inside, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows stay tucked, about 30° from your sides, never flared out", ["elbowL", "elbowR"]);
    cue(m, "spine", "Shoulder blades pinched back, feet flat, a small natural arch", ["back", "lowback"]);
    cue(m, "side", "Lower to the lower chest, forearms vertical, then press up through the triceps", ["chest", "wristL"]);
    m.heat = { p: ["triceps", "chest"], s: ["delts"] };
    return m;
  };

  /* shoulders */
  alias("cable_side_raise~0", "db_side_raise");
  alias("db_side_raise~0", "cable_side_raise");
  function bandRaise(m) {
    m.build = bandBuild(underFeet, underFeetR);
    cue(m, "grip", "Hold the band handles, palms in, thumbs wrapped, tension from the first inch", ["gripL", "gripR"]);
    cue(m, "feet", "Stand on the band with feet hip-width, step wider for more tension", ["footL", "footR"]);
    return m;
  }
  derive("cable_side_raise~2", "db_side_raise", bandRaise);
  derive("db_side_raise~2", "db_side_raise", bandRaise);
  derive("db_overhead_press~1", "db_overhead_press", function (m) {
    eachKey(m, function (k, i) { return armsOf(k, { g: i ? [0.23, 2.03, 0.02] : [0.26, 1.53, 0.11], fwd: [0, 1, 0], pn: [0, 0, 1] }); });
    m.build = barOnly(barbell);
    cue(m, "grip", "Overhand grip just wider than your shoulders, bar rests on the front of the shoulders", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows slightly in front of the bar, forearms vertical", ["elbowL", "elbowR"]);
    cue(m, "front", "Press up in a straight line, head moves back and through at the top", ["gripL", "gripR"]);
    cue(m, "tq", "Lower the bar to your upper chest under control", ["gripL"]);
    return m;
  });

  /* back */
  alias("db_row~1", "seated_row");
  alias("seated_row~0", "db_row");
  derive("barbell_row~2", "barbell_row", function (m) {
    eachKey(m, function (k) { return armsOf(k, { g: [0.22, k.arms.g[1], k.arms.g[2]], pn: [-1, 0, 0] }); });
    m.build = function (scene, M) { return twoDB(M, scene); };
    cue(m, "grip", "Neutral grip, dumbbells hang beside your knees, thumbs wrapped, palms face in", ["gripL", "gripR"]);
    cue(m, "side", "Pull both dumbbells to your lower ribs and squeeze the shoulder blades", ["gripL", "back"]);
    return m;
  });
  derive("close_pulldown~1", "wide_pulldown", function (m) {
    eachKey(m, function (k, i) { return armsOf(k, { g: [0.17, k.arms.g[1], k.arms.g[2]], pn: i ? [0, 0.26, -0.97] : [0, 0, -1] }); });
    cue(m, "grip", "Underhand grip, palms face you, hands shoulder-width, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows travel down and slightly forward past your ribs, close to the body", ["elbowL", "elbowR"]);
    cue(m, "side", "Pull the bar to your upper chest and squeeze the lats and biceps", ["chest", "gripL"]);
    m.heat = { p: ["lats", "biceps"], s: ["back"] };
    return m;
  });
  derive("barbell_shrug~0", "barbell_shrug", function (m) {
    eachKey(m, function (k) { return armsOf(k, { g: [0.25, k.arms.g[1] + 0.02, 0.03], pn: [-1, 0, 0] }); });
    m.build = function (scene, M) { return twoDB(M, scene); };
    cue(m, "grip", "Neutral grip, dumbbells at your sides, thumbs wrapped, arms straight", ["gripL", "gripR"]);
    return m;
  });
  derive("barbell_shrug~1", "barbell_shrug", function (m) {
    m.build = function (scene, M) { var b = barbell(M); scene.add(b); smithPosts(scene, M, 0.13); return function (K) { placeBar(b, K); }; };
    cue(m, "grip", "Overhand grip just outside the thighs, bar unhooked and resting at thigh level", ["gripL", "gripR"]);
    return m;
  });
  derive("barbell_shrug~2", "barbell_shrug", function (m) {
    m.build = function (scene, M) { var tw = tower(scene, M, 0, 0.95, Math.PI, 0.16), bar = strBar(M, 0.5, 0); scene.add(bar); return function (K) { placeBar(bar, K); tw.run(mid(K.gripL.p, K.gripR.p)); }; };
    cue(m, "grip", "Overhand grip on the straight bar, arms straight, cable pulling slightly forward", ["gripL", "gripR"]);
    m.views = extend(m.views, { front: [24, 8, 1] });
    return m;
  });
  derive("db_rdl~0", "db_rdl", function (m) {
    eachKey(m, function (k) { return armsOf(k, { g: [0.26, k.arms.g[1], k.arms.g[2] + 0.04] }); });
    m.build = barOnly(barbell);
    cue(m, "grip", "Overhand grip just outside your thighs, bar close to your legs the whole way", ["gripL", "gripR"]);
    cue(m, "side", "Slide the bar down your thighs and shins until your hamstrings stretch", ["hips", "gripL"]);
    return m;
  });

  /* arms */
  derive("hammer_curl~0", "hammer_curl", function (m) {
    m.build = function (scene, M) { var tw = tower(scene, M, 0, 0.95, Math.PI, 0.16), vh = vHandle(scene, M); return function (K) { vh(K, tw.pul, [0, 0.1, 0.12]); }; };
    cue(m, "grip", "Neutral grip on the rope ends, palms face each other, thumbs up", ["gripL", "gripR"]);
    cue(m, "feet", "Feet hip-width, a step back from the stack so the cable stays tight", ["footL", "footR"]);
    m.views = extend(m.views, { front: [24, 8, 1] });
    return m;
  });
  alias("cable_reverse_curl~2", "hammer_curl~0");
  derive("hammer_curl~2", "hammer_curl", function (m) {
    m.build = bandBuild(underFeet, underFeetR);
    cue(m, "grip", "Neutral grip on the band handles, palms face each other, thumbs up", ["gripL", "gripR"]);
    cue(m, "feet", "Stand on the band with feet hip-width", ["footL", "footR"]);
    return m;
  });
  derive("hammer_curl~1", "hammer_curl", function (m) {
    var hang = { dir: [-0.13, -1, 0.03], bend: [0, 0, 1], el: 8, pron: 90, curl: 0.3 };
    m.k0 = extend(m.k0, { armL: { dir: [0.04, -1, 0.03], bend: [0, 0, 1], el: 4, pron: 90, grip: GRIP }, armR: hang });
    m.k1 = extend(m.k1, { armL: { dir: [0.04, -1, 0.12], bend: [-0.6, 0, 0.8], el: 134, pron: 90, grip: GRIP }, armR: hang });
    cue(m, "grip", "Neutral grip, thumb up, the dumbbell crosses your body toward the opposite shoulder", ["gripL"]);
    cue(m, "elbow", "Elbow stays at your side the whole time, only the forearm moves across", ["elbowL"]);
    return m;
  });
  derive("incline_db_curl~1", "hammer_curl", function (m) {
    eachKey(m, function (k) { return armsOf(k, { pron: 0, dir: [0.06, k.arms.dir[1], k.arms.dir[2]] }); });
    cue(m, "grip", "Palms face forward (underhand), thumbs wrapped, wrists straight", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows pinned to your ribs, they never drift forward", ["elbowL", "elbowR"]);
    return m;
  });
  derive("cable_curl~0", "cable_curl", function (m) {
    eachKey(m, function (k) { return armsOf(k, { dir: [0.03, k.arms.dir[1], k.arms.dir[2]] }); });
    m.build = barOnly(barbell);
    cue(m, "grip", "Underhand grip, hands shoulder-width, thumbs wrapped, palms face forward", ["gripL", "gripR"]);
    cue(m, "feet", "Feet hip-width, knees soft, weight mid-foot", ["footL", "footR"]);
    return m;
  });
  derive("incline_db_curl~2", "cable_curl", function (m) {
    m.build = barOnly(ezBar);
    cue(m, "grip", "Underhand grip on the angled part of the EZ bar, thumbs wrapped, wrists comfortable", ["gripL", "gripR"]);
    cue(m, "feet", "Feet hip-width, knees soft, weight mid-foot", ["footL", "footR"]);
    return m;
  });
  derive("cable_curl~2", "cable_curl", function (m) {
    m.build = bandBuild(underFeet, underFeetR);
    eachKey(m, function (k) { return armsOf(k, { dir: [-0.05, k.arms.dir[1], k.arms.dir[2]] }); });
    cue(m, "grip", "Underhand grip on the band handles, thumbs wrapped, palms face forward", ["gripL", "gripR"]);
    cue(m, "feet", "Stand on the band with feet hip-width", ["footL", "footR"]);
    return m;
  });
  derive("cable_reverse_curl~0", "cable_reverse_curl", function (m) {
    m.build = barOnly(ezBar);
    cue(m, "grip", "Overhand grip on the EZ bar, hands shoulder-width, wrists straight", ["gripL", "gripR"]);
    cue(m, "feet", "Feet hip-width, knees soft", ["footL", "footR"]);
    return m;
  });
  derive("cable_reverse_curl~1", "cable_reverse_curl", function (m) {
    eachKey(m, function (k) { return armsOf(k, { dir: [0.08, k.arms.dir[1], k.arms.dir[2]] }); });
    m.build = function (scene, M) { return twoDB(M, scene); };
    cue(m, "grip", "Overhand grip, palms face down, thumbs wrapped, wrists straight", ["gripL", "gripR"]);
    cue(m, "feet", "Feet hip-width, knees soft", ["footL", "footR"]);
    return m;
  });

  /* ───────── alternatives: machines, seated and lying ───────── */
  function pressMachine(o) {
    var seatY = 0.47, L = o.lean, P = [0, seatY + 0.098, -0.03], tt = [0, Math.cos(L * DEG), -Math.sin(L * DEG)], nn = [0, Math.sin(L * DEG), Math.cos(L * DEG)];
    var base = { root: { p: P, r: [-L, 0, 0] }, lumbar: [-2, 0, 0], thorax: [-2, 0, 0], neck: [L * 0.6, 0, 0], head: [L * 0.2, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { f: [0.2, 0.44], yaw: 12, pole: [0.35, 0.4, 1] } };
    var K0 = solve(base), S = K0.J.shoulderL, C = K0.J.chest, dp = norm([0, o.slope, 1]);
    var g0 = o.over ? [0.30, S[1] + 0.05, S[2] + 0.08] : [0.27, S[1] - 0.08, C[2] + 0.03], g1 = o.over ? [0.18, S[1] + 0.60, S[2] + 0.05] : add([0.20, g0[1], g0[2]], mul(dp, 0.50));
    function key(g, fwd, pole) { return extend(base, { arms: { g: g, fwd: fwd, pn: o.over ? [0, 0, 1] : [-1, 0, 0], pole: pole, grip: GRIP } }); }
    var m = def({
      k0: key(g0, o.over ? [0, 1, 0] : [0, 0, 1], o.over ? [0.6, -1, -0.1] : [0.6, -0.5, -0.5]), k1: key(g1, o.over ? [0, 1, 0] : dp, o.over ? [0.3, -1, -0.2] : [0.4, -0.5, -0.3]), tempo: [2, 1, 2],
      frame: { c: [0, 1.0, 0.1], r: 1.4 },
      views: { front: [26, 10, 1.1], grip: [34, 12, 0.32, "gripL"], elbow: [10, 60, 0.7, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [30, 12, 0.5, "feet"] },
      cues: o.cues, heat: o.heat,
      build: function (scene, M) {
        var g = new T.Group(), q = qbasis([1, 0, 0], nn, cross([1, 0, 0], nn)); scene.add(g);
        var pad = mesh(g, gPad(0.38, 0.09, 0.85, 0.025), M.pad, add(add(P, mul(tt, 0.40)), mul(nn, -0.115))); pad.quaternion.set(q[0], q[1], q[2], q[3]);
        mesh(g, gPad(0.40, 0.07, 0.42, 0.022), M.pad, [0, seatY - 0.035, 0.12]);
        mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, 0.12]);
        mesh(g, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, 0.45]); mesh(g, gBox(0.07, 0.045, 1.5), M.frame, [0, 0.022, -0.2]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.95]);
        mesh(g, gBox(0.09, 1.6, 0.09), M.frame, [0, 0.8, -0.52]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.78]);
        var piv = [S[1] - 0.12], a = { a: stick(g, 0.024, M.frame), h: stick(g, 0.0165, M.rubber, 16) }, b = { a: stick(g, 0.024, M.frame), h: stick(g, 0.0165, M.rubber, 16) };
        function set(A, G, sx) { var ax = norm(G.x); aim(A.h, sub(G.p, mul(ax, 0.07)), add(G.p, mul(ax, 0.07))); aim(A.a, [sx * 0.34, piv[0] + (o.over ? 0.0 : 0), -0.40], G.p); }
        return function (K) { set(a, K.gripL, 1); set(b, K.gripR, -1); };
      }
    });
    return m;
  }
  MOVES["incline_press~2"] = function () {
    return pressMachine({ lean: 38, slope: 0.84, over: false, heat: { p: ["chest", "delts"], s: ["triceps"] }, cues: [
      { t: "Grip the handles with a neutral or slightly turned-in grip, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows point down and out about 45–75° from your sides, wrists stacked over elbows", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Back flat on the pad, shoulder blades pulled back, hips stay on the seat", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet flat on the floor, knees at about 90°", v: "feet", pins: ["footL", "footR"] },
      { t: "Press up and forward along the machine's path to just short of lock-out", v: "tq", pins: ["gripL", "gripR"] },
      { t: "Return slowly for 2 seconds until the handles are beside your upper chest", v: "side", pins: ["chest", "gripL"] }] });
  };
  MOVES["push_up~2"] = function () {
    return pressMachine({ lean: 4, slope: 0.0, over: false, heat: { p: ["chest"], s: ["triceps", "delts"] }, cues: [
      { t: "Grip the handles at mid-chest height, neutral or overhand, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows about 45–60° from your sides, wrists straight over elbows", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Back and head on the pad, shoulder blades pulled back and down", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet flat, knees at about 90°; adjust the seat so the handles line up with your mid chest", v: "feet", pins: ["footL", "footR"] },
      { t: "Press straight out and stop just short of lock-out, squeeze the chest", v: "tq", pins: ["gripL", "gripR"] },
      { t: "Return for 2 seconds until your elbows are just behind your torso", v: "side", pins: ["chest", "gripL"] }] });
  };
  MOVES["db_overhead_press~0"] = function () {
    return pressMachine({ lean: 4, slope: 0, over: true, heat: { p: ["delts"], s: ["triceps", "traps"] }, cues: [
      { t: "Grip the handles with palms forward or neutral, wrists straight over elbows", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows slightly in front of your body, forearms vertical, never flared behind", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Back flat on the pad, ribs down, no arching off the seat", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet flat on the floor, seat height so the handles start at shoulder level", v: "feet", pins: ["footL", "footR"] },
      { t: "Press up until the arms are almost straight, don't shrug", v: "front", pins: ["gripL", "gripR"] },
      { t: "Lower for 2 seconds to shoulder height", v: "tq", pins: ["elbowL"] }] });
  };

  /* machine lateral raise: the pads sit on the forearms, the elbows lead */
  MOVES["cable_side_raise~1"] = function () {
    var seatY = 0.47, base = { root: { p: [0, seatY + 0.098, -0.03], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], legs: { f: [0.2, 0.44], yaw: 12, pole: [0.35, 0.4, 1] } };
    function key(dir, el) { return extend(base, { arms: { dir: dir, bend: [0, 0, 1], el: el, pron: 90, curl: 0.2, spread: 0.2 } }); }
    var S = solve(extend(base, { arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 } })).J.shoulderL;
    return def({
      k0: key([0.12, -1, 0.0], 88), k1: key([1, 0.12, 0.02], 88), tempo: [2, 1, 3],
      frame: { c: [0, 0.95, 0.1], r: 1.35 },
      views: { front: [20, 8, 1.1], grip: [30, 14, 0.32, "gripL"], elbow: [0, 6, 0.65, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [30, 12, 0.5, "feet"] },
      cues: [
        { t: "Forearms rest against the pads, palms face in, hands relaxed on the grips", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Lead with the elbows, raise them out to the sides, not in front", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Sit tall with your back on the pad, shoulders down, no shrugging", v: "spine", pins: ["back", "shoulderL"] },
        { t: "Feet flat on the floor", v: "feet", pins: ["footL", "footR"] },
        { t: "Raise until the elbows reach shoulder height and stop", v: "front", pins: ["elbowL", "elbowR"] },
        { t: "Lower for 3 seconds and keep the tension at the bottom", v: "tq", pins: ["elbowL"] }
      ],
      heat: { p: ["delts"], s: ["traps"] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gPad(0.40, 0.07, 0.42, 0.022), M.pad, [0, seatY - 0.035, 0.12]); mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, 0.12]);
        mesh(g, gPad(0.34, 0.07, 0.66, 0.022), M.pad, [0, seatY + 0.40, -0.22], null, [Math.PI / 2, 0, 0]);
        mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, 0.45]); mesh(g, gBox(0.07, 0.045, 1.3), M.frame, [0, 0.022, -0.2]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.85]);
        mesh(g, gBox(0.09, 1.5, 0.09), M.frame, [0, 0.75, -0.5]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.72]);
        var pa = [stick(g, 0.04, M.pad, 14), stick(g, 0.04, M.pad, 14)], la = [stick(g, 0.022, M.frame), stick(g, 0.022, M.frame)];
        return function (K) {
          [[K.J.elbowL, K.J.wristL, 1], [K.J.elbowR, K.J.wristR, -1]].forEach(function (p, i) {
            var e = p[0], w = p[1], dd = norm(sub(w, e)), c = add(e, mul(dd, 0.16));
            aim(pa[i], add(e, mul(dd, 0.04)), add(e, mul(dd, 0.27))); aim(la[i], [p[2] * 0.42, S[1] - 0.05, -0.4], c);
          });
        };
      }
    });
  };
  alias("db_side_raise~1", "cable_side_raise~1");

  /* chest-supported and machine rows */
  function machineRow(m) {
    var S = solve(m.k0).J.shoulderL;
    function arms(g, pole) { return { g: g, fwd: [0, 0, 1], pn: [-1, 0, 0], pole: pole, grip: GRIP }; }
    m.k0 = extend(m.k0, { arms: arms([0.21, S[1] - 0.14, S[2] + 0.56], [0.2, 0.2, -1]) });
    m.k1 = extend(m.k1, { arms: arms([0.23, S[1] - 0.16, S[2] + 0.04], [0.3, 0.3, -1]) });
    m.tempo = [2, 1, 2];
    m.cues = [
      { t: "Neutral grip on the handles, thumbs wrapped, wrists straight", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Drive the elbows back past your torso, close to your sides", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Chest firmly on the pad, spine long, no rocking or shrugging", v: "spine", pins: ["chest", "back"] },
      { t: "Feet flat on the floor, seat set so the handles sit at mid-chest", v: "feet", pins: ["footL", "footR"] },
      { t: "Squeeze the shoulder blades together and hold for a second", v: "top", pins: ["gripL", "gripR", "back"] },
      { t: "Return slowly for 2 seconds until the arms are long", v: "tq", pins: ["gripL"] }
    ];
    m.heat = { p: ["lats", "back"], s: ["biceps", "traps"] };
    return m;
  }
  derive("barbell_row~1", "machine_reverse_fly", machineRow);
  derive("seated_row~1", "machine_reverse_fly", machineRow);
  derive("seated_row~2", "seated_row", function (m) {
    m.build = function (scene, M) {
      scene.add(floorMat(M, 1.0, 2.4, 0.5));
      mesh(scene, gPad(0.34, 0.07, 0.5, 0.022), M.pad, [0, 0.365, -0.05]); mesh(scene, gBox(0.07, 0.32, 0.07), M.frame, [0, 0.19, -0.05]);
      var f = bandBuild(function () { return [0.13, 0.30, 0.82]; }, function () { return [-0.13, 0.30, 0.82]; });
      return f(scene, M);
    };
    cue(m, "grip", "Hold the band handles, palms face each other, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "feet", "Loop the band around both feet, legs nearly straight with a soft knee bend", ["footL", "footR", "kneeL"]);
    return m;
  });

  /* legs */
  MOVES["leg_curl~0"] = function () {
    var m = legExt(true), t = m.k0; m.k0 = m.k1; m.k1 = t;
    m.cues = [
      { t: "Hold the side handles so your hips stay down on the seat", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Knees line up with the machine's pivot, toes pointing up or slightly out", v: "elbow", pins: ["kneeL", "kneeR"] },
      { t: "Back against the pad, sit tall, thigh pad snug on your thighs", v: "spine", pins: ["back", "hips"] },
      { t: "The roller sits just above your heels, feet relaxed", v: "feet", pins: ["footL", "footR"] },
      { t: "Curl the heels down and back under the seat and squeeze the hamstrings", v: "side", pins: ["kneeL", "ankleL"] },
      { t: "Return for 2 seconds until the legs are almost straight", v: "tq", pins: ["kneeL"] }
    ];
    m.heat = { p: ["hams"], s: ["calves"] };
    return m;
  };
  MOVES["calf_raise~2"] = function () {
    var by = 0.07, bz = 0.50, seatY = 0.5;
    function pose(deg) {
      var t = deg * DEG, offY = -0.06 * Math.cos(t) - 0.10 * Math.sin(t), offZ = -0.06 * Math.sin(t) + 0.10 * Math.cos(t), A = [0.15, by - offY, bz - offZ];
      return { root: { p: [0, seatY + 0.098, -0.05], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0],
        arms: { g: [0.20, seatY + 0.2, 0.2], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [0.5, -1, -0.3] },
        legs: { a: A, fdir: [0, -Math.sin(t), Math.cos(t)], up: [0, Math.cos(t), Math.sin(t)], pole: [0.05, 1, 0.2], toe: Math.max(0, deg) * 0.5 } };
    }
    return def({
      k0: pose(-15), k1: pose(50), tempo: [2, 1, 2],
      frame: { c: [0, 0.6, 0.15], r: 1.3 },
      views: { front: [24, 10, 1.1], grip: [40, 14, 0.34, "gripL"], elbow: [90, 6, 0.6, "kneeL"], spine: [90, 4, 0.8, "back"], feet: [60, 14, 0.5, "feet"] },
      cues: [
        { t: "Hands rest on the thigh pad or the handles, shoulders relaxed", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees stay bent at about 90° under the pad and do not move", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Sit tall with your back straight, no rocking", v: "spine", pins: ["back", "head"] },
        { t: "Balls of the feet on the platform edge, heels free, toes straight ahead", v: "feet", pins: ["footL", "footR"] },
        { t: "Rise as high as you can on your toes, pause and squeeze the calves", v: "side", pins: ["ankleL"] },
        { t: "Lower for 2 seconds into a deep heel stretch", v: "tq", pins: ["ankleL"] }
      ],
      heat: { p: ["calves"], s: [] },
      build: function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.8, 0.04, 1.3), M.frame, [0, 0.02, 0.1]); mesh(g, gBox(0.62, 0.05, 0.3), M.mat, [0, 0.045, 0.55]);
        mesh(g, gPad(0.40, 0.07, 0.5, 0.022), M.pad, [0, seatY - 0.035, -0.05]); mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, -0.05]);
        mesh(g, gBox(0.09, 1.3, 0.09), M.frame, [0, 0.65, -0.55]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.75]);
        var kp = mesh(g, gCyl(0.06, 0.06, 0.5, 20), M.pad, null, null, [0, 0, Math.PI / 2]), la = stick(g, 0.022, M.frame);
        return function (K) { var k = mid(K.J.kneeL, K.J.kneeR), p = add(k, [0, 0.075, -0.06]); kp.position.set(p[0], p[1], p[2]); aim(la, [0, 1.0, -0.5], p); };
      }
    });
  };
  MOVES["calf_raise~0"] = function () {
    var m = MOVES.leg_press(), al = 40 * DEG, d = [0, Math.sin(al), Math.cos(al)], P = [0, 0.40, 0], f0 = [0, d[2], -d[1]];
    var A0 = add(add(P, mul(d, 0.80)), [0.075, 0, 0]), B0 = add(A0, add(mul(d, 0.06), mul(f0, 0.10)));
    function legs(deg) {
      var ph = deg * DEG, fd = add(mul(f0, Math.cos(ph)), mul(d, Math.sin(ph))), up = add(mul(d, -Math.cos(ph)), mul(f0, Math.sin(ph)));
      return { a: sub(B0, add(mul(up, -0.06), mul(fd, 0.10))), fdir: fd, up: up, pole: [0.2, f0[1], f0[2]], toe: Math.max(0, deg) * 0.4 };
    }
    m.k0 = extend(m.k0, { legs: legs(-15) }); m.k1 = extend(m.k1, { legs: legs(38) }); m.tempo = [2, 1, 2];
    m.cues = [
      { t: "Hold the side handles, head and back stay against the pad", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Knees stay almost straight but never locked, they don't move", v: "elbow", pins: ["kneeL", "kneeR"] },
      { t: "Hips and back flat on the pad the whole time", v: "spine", pins: ["lowback", "hips"] },
      { t: "Only the balls of your feet on the lower edge of the platform, heels off", v: "feet", pins: ["footL", "footR"] },
      { t: "Press through the big toe up as high as you can and squeeze the calves", v: "side", pins: ["ankleL"] },
      { t: "Lower for 2 seconds into a full calf stretch", v: "tq", pins: ["ankleL"] }
    ];
    m.heat = { p: ["calves"], s: [] };
    return m;
  };
  derive("calf_raise~1", "calf_raise", function (m) {
    var hang = { g: [0.23, 0.80, 0.03], fwd: [0, -1, 0], pn: [-1, 0, 0], pole: [0.3, -1, -0.5], grip: GRIP }, wall = { g: [-0.28, 1.16, 0.34], fwd: [0, 0.1, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [-1, -0.2, -0.2] };
    eachKey(m, function (k) {
      return extend(k, { root: extend(k.root, { p: [0.05, k.root.p[1], k.root.p[2]] }), legL: k.legs, armL: hang, armR: wall,
        legR: { a: [-0.04, 0.50, -0.22], fdir: [0, -0.6, 0.8], up: [0, 0.8, 0.6], pole: [0, -0.2, 1] } });
    });
    m.build = function (scene, M) {
      var g = new T.Group(); scene.add(g);
      mesh(g, gBox(0.6, 0.14, 0.5), M.mat, [0.1, 0.07, 0.35]); mesh(g, gBox(0.08, 1.4, 0.08), M.frame, [-0.28, 0.7, 0.45]); mesh(g, gBox(0.3, 0.04, 0.3), M.frame, [-0.28, 0.02, 0.45]);
      var d = dumbbell(M); scene.add(d); return function (K) { putOn(d, K.gripL); };
    };
    m.cues = [
      { t: "Dumbbell in the same hand as the working leg, neutral grip; free hand lightly on a wall", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Working knee straight but not locked, the other foot hangs behind you", v: "elbow", pins: ["kneeL", "kneeR"] },
      { t: "Stand tall, hips level, no leaning toward the wall", v: "spine", pins: ["back", "hips"] },
      { t: "Ball of the foot on the step edge, heel drops below the step", v: "feet", pins: ["footL", "ankleR"] },
      { t: "Rise as high as you can, pause and squeeze the calf", v: "side", pins: ["ankleL"] },
      { t: "Lower for 2 seconds to a full stretch", v: "tq", pins: ["ankleL"] }
    ];
    return m;
  });

  /* glutes */
  MOVES["hip_thrust~0"] = function () {
    var m = thrustVar({ machine: true, a0: 30, a1: -4 });
    cue(m, "grip", "Hold the side handles, shoulders and upper back stay on the bench", ["gripL", "gripR"]);
    cue(m, "side", "Drive through the heels until shoulders, hips and knees line up, squeeze the glutes", ["hips", "kneeL"]);
    return m;
  };
  MOVES["hip_thrust~1"] = function () {
    var m = thrustVar({ floor: true, db: true, a0: 4, a1: -30 });
    cue(m, "grip", "Both hands hold one dumbbell on your hip crease, forearms relaxed", ["gripL", "gripR"]);
    cue(m, "spine", "Shoulder blades on the floor, chin tucked, ribs down: finish with a flat back, no overarching", ["lowback", "back", "head"]);
    cue(m, "tq", "Lower for 2 seconds until your hips almost touch the floor", ["hips"]);
    return m;
  };
  MOVES["hip_thrust~2"] = function () {
    var l = { a: [0.12, 0.08, 0.52], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.2, 1, 0.3], yaw: 12 }, r = { a: [-0.14, 0.60, 0.62], fdir: [0, 0.5, 0.85], up: [0, 0.85, -0.5], pole: [-0.1, 1, 0.1] };
    var m = thrustVar({ nobar: true, legL: l, legR: r, a0: 28, a1: -4 });
    cue(m, "grip", "Arms rest across your hips or on the floor, no pulling", ["gripL", "gripR"]);
    cue(m, "feet", "Planted foot flat under the knee, the other leg stays long and level with the thigh", ["footL", "footR"]);
    cue(m, "side", "Push through the planted heel until hips, shoulders and knee line up; keep the hips level", ["hips", "kneeL"]);
    return m;
  };

  /* ───────── alternatives: bodyweight, cable and free-weight variants with their own poses ───────── */
  function atShoulder(p, tgt) {
    var S = solve(extend(extend({ legs: { f: [0.11, 0], yaw: 8, pole: [0.1, 0, 1] } }, p), { root: extend(p.root, { p: [0, 0, 0] }) })).J.shoulderL;
    p.root = extend(p.root, { p: [0, tgt[1] - S[1], tgt[2] - S[2]] });
    return p;
  }
  function overBar(scene, M, y, w, z) {
    [1, -1].forEach(function (s) { mesh(scene, gBox(0.07, y + 0.15, 0.07), M.frame, [s * (w / 2 + 0.1), (y + 0.15) / 2, z]); mesh(scene, gBox(0.07, 0.04, 0.9), M.frame, [s * (w / 2 + 0.1), 0.02, z]); });
    mesh(scene, gCyl(0.017, 0.017, w + 0.2, 16), M.steel, [0, y, z], null, [0, 0, Math.PI / 2]);
  }
  function pullUp(o) {
    var barY = 2.2;
    function pose(sy, lean, pole) {
      var p = { root: { p: [0, 0, 0], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.4, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { g: [o.gx, barY, 0.02], fwd: [0, 1, 0], pn: o.pn, pole: pole, grip: GRIP } };
      atShoulder(p, [0, sy, -0.02]);
      var pel = p.root.p; p.legs = { a: add(pel, [0.07, -0.60, -0.32]), fdir: [0, -0.8, -0.6], up: [0, -0.6, 0.8], pole: [0.1, -0.3, 1] };
      return p;
    }
    return def({
      k0: pose(1.60, 0, [0.2, -1, -0.1]), k1: pose(1.93, -12, o.pole), tempo: [2, 1, 2],
      frame: { c: [0, 1.3, 0], r: 1.55 },
      views: { front: [0, 6, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [0, 6, 0.65, "elbowL"], spine: [90, 4, 0.9, "back"], feet: [60, 10, 0.5, "feet"] },
      cues: o.cues, heat: o.heat,
      build: function (scene, M) { overBar(scene, M, barY, o.gx * 2, 0.02); return function () {}; }
    });
  }
  MOVES["wide_pulldown~0"] = function () {
    return pullUp({ gx: 0.42, pn: [0, 0, 1], pole: [0.6, -1, -0.3], heat: { p: ["lats"], s: ["biceps", "back", "forearms"] }, cues: [
      { t: "Overhand grip, hands wider than your shoulders, thumbs wrapped around the bar", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows point down and out, drive them toward your hips", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Chest up, slight lean back, ribs down, no kicking or swinging", v: "spine", pins: ["back", "lowback"] },
      { t: "Legs hang together, knees bent and ankles crossed behind you", v: "feet", pins: ["footL", "footR"] },
      { t: "Pull until your chin clears the bar, shoulder blades down and back", v: "front", pins: ["head", "gripL"] },
      { t: "Lower for 2 seconds to straight arms (assisted: let the band or machine carry some weight)", v: "tq", pins: ["shoulderL"] }] });
  };
  MOVES["close_pulldown~0"] = function () {
    return pullUp({ gx: 0.17, pn: [0, 0, -1], pole: [0.0, -1, 0.6], heat: { p: ["lats", "biceps"], s: ["back", "forearms"] }, cues: [
      { t: "Underhand grip, palms face you, hands shoulder-width, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows travel down and slightly forward, close to your ribs", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Chest up to the bar, slight lean back, no swinging", v: "spine", pins: ["back", "lowback"] },
      { t: "Legs hang together, knees bent and ankles crossed behind you", v: "feet", pins: ["footL", "footR"] },
      { t: "Pull until your chin clears the bar and squeeze the biceps and lats", v: "front", pins: ["head", "gripL"] },
      { t: "Lower for 2 seconds to straight arms (assisted: use the band or machine)", v: "tq", pins: ["shoulderL"] }] });
  };
  MOVES["cable_crunch~2"] = function () {
    var barY = 2.2;
    function pose(lum, off) {
      var p = { root: { p: [0, 0, 0], r: [0, 0, 0] }, lumbar: [lum, 0, 0], thorax: [lum * 0.3, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { g: [0.25, barY, 0.02], fwd: [0, 1, 0], pn: [0, 0, 1], pole: [0.2, -1, -0.1], grip: GRIP } };
      atShoulder(p, [0, 1.57, -0.02]);
      var pel = p.root.p; p.legs = { a: add(pel, off), fdir: [0, -0.9, 0.2], up: [0, 0.2, 0.9], pole: [0.05, 0.5, 1] };
      return p;
    }
    return def({
      k0: pose(0, [0.07, -0.84, -0.05]), k1: pose(22, [0.07, -0.26, 0.40]), tempo: [2, 1, 2],
      frame: { c: [0, 1.25, 0.1], r: 1.55 },
      views: { front: [0, 6, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [0, 6, 0.65, "elbowL"], spine: [90, 4, 0.9, "belly"], feet: [60, 10, 0.5, "feet"] },
      cues: [
        { t: "Overhand grip a little wider than your shoulders, arms straight, shoulders pulled down", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Arms stay straight, you are not pulling with them", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Curl your pelvis up by rounding the lower back, don't just swing the legs", v: "spine", pins: ["belly", "lowback"] },
        { t: "Knees come up toward the chest, legs together", v: "side", pins: ["kneeL", "hips"] },
        { t: "Squeeze the abs hard at the top", v: "front", pins: ["belly"] },
        { t: "Lower for 2 seconds with no swinging", v: "tq", pins: ["hips"] }
      ],
      heat: { p: ["abs"], s: ["forearms"] },
      build: function (scene, M) { overBar(scene, M, barY, 0.5, 0.02); return function () {}; }
    });
  };
  MOVES["skullcrusher~2"] = function () {
    var barY = 1.12;
    function pose(sy, lean, pole) {
      var p = { root: { p: [0, 0, 0], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.5, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { g: [0.27, barY, 0.02], fwd: [0, -1, 0], pn: [-1, 0, 0], pole: pole, grip: GRIP } };
      atShoulder(p, [0, sy, 0.04]);
      var pel = p.root.p; p.legs = { a: add(pel, [0.07, -0.50, -0.42]), fdir: [0, -0.9, -0.4], up: [0, -0.4, 0.9], pole: [0.1, 0.1, 1] };
      return p;
    }
    return def({
      k0: pose(1.75, 6, [0.1, 0, -1]), k1: pose(1.51, 18, [0.25, 0.1, -1]), tempo: [2, 1, 2],
      frame: { c: [0, 1.15, 0], r: 1.4 },
      views: { front: [0, 6, 1.1], grip: [40, 14, 0.3, "gripL"], elbow: [90, 6, 0.6, "elbowL"], spine: [90, 4, 0.9, "back"], feet: [60, 10, 0.5, "feet"] },
      cues: [
        { t: "Grip the parallel bars, palms face in, arms straight and locked at the top", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows point back and stay close to your sides: this loads the triceps", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Stay fairly upright with the chest up, no shrugging into the ears", v: "spine", pins: ["back", "chest"] },
        { t: "Knees bent behind you, legs together and still", v: "feet", pins: ["footL", "kneeL"] },
        { t: "Lower until your elbows reach about 90°, no deeper than your shoulders allow", v: "side", pins: ["elbowL", "shoulderL"] },
        { t: "Press back up through the palms and squeeze the triceps (assisted: use the band or machine)", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["triceps"], s: ["chest", "delts"] },
      build: function (scene, M) {
        [1, -1].forEach(function (s) { mesh(scene, gCyl(0.02, 0.02, 1.1, 16), M.steel, [s * 0.27, barY, 0.05], [1, 1, 1], [Math.PI / 2, 0, 0]); [0.55, -0.45].forEach(function (z) { mesh(scene, gBox(0.07, barY, 0.07), M.frame, [s * 0.27, barY / 2, z]); }); mesh(scene, gBox(0.07, 0.04, 1.2), M.frame, [s * 0.27, 0.02, 0.05]); });
        return function () {};
      }
    });
  };
  MOVES["db_overhead_press~2"] = function () {
    function pose(th, g) {
      return { root: { p: [0, 0.78, 0], r: [th, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [20, 0, 0], head: [0, 0, 0], sh: [0, 0],
        arms: { g: g, fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.02, spread: 0.7, pole: [0.8, 0.3, -1] }, legs: { a: [0.12, 0.08, -0.40], fdir: [0, 0, 1], up: [0, 1, 0], pole: [0, 0.1, 1] } };
    }
    return def({
      k0: pose(114, [0.24, -0.012, 0.50]), k1: pose(150, [0.24, -0.012, 0.50]), tempo: [2, 1, 2],
      frame: { c: [0, 0.5, 0.05], r: 1.2 },
      views: { tq: [42, 16, 1], front: [0, 8, 0.9], side: [90, 3, 1], grip: [62, 38, 0.3, "gripL"], elbow: [12, 62, 0.5, "elbowL"], spine: [90, 4, 0.7, "hips"], feet: [128, 12, 0.4, "feet"] },
      cues: [
        { t: "Hands flat on the floor about shoulder-width, fingers forward", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows bend back and slightly out, about 45° from the body", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Hips high in an inverted V, back long and flat, not rounded", v: "spine", pins: ["hips", "back"] },
        { t: "Feet close to your hands, legs as straight as is comfortable", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower the top of your head toward the floor between your hands", v: "side", pins: ["head"] },
        { t: "Press up to straight arms, keeping the hips high", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["delts"], s: ["triceps", "chest"] },
      build: function (scene, M) { scene.add(floorMat(M, 0.9, 1.8, 0.1)); return function () {}; }
    });
  };
  MOVES["cable_pushdown~1"] = function () {
    var base = hinge([0, 0.865, -0.26], 52), S = solve(base).J.shoulderL, tb = norm([0, -0.45, -0.89]), E = add(S, mul(tb, 0.30));
    function key(f) { var W = add(E, mul(norm(f), 0.265)); return extend(base, { arms: { g: add(add(W, mul(norm(f), 0.078)), [-0.031, 0, 0]), fwd: f, pn: [-1, 0, 0], pole: [0.1, 1, -0.2], grip: GRIP } }); }
    return def({
      k0: key([0, -0.98, 0.2]), k1: key([0, -0.1, -0.99]), tempo: [2, 1, 2],
      frame: { c: [0, 0.85, -0.1], r: 1.35 },
      views: { grip: [40, 14, 0.3, "gripL"], elbow: [90, 6, 0.55, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Neutral grip, palms face your body, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Upper arms stay glued to your sides, parallel to your torso, elbows high", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Flat back at about 45–60°, neck long, hips pushed back", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Feet hip-width, knees soft", v: "feet", pins: ["footL", "footR", "kneeL"] },
        { t: "Straighten the elbows until the forearms are in line with your back, squeeze the triceps", v: "side", pins: ["gripL", "elbowL"] },
        { t: "Return for 2 seconds, only the forearms move", v: "tq", pins: ["elbowL"] }
      ],
      heat: { p: ["triceps"], s: ["delts", "back"] },
      build: function (scene, M) { return twoDB(M, scene); }
    });
  };

  /* overhead triceps, two hands */
  function overTwo(o) {
    var base = standing({ sh: [0, 0], head: [0, 0, 0] });
    function key(g, fwd, pn) { return extend(base, { arms: { g: g, fwd: fwd, pn: pn, pole: [0.15, 1, 0.2], grip: GRIP } }); }
    return def({
      k0: key([o.gx, 2.08, -0.03], [0, 1, 0], [0, 0, 1]), k1: key([o.gx, 1.58, -0.19], [0, -1, -0.15], [0, 0.15, -1]), tempo: [2, 1, 2],
      frame: { c: [0, 1.1, 0], r: 1.45 },
      views: { grip: [50, 20, 0.32, "gripL"], elbow: [0, 6, 0.6, "elbowL"], spine: [90, 4, 0.7, "lowback"], feet: [24, 12, 0.5, "feet"] },
      cues: o.cues, heat: { p: ["triceps"], s: ["delts"] }, build: o.build
    });
  }
  var OVC = [
    { t: "Both hands on the handle, thumbs wrapped, palms face up toward the ceiling at the top", v: "grip", pins: ["gripL", "gripR"] },
    { t: "Elbows point at the ceiling and stay close to your ears, never flaring wide", v: "elbow", pins: ["elbowL", "elbowR"] },
    { t: "Ribs down, glutes and core tight, do not lean back", v: "spine", pins: ["lowback", "belly"] },
    { t: "Feet hip-width, one foot slightly forward for balance", v: "feet", pins: ["footL", "footR"] },
    { t: "Lower behind your head until the forearms hang, then squeeze up to straight arms", v: "side", pins: ["elbowL", "gripL"] },
    { t: "Lower for 2 seconds, only the forearms move", v: "front", pins: ["gripL", "gripR"] }
  ];
  MOVES["overhead_ext~1"] = function () { return overTwo({ gx: 0.05, cues: OVC, build: function (scene, M) { var d = dumbbell(M); scene.add(d); return function (K) { var p = mid(K.gripL.p, K.gripR.p); putOn(d, K.gripL); d.position.set(p[0], p[1], p[2]); }; } }); };
  MOVES["overhead_ext~2"] = function () { return overTwo({ gx: 0.11, cues: OVC.map(function (c) { return c.v === "grip" ? { t: "Narrow overhand grip on the EZ bar, thumbs wrapped, palms face forward", v: "grip", pins: c.pins } : c; }), build: barOnly(ezBar) }); };
  MOVES["overhead_ext~0"] = function () {
    var m = overTwo({ gx: 0.07, cues: OVC.map(function (c) { return c.v === "grip" ? { t: "Hold the rope ends beside your head, palms face each other", v: "grip", pins: c.pins } : c; }), build: function (scene, M) { var tw = tower(scene, M, 0, -0.9, 0, 0.16), vh = vHandle(scene, M); return function (K) { vh(K, tw.pul, [0, 0.08, -0.1]); }; } });
    m.views = extend(m.views, { front: [24, 8, 1] });
    return m;
  };

  /* rear delts and face pull */
  MOVES["machine_reverse_fly~0"] = function () {
    var base = hinge([0, 0.865, -0.26], 62), S = solve(base).J.shoulderL;
    function key(g, fwd, pn, pole) { return extend(base, { arms: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    return def({
      k0: key([S[0] + 0.03, S[1] - 0.64, S[2] + 0.05], [0, -1, 0], [-1, 0, 0], [0.3, 0, 1]), k1: key([S[0] + 0.66, S[1] - 0.02, S[2] - 0.06], [1, 0, 0], [0, -1, 0], [0.1, 0.5, 0.3]), tempo: [2, 1, 3],
      frame: { c: [0, 0.9, -0.05], r: 1.4 },
      views: { front: [0, 10, 1], grip: [40, 14, 0.3, "gripL"], elbow: [0, 40, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Palms face each other at the bottom, little fingers turn up as the arms rise", v: "grip", pins: ["gripL", "gripR"] },
        { t: "A soft elbow bend that stays fixed, lead with the elbows out to the sides", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Flat back at about 60°, neck long, chest lifted, no jerking", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Feet hip-width, knees soft, weight mid-foot", v: "feet", pins: ["footL", "footR"] },
        { t: "Raise to shoulder height and squeeze the rear delts and upper back", v: "top", pins: ["gripL", "gripR"] },
        { t: "Lower for 3 seconds under control", v: "tq", pins: ["elbowL"] }
      ],
      heat: { p: ["delts"], s: ["back", "traps"] }, build: function (scene, M) { return twoDB(M, scene); }
    });
  };
  MOVES["machine_reverse_fly~1"] = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0] });
    function key(l, r) { return extend(base, { armL: extend({ pn: [0, -1, 0], pole: [0.2, 0.4, 0.3], grip: GRIP }, l), armR: extend({ pn: [0, -1, 0], pole: [-0.2, 0.4, 0.3], grip: GRIP }, r) }); }
    return def({
      k0: key({ g: [-0.14, 1.32, 0.44], fwd: [0, 0, 1] }, { g: [0.14, 1.32, 0.38], fwd: [0, 0, 1] }), k1: key({ g: [0.70, 1.36, -0.02], fwd: [1, 0, -0.1] }, { g: [-0.70, 1.36, -0.02], fwd: [-1, 0, -0.1] }), tempo: [2, 1, 3],
      frame: { c: [0, 1.0, 0.1], r: 1.45 },
      views: { front: [0, 8, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [0, 40, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Cables cross: each hand holds the opposite handle, palms face down, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "A soft elbow bend that stays fixed, elbows lead out and back", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Stand tall with the chest up, no leaning back or shrugging", v: "spine", pins: ["back", "shoulderL"] },
        { t: "Feet hip-width, knees soft", v: "feet", pins: ["footL", "footR"] },
        { t: "Pull the handles apart to shoulder height and squeeze the shoulder blades", v: "top", pins: ["gripL", "gripR"] },
        { t: "Return for 3 seconds, hands cross in front of you", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["delts"], s: ["back", "traps"] },
      build: function (scene, M) {
        var tl = tower(scene, M, 0.95, 0, -Math.PI / 2, 1.45), tr = tower(scene, M, -0.95, 0, Math.PI / 2, 1.45), ha = strBar(M, 0.1, 0), hb = strBar(M, 0.1, 0); scene.add(ha); scene.add(hb);
        return function (K) { putOn(ha, K.gripL); putOn(hb, K.gripR); tr.run(K.gripL.p); tl.run(K.gripR.p); };
      }
    });
  };
  MOVES["machine_reverse_fly~2"] = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0] });
    function key(g, fwd, pole) { return extend(base, { arms: { g: g, fwd: fwd, pn: [-1, 0, 0], pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.11, 1.52, 0.60], [0, 0.1, 1], [0.3, -1, 0]), k1: key([0.19, 1.60, 0.12], [-0.3, 0.5, 0.8], [1, 0.3, -0.3]), tempo: [2, 1, 2],
      frame: { c: [0, 1.05, 0.2], r: 1.5 },
      views: { front: [24, 8, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [0, 50, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Hold the rope ends, thumbs toward you, palms face each other", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows high and wide, level with or above your hands", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Stand tall, ribs down, no leaning back to cheat the pull", v: "spine", pins: ["back", "head"] },
        { t: "Feet hip-width, a small step back so the cable stays tight", v: "feet", pins: ["footL", "footR"] },
        { t: "Pull the rope toward your face and split the ends apart beside your ears", v: "top", pins: ["gripL", "gripR", "head"] },
        { t: "Return for 2 seconds to straight arms", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["delts"], s: ["back", "traps"] },
      build: function (scene, M) { var tw = tower(scene, M, 0, 0.95, Math.PI, 1.75), vh = vHandle(scene, M); return function (K) { vh(K, tw.pul, [0, 0.03, 0.12]); }; }
    });
  };

  /* chest fly variants */
  MOVES["machine_fly~0"] = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0], armR: { g: [-0.22, 0.98, 0.02], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [-1, -0.3, -0.3] }, legs: { f: [0.13, 0.2], yaw: 10, pole: [0.1, 0, 1] } });
    function key(g, fwd, pole) { return extend(base, { armL: { g: g, fwd: fwd, pn: [-1, 0, 0], pole: pole, grip: GRIP } }); }
    return def({
      k0: key([0.82, 1.38, 0.06], [1, 0, 0.12], [0.1, -0.4, -0.5]), k1: key([0.03, 1.30, 0.55], [0, 0, 1], [0.3, -0.4, -0.3]), tempo: [2, 1, 3],
      frame: { c: [0.2, 1.0, 0.2], r: 1.45 },
      views: { front: [0, 8, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [0, 40, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Neutral grip on the single handle, thumb on top, palm facing in", v: "grip", pins: ["gripL"] },
        { t: "A soft elbow bend that stays fixed, sweep the arm in a wide arc", v: "elbow", pins: ["elbowL"] },
        { t: "Chest up, ribs down, a slight forward lean, no twisting the torso", v: "spine", pins: ["back", "chest"] },
        { t: "Staggered stance: one foot a step forward for balance", v: "feet", pins: ["footL", "footR"] },
        { t: "Bring the hand across to the center of your chest and squeeze", v: "top", pins: ["gripL", "chest"] },
        { t: "Open slowly for 3 seconds until your chest is stretched", v: "front", pins: ["gripL"] }
      ],
      heat: { p: ["chest"], s: ["delts", "biceps"] },
      build: function (scene, M) { var tw = tower(scene, M, 0.95, 0, -Math.PI / 2, 1.4), h = strBar(M, 0.12, 0); scene.add(h); return function (K) { putOn(h, K.gripL); tw.run(K.gripL.p); }; }
    });
  };
  MOVES["machine_fly~1"] = function () {
    var m = pressVar(0, { db: true }), S = solve(m.k0).J.shoulderL;
    function key(g, fwd, pn, pole) { return extend(m.k0, { arms: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    m.k0 = key([0.10, S[1] + 0.62, S[2] + 0.02], [0, 1, 0], [-1, 0, 0], [0.3, -1, 0]); m.k1 = key([S[0] + 0.58, S[1] - 0.05, S[2] - 0.02], [1, 0, 0], [0, 1, 0], [0.3, -1, 0]);
    m.tempo = [2, 1, 3];
    cue(m, "grip", "Neutral grip, palms face each other at the top, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "elbow", "A soft elbow bend that stays fixed, elbows point out and slightly down", ["elbowL", "elbowR"]);
    cue(m, "side", "Open in a wide arc until the dumbbells are level with your chest", ["chest", "gripL"]);
    cue(m, "tq", "Squeeze the chest and bring the dumbbells back together over your chest", ["gripL", "gripR"]);
    return m;
  };
  MOVES["machine_fly~2"] = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0] });
    function key(g, fwd, pn) { return extend(base, { arms: { g: g, fwd: fwd, pn: pn, pole: [0.2, -0.4, -0.3], grip: GRIP } }); }
    return def({
      k0: key([0.80, 1.36, 0.08], [1, 0, 0.15], [0, 1, 0]), k1: key([0.09, 1.30, 0.55], [0, 0, 1], [-1, 0, 0]), tempo: [2, 1, 3],
      frame: { c: [0, 1.0, 0.1], r: 1.5 },
      views: { front: [0, 8, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [0, 40, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Hold the band handles, palms face forward then in, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "A soft elbow bend that stays fixed, sweep the arms in a wide arc", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Chest up, ribs down, step forward so the band is tight at the start", v: "spine", pins: ["back", "chest"] },
        { t: "Staggered stance for balance, knees soft", v: "feet", pins: ["footL", "footR"] },
        { t: "Bring the hands together in front of your chest and squeeze", v: "top", pins: ["gripL", "gripR"] },
        { t: "Open slowly for 3 seconds, hands level with your chest", v: "front", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["chest"], s: ["delts"] },
      build: function (scene, M) {
        [1, -1].forEach(function (s) { mesh(scene, gBox(0.08, 1.9, 0.08), M.frame, [s * 1.0, 0.95, -0.2]); mesh(scene, gBox(0.4, 0.04, 0.4), M.frame, [s * 1.0, 0.02, -0.2]); });
        var f = bandBuild(function () { return [1.0, 1.36, -0.2]; }, function () { return [-1.0, 1.36, -0.2]; }); return f(scene, M);
      }
    });
  };

  /* back: cable and band */
  MOVES["wide_pulldown~1"] = function () {
    var base = hinge([0, 0.93, -0.05], 18), S = solve(base).J.shoulderL;
    function key(g, fwd, pn) { return extend(base, { arms: { g: g, fwd: fwd, pn: pn, pole: [0.3, 0.2, 0.3], grip: GRIP } }); }
    return def({
      k0: key([0.20, S[1] + 0.40, S[2] + 0.38], [0, 0.7, 0.7], [0, -0.7, 0.7]), k1: key([0.20, S[1] - 0.56, S[2] + 0.14], [0, -0.98, 0.15], [0, -0.15, -0.98]), tempo: [2, 1, 2],
      frame: { c: [0, 1.0, 0.2], r: 1.5 },
      views: { front: [24, 8, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [90, 6, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Overhand grip, hands shoulder-width on the bar, palms face down, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Arms stay almost straight, a tiny elbow bend that never changes", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Small hip hinge (about 20°), flat back, ribs down, chest proud", v: "spine", pins: ["back", "lowback"] },
        { t: "Feet hip-width, knees soft, weight mid-foot", v: "feet", pins: ["footL", "footR"] },
        { t: "Sweep the bar down in an arc to your thighs and squeeze the lats", v: "side", pins: ["gripL", "back"] },
        { t: "Return for 2 seconds until you feel a big lat stretch overhead", v: "front", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["lats"], s: ["back", "abs"] },
      build: function (scene, M) { var tw = tower(scene, M, 0, 0.9, Math.PI, 1.95), bar = strBar(M, 0.5, 0); scene.add(bar); return function (K) { placeBar(bar, K); tw.run(mid(K.gripL.p, K.gripR.p)); }; }
    });
  };
  derive("wide_pulldown~2", "wide_pulldown", function (m) {
    m.build = function (scene, M) {
      mesh(scene, gPad(0.4, 0.07, 0.4, 0.022), M.pad, [0, 0.435, 0]); mesh(scene, gBox(0.07, 0.4, 0.07), M.frame, [0, 0.2, 0]); mesh(scene, gBox(0.6, 0.04, 0.06), M.frame, [0, 0.02, 0]);
      mesh(scene, gBox(0.07, 2.3, 0.07), M.frame, [0, 1.15, 0.30]); mesh(scene, gBox(0.07, 0.04, 0.6), M.frame, [0, 2.3, 0.28]);
      var f = bandBuild(function () { return [0.12, 2.28, 0.30]; }, function () { return [-0.12, 2.28, 0.30]; }); return f(scene, M);
    };
    cue(m, "grip", "Hold the band handles wider than your shoulders, palms face forward, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "feet", "Feet flat, sit or kneel tall, band anchored overhead and slightly in front", ["footL", "footR"]);
    return m;
  });
  MOVES["close_pulldown~2"] = function () {
    var base = { root: { p: [0, 0.50, 0], r: [-6, 0, 0] }, lumbar: [-3, 0, 0], thorax: [-2, 0, 0], neck: [4, 0, 0], head: [2, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
      legs: { a: [0.15, 0.10, -0.40], fdir: [0, 0, -1], up: [0, -1, 0], pole: [0, 0.1, 1] } }, S = solve(base).J.shoulderL;
    var rest = { g: [-0.12, 0.64, 0.14], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [-1, -0.3, -0.3] };
    function key(g, fwd, pole) { return extend(base, { armL: { g: g, fwd: fwd, pn: [-1, 0, 0], pole: pole, grip: GRIP }, armR: rest }); }
    return def({
      k0: key([S[0] + 0.02, S[1] + 0.40, S[2] + 0.32], [0, 0.8, 0.6], [0.2, -1, 0.2]), k1: key([0.14, S[1] - 0.10, S[2] + 0.17], [0, 0.9, 0.4], [0.2, -1, -0.6]), tempo: [2, 1, 2],
      frame: { c: [0, 0.8, 0.1], r: 1.4 },
      views: { front: [24, 8, 1.1], grip: [40, 14, 0.3, "gripL"], elbow: [90, 6, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [150, 18, 0.55, "feet"] },
      cues: [
        { t: "Neutral grip on the handle, thumb wrapped, palm faces in", v: "grip", pins: ["gripL"] },
        { t: "Drive the elbow down and in toward your ribs", v: "elbow", pins: ["elbowL"] },
        { t: "Tall spine with a slight lean back, ribs down, no twisting", v: "spine", pins: ["back", "lowback"] },
        { t: "Kneel hip-width with the hips stacked over the knees", v: "feet", pins: ["kneeL", "footL"] },
        { t: "Pull the elbow beside your ribs and squeeze the lat", v: "side", pins: ["gripL", "elbowL"] },
        { t: "Return for 2 seconds to a full overhead stretch", v: "front", pins: ["gripL"] }
      ],
      heat: { p: ["lats"], s: ["biceps", "back"] },
      build: function (scene, M) { scene.add(floorMat(M, 0.8, 1.2, -0.2)); var tw = tower(scene, M, 0, 0.9, Math.PI, 1.95), h = strBar(M, 0.12, 0); scene.add(h); return function (K) { putOn(h, K.gripL); tw.run(K.gripL.p); }; }
    });
  };

  /* abs */
  MOVES["cable_crunch~0"] = function () {
    var seatY = 0.47;
    function pose(lx, th) {
      var p = { root: { p: [0, seatY + 0.098, -0.03], r: [0, 0, 0] }, lumbar: [lx, 0, 0], thorax: [th, 0, 0], neck: [lx * 0.3, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { f: [0.2, 0.44], yaw: 12, pole: [0.35, 0.4, 1] } };
      var K = solve(p), q = K.thorax.q;
      p.arms = { g: add(K.J.chest, qrot(q, [0.15, 0.08, 0.06])), fwd: qrot(q, [0, 0.5, 0.85]), pn: [-1, 0, 0], pole: qrot(q, [0.4, -1, -0.4]), grip: GRIP };
      return p;
    }
    return def({
      k0: pose(0, 0), k1: pose(20, 26), tempo: [2, 1, 2],
      frame: { c: [0, 0.8, 0.1], r: 1.35 },
      views: { front: [20, 8, 1.1], grip: [30, 14, 0.3, "gripL"], elbow: [30, 10, 0.6, "elbowL"], spine: [90, 4, 0.8, "belly"], feet: [30, 12, 0.5, "feet"] },
      cues: [
        { t: "Hold the handles at your shoulders and keep them there, don't pull with the arms", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows point down and in toward your knees", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Round the spine, ribs toward hips: crunch with the abs, not by hinging at the hips", v: "spine", pins: ["belly", "lowback"] },
        { t: "Feet hooked under the rollers or flat, knees at about 90°", v: "feet", pins: ["footL", "footR"] },
        { t: "Squeeze the abs hard at the bottom", v: "side", pins: ["belly", "head"] },
        { t: "Return for 2 seconds, keep the abs tight", v: "front", pins: ["belly"] }
      ],
      heat: { p: ["abs"], s: [] },
      build: function (scene, M) {
        mesh(scene, gPad(0.40, 0.07, 0.42, 0.022), M.pad, [0, seatY - 0.035, 0.1]); mesh(scene, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, 0.1]);
        mesh(scene, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, 0.45]); mesh(scene, gBox(0.07, 0.045, 1.4), M.frame, [0, 0.022, -0.2]); mesh(scene, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.9]);
        mesh(scene, gBox(0.09, 1.5, 0.09), M.frame, [0, 0.75, -0.5]); mesh(scene, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.72]);
        var pad = mesh(scene, gPad(0.34, 0.1, 0.2, 0.03), M.pad), la = stick(scene, 0.022, M.frame), lb = stick(scene, 0.022, M.frame);
        return function (K) { var c = K.J.chest; pad.position.set(c[0], c[1] + 0.02, c[2] + 0.06); aim(la, [0.22, 1.0, 0.1], [c[0] + 0.2, c[1] + 0.06, c[2] + 0.05]); aim(lb, [-0.22, 1.0, 0.1], [c[0] - 0.2, c[1] + 0.06, c[2] + 0.05]); };
      }
    });
  };
  MOVES["cable_crunch~1"] = function () {
    function pose(lx, th) {
      var p = { root: { p: [0, 0.56, 0], r: [-115, 0, 0] }, lumbar: [lx, 0, 0], thorax: [th, 0, 0], neck: [lx * 0.2, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { a: [0.12, 0.84, 0.50], fdir: [0, 0.4, 0.9], up: [0, 0.9, -0.4], pole: [0.1, 1, 0.3] } };
      var K = solve(p), q = K.thorax.q;
      p.arms = { g: add(K.J.head, qrot(q, [0.15, -0.01, -0.02])), fwd: qrot(q, [0, 0.9, 0.3]), pn: qrot(q, [-1, 0, 0]), pole: qrot(q, [0.3, -1, 0.6]), grip: GRIP };
      return p;
    }
    return def({
      k0: pose(0, 0), k1: pose(32, 42), tempo: [2, 1, 2],
      frame: { c: [0, 0.6, 0.1], r: 1.0 },
      views: { front: [0, 14, 1.1], grip: [40, 14, 0.3, "gripL"], elbow: [90, 10, 0.6, "elbowL"], spine: [90, 4, 0.8, "belly"], feet: [30, 18, 0.55, "feet"] },
      cues: [
        { t: "Hands lightly beside your ears or crossed on your chest, never pulling on the neck", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows stay wide and still, chin off the chest", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Curl your ribs toward your hips and keep the lower back on the bench", v: "spine", pins: ["belly", "lowback"] },
        { t: "Feet hooked under the pads, knees bent about 90°", v: "feet", pins: ["footL", "kneeL"] },
        { t: "Squeeze the abs at the top, shoulder blades just off the bench", v: "side", pins: ["belly", "head"] },
        { t: "Lower for 2 seconds under control", v: "tq", pins: ["belly"] }
      ],
      heat: { p: ["abs"], s: [] },
      build: function (scene, M) {
        var a = -25 * DEG; mesh(scene, gPad(0.34, 0.08, 1.25, 0.025), M.pad, [0, 0.50, -0.05], null, [a, 0, 0]);
        mesh(scene, gBox(0.07, 0.5, 0.07), M.frame, [0, 0.25, 0.45]); mesh(scene, gBox(0.07, 0.4, 0.07), M.frame, [0, 0.2, -0.55]); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, 0.45]); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, -0.55]);
        mesh(scene, gCyl(0.045, 0.045, 0.3, 16), M.pad, [0, 0.74, 0.62], null, [0, 0, Math.PI / 2]); mesh(scene, gCyl(0.045, 0.045, 0.3, 16), M.pad, [0, 0.68, 0.74], null, [0, 0, Math.PI / 2]);
        return function () {};
      }
    });
  };
  MOVES["cable_pushdown~0"] = function () {
    var m = pressMachine({ lean: 4, slope: 0, over: false, heat: { p: ["triceps"], s: ["chest", "delts"] }, cues: [
      { t: "Grip the handles with palms down or in, wrists straight", v: "grip", pins: ["gripL", "gripR"] },
      { t: "Elbows stay tight to your sides and point back", v: "elbow", pins: ["elbowL", "elbowR"] },
      { t: "Sit tall with your back on the pad, shoulders down, chest up", v: "spine", pins: ["back", "lowback"] },
      { t: "Feet flat, belt or lap bar fastened if the machine has one", v: "feet", pins: ["footL", "footR"] },
      { t: "Press down until the arms are fully straight and squeeze the triceps", v: "side", pins: ["gripL", "elbowL"] },
      { t: "Return for 2 seconds until the elbows reach about 90°", v: "tq", pins: ["elbowL"] }] });
    var S = solve(m.k0).J.shoulderL;
    function arms(g, pole) { return { g: g, fwd: [0, 0, 1], pn: [0, -1, 0], pole: pole, grip: GRIP }; }
    m.k0 = extend(m.k0, { arms: arms([0.25, S[1] - 0.32, S[2] + 0.12], [0.3, 0, -1]) }); m.k1 = extend(m.k1, { arms: arms([0.24, S[1] - 0.60, S[2] + 0.04], [0.3, 0, -1]) });
    return m;
  };

  /* ───────── alternatives, part four: rows, hinges, curls ───────── */
  function slabAt(parent, mat, w, h, l, c, ny) { var m = mesh(parent, gPad(w, h, l, 0.022), mat, c), q = qbasis([1, 0, 0], ny, cross([1, 0, 0], ny)); m.quaternion.set(q[0], q[1], q[2], q[3]); return m; }
  function orientZ(o, dir) { var x = norm(cross([0, 1, 0], dir)), y = cross(dir, x), q = qbasis(x, y, dir); o.quaternion.set(q[0], q[1], q[2], q[3]); }

  derive("barbell_row~0", "barbell_row", function (m) {
    eachKey(m, function (k) { return armsOf(k, { g: [0.10, k.arms.g[1], k.arms.g[2]], pn: [-1, 0, 0] }); });
    m.build = function (scene, M) {
      var anc = [0, 0.07, 1.15], bar = stick(scene, 0.02, M.steel, 12), h = strBar(M, 0.2, 0), pg = new T.Group(); scene.add(h); scene.add(pg);
      mesh(scene, gBox(0.14, 0.14, 0.14), M.frame, anc); mesh(scene, gBox(0.6, 0.03, 0.6), M.frame, [0, 0.015, anc[2]]);
      mesh(pg, gCyl(0.16, 0.16, 0.04, 28), M.plate, [0.09, 0, 0], null, [Math.PI / 2, 0, 0]); mesh(pg, gCyl(0.16, 0.16, 0.04, 28), M.plate, [-0.09, 0, 0], null, [Math.PI / 2, 0, 0]);
      return function (K) {
        var p = mid(K.gripL.p, K.gripR.p), d = norm(sub(p, anc));
        aim(bar, anc, add(p, mul(d, 0.30))); h.position.set(p[0], p[1], p[2]);
        var pc = add(anc, mul(d, 0.30)); pg.position.set(pc[0], pc[1], pc[2]); orientZ(pg, d);
      };
    };
    cue(m, "grip", "Neutral grip on the V handle, palms face each other, thumbs wrapped", ["gripL", "gripR"]);
    cue(m, "elbow", "Elbows travel back and up close to the ribs, about 30–45° from the body", ["elbowL", "elbowR"]);
    cue(m, "feet", "Straddle the bar, feet hip-width, knees softly bent", ["footL", "footR"]);
    cue(m, "side", "Pull the handle to your upper stomach and squeeze the shoulder blades", ["gripL", "back"]);
    return m;
  });

  /* 45° back extension */
  MOVES["db_rdl~1"] = function () {
    var P = [0, 0.95, 0], L = [0, -0.707, -0.707], A = add(P, mul(L, 0.86));
    function pose(H) {
      var p = { root: { p: P, r: [45, 0, 0] }, lumbar: [H * 0.45, 0, 0], thorax: [H * 0.55, 0, 0], neck: [-H * 0.25, 0, 0], head: [-H * 0.1, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.09, A[1], A[2]], fdir: [0, -0.707, 0.707], up: [0, 0.707, 0.707], pole: [0, -0.707, 0.707] } };
      var K = solve(p), q = K.thorax.q, c = K.J.chest;
      /* arms crossed: flat hands rest on the opposite shoulders' front, fingers pointing up and across */
      p.armL = { g: add(c, qrot(q, [-0.07, 0.10, 0.155])), fwd: qrot(q, [-1, 0.5, 0]), pn: qrot(q, [0, 0, -1]), flat: true, curl: 0.12, spread: 0.1, pole: qrot(q, [0.3, -1, 0.5]) };
      p.armR = { g: add(c, qrot(q, [0.07, 0.04, 0.175])), fwd: qrot(q, [1, 0.5, 0]), pn: qrot(q, [0, 0, -1]), flat: true, curl: 0.12, spread: 0.1, pole: qrot(q, [-0.3, -1, 0.5]) };
      return p;
    }
    return def({
      k0: pose(75), k1: pose(0), tempo: [2, 1, 2],
      frame: { c: [0, 0.65, 0.05], r: 1.55 },
      views: { front: [0, 10, 1.2], grip: [40, 14, 0.4, "gripL"], elbow: [90, 8, 0.6, "elbowL"], spine: [90, 4, 0.9, "back"], feet: [150, 18, 0.55, "feet"] },
      cues: [
        { t: "Arms crossed over your chest (or hold a plate there), hands stay put", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows stay relaxed and out of the way", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Pad sits just below the hip crease, spine flat from head to tailbone, neck neutral", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Feet flat against the plate, ankles locked under the roller, legs straight with a soft knee", v: "feet", pins: ["footL", "footR"] },
        { t: "Hinge forward at the hips, back flat, until you feel a hamstring stretch", v: "side", pins: ["hips", "back"] },
        { t: "Squeeze the glutes to rise until your body is in one straight line, no arching past it", v: "tq", pins: ["hips"] }
      ],
      heat: { p: ["glutes", "hams"], s: ["lowback"] },
      build: function (scene, M) {
        var n = [0, 0.707, 0.707], ud = [0, -0.707, 0.707];
        slabAt(scene, M.pad, 0.40, 0.09, 0.42, add(P, mul(ud, 0.12)), ud);
        var pg = add(A, mul(L, 0.08)); slabAt(scene, M.pad, 0.40, 0.07, 0.30, pg, norm(L));
        [1, -1].forEach(function (s) {
          var a = [s * 0.22, 0.04, 0.12], b = add(P, [s * 0.22, 0.02, -0.10]), c = [s * 0.22, 0.04, A[2] - 0.30], d = [s * 0.22, pg[1], pg[2]];
          var r1 = stick(scene, 0.03, M.frame, 10), r2 = stick(scene, 0.03, M.frame, 10), r3 = stick(scene, 0.03, M.frame, 10); aim(r1, a, [s * 0.22, P[1] - 0.14, P[2] - 0.04]); aim(r2, c, d); aim(r3, [s * 0.22, 0.04, 0.12], [s * 0.22, 0.04, A[2] - 0.30]);
        });
        return function () {};
      }
    });
  };

  /* cable pull-through */
  MOVES["db_rdl~2"] = function () {
    var p0 = hinge([0, 0.94, -0.02], 4), p1 = hinge([0, 0.855, -0.28], 62), S1 = solve(p1).J.shoulderL;
    function key(b, g) { return extend(b, { arms: { g: g, fwd: [0, -1, 0.1], pn: [-1, 0, 0], pole: [0.3, 0, -1], grip: GRIP } }); }
    return def({
      k0: key(p0, [0.07, 0.78, 0.08]), k1: key(p1, [0.07, S1[1] - 0.565 - 0.04, S1[2] - 0.12]), tempo: [3, 1, 2],
      frame: { c: [0, 0.85, -0.15], r: 1.4 },
      views: { grip: [40, 14, 0.3, "gripL"], elbow: [60, 6, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Hold the rope ends in front of your hips, palms face each other, arms straight", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows stay locked, the arms only hang, they do not pull", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Flat back from head to tailbone, chest proud, hips push straight back", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Face away from the stack, feet wider than hip-width, knees soft", v: "feet", pins: ["footL", "footR", "kneeL"] },
        { t: "Push your hips back until the hamstrings stretch, the rope runs between your legs", v: "side", pins: ["hips", "gripL"] },
        { t: "Drive the hips forward to stand tall and squeeze the glutes", v: "tq", pins: ["hips"] }
      ],
      heat: { p: ["glutes", "hams"], s: ["lowback"] },
      build: function (scene, M) { var tw = tower(scene, M, 0, -0.95, 0, 0.18), vh = vHandle(scene, M); return function (K) { vh(K, tw.pul, [0, -0.02, -0.08]); }; }
    });
  };

  /* preacher curl machine */
  MOVES["cable_curl~1"] = function () {
    var base = seated(0.47, 6), S = solve(base).J.shoulderL, ud = [0, -0.707, 0.707], n = [0, 0.707, 0.707], E = add(S, mul(ud, 0.30));
    function key(f, pn) { var W = add(E, mul(norm(f), 0.343)); return extend(base, { arms: { g: W, fwd: f, pn: pn, pole: [0.3, -0.4, 0.3], grip: GRIP } }); }
    return def({
      k0: key(ud, [0, 0.707, 0.707]), k1: key([0, 0.99, -0.10], [0, 0.1, -0.99]), tempo: [2, 1, 2],
      frame: { c: [0, 1.0, 0.1], r: 1.3 },
      views: { front: [20, 10, 1.1], grip: [34, 16, 0.32, "gripL"], elbow: [90, 8, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [30, 12, 0.5, "feet"] },
      cues: [
        { t: "Underhand grip on the bar, hands shoulder-width, palms up, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Upper arms stay flat on the pad, elbows just off the edge and pointing forward", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Sit tall with the chest against the pad, no hunching over the bar", v: "spine", pins: ["back", "chest"] },
        { t: "Feet flat on the floor, knees at about 90°", v: "feet", pins: ["footL", "footR"] },
        { t: "Curl up until the forearms touch the biceps and squeeze", v: "side", pins: ["gripL", "elbowL"] },
        { t: "Lower for 2 seconds until the arms are almost straight, never dropping into the bottom", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["biceps"], s: ["forearms"] },
      build: function (scene, M) {
        slabAt(scene, M.pad, 0.36, 0.08, 0.62, add(add(S, mul(ud, 0.30)), mul(n, -0.10)), n);
        mesh(scene, gPad(0.40, 0.07, 0.42, 0.022), M.pad, [0, 0.435, -0.02]); mesh(scene, gBox(0.07, 0.38, 0.07), M.frame, [0, 0.2, -0.02]);
        mesh(scene, gBox(0.07, 0.8, 0.07), M.frame, add(S, [0, -0.62, 0.06])); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, 0.5]); mesh(scene, gBox(0.07, 0.04, 1.3), M.frame, [0, 0.02, 0.0]); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, -0.5]);
        var b = ezBar(M); scene.add(b); return function (K) { placeBar(b, K); };
      }
    });
  };

  /* Bayesian cable curl */
  MOVES["incline_db_curl~0"] = function () {
    var base = standing({ sh: [0, 0], head: [0, 0, 0], armR: { g: [-0.22, 0.98, 0.02], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [-1, -0.3, -0.3] }, legs: { f: [0.13, 0.2], yaw: 10, pole: [0.1, 0, 1] } }), S = solve(base).J.shoulderL;
    function key(g, fwd, pn, pole) { return extend(base, { armL: { g: g, fwd: fwd, pn: pn, pole: pole, grip: GRIP } }); }
    return def({
      k0: key([S[0] + 0.02, S[1] - 0.50, S[2] - 0.30], [0, -0.86, -0.5], [0, 0.5, 0.86], [0.3, -0.5, -0.8]), k1: key([S[0] + 0.02, S[1] - 0.04, S[2] + 0.23], [0, 0.72, 0.69], [0, 0.69, -0.72], [0.3, -1, -0.2]), tempo: [2, 1, 2],
      frame: { c: [0, 1.0, -0.1], r: 1.4 },
      views: { front: [0, 8, 1.1], grip: [40, 14, 0.3, "gripL"], elbow: [90, 8, 0.6, "elbowL"], spine: [90, 4, 0.7, "back"], feet: [24, 12, 0.5, "feet"] },
      cues: [
        { t: "Underhand grip on the single handle, palm faces forward, wrist straight", v: "grip", pins: ["gripL"] },
        { t: "Start with the elbow behind your body for a deep biceps stretch, then keep it still", v: "elbow", pins: ["elbowL"] },
        { t: "Stand tall with a slight forward lean, ribs down, no swinging the torso", v: "spine", pins: ["back", "lowback"] },
        { t: "Face away from the stack, staggered stance, front knee slightly bent", v: "feet", pins: ["footL", "footR"] },
        { t: "Curl up and forward until the forearm touches the biceps", v: "side", pins: ["gripL", "elbowL"] },
        { t: "Lower for 2 seconds, let the elbow travel back into the stretch", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["biceps"], s: ["forearms"] },
      build: function (scene, M) { var tw = tower(scene, M, 0, -0.95, 0, 0.2), h = strBar(M, 0.1, 0); scene.add(h); return function (K) { putOn(h, K.gripL); tw.run(K.gripL.p); }; }
    });
  };

  /* chest supported row */
  MOVES["db_row~0"] = function () {
    var a = 38 * DEG, t = [0, Math.sin(a), Math.cos(a)], n = [0, Math.cos(a), -Math.sin(a)];
    function pose(top) {
      var p = { root: { p: [0, 0, 0], r: [52, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-8, 0, 0], head: [-4, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { f: [0.11, 0], yaw: 8, pole: [0.1, 0, 1] } };
      var K = solve(p); p.root.p = sub([0, 1.12, 0.10], K.J.chest); K = solve(p);
      var S = K.J.shoulderL, P = p.root.p, g = top ? [S[0] + 0.08, S[1] - 0.30, S[2] - 0.16] : [S[0] + 0.05, S[1] - 0.63, S[2] + 0.03];
      p.armL = { g: g, fwd: top ? [0, -0.6, -0.8] : [0, -1, 0.05], pn: [-1, 0, 0], pole: [0.5, 0, -1], grip: GRIP };
      p.armR = { g: [-g[0], g[1], g[2]], fwd: top ? [0, -0.6, -0.8] : [0, -1, 0.05], pn: [1, 0, 0], pole: [-0.5, 0, -1], grip: GRIP };
      p.legs = { a: [0.14, 0.08, P[2] - 0.22], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.1, 0.3, 1] };
      return p;
    }
    var K0 = solve(pose(0)), ch = K0.J.chest;
    return def({
      k0: pose(0), k1: pose(1), tempo: [2, 1, 2],
      frame: { c: [0, 0.75, 0.0], r: 1.5 },
      views: { tq: [40, 16, 1], front: [20, 10, 1.1], side: [90, 4, 1], back: [-150, 20, 1], top: [0, 76, 0.95], grip: [50, 20, 0.34, "gripL"], elbow: [90, 10, 0.7, "elbowL"], spine: [90, 6, 0.8, "back"], feet: [150, 18, 0.55, "feet"] },
      cues: [
        { t: "Neutral grip on both dumbbells, thumbs wrapped, wrists straight", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows travel back and up close to your ribs, about 45° from the body", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Chest and belly stay on the bench, neck long, head in line with the spine, no lifting off", v: "spine", pins: ["head", "back", "chest"] },
        { t: "Feet planted behind the bench, hip-width, knees soft", v: "feet", pins: ["footL", "footR"] },
        { t: "Pull both weights to your hips and squeeze the shoulder blades together", v: "side", pins: ["gripL", "back"] },
        { t: "Lower for 2 seconds to straight arms for a full stretch", v: "tq", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["lats", "back"], s: ["biceps", "traps"] },
      build: function (scene, M) {
        var c = add(ch, mul(t, -0.0));
        slabAt(scene, M.pad, 0.32, 0.09, 0.75, add(add(ch, mul(n, -0.05)), mul(t, -0.08)), n);
        var top = add(ch, mul(t, 0.50)), low = add(ch, mul(t, -0.45));
        [1, -1].forEach(function (s) { var r = stick(scene, 0.03, M.frame, 10); aim(r, [s * 0.18, 0.03, low[2] + 0.1], [s * 0.18, low[1] - 0.12, low[2] + 0.05]); var r2 = stick(scene, 0.03, M.frame, 10); aim(r2, [s * 0.18, 0.03, top[2] - 0.02], [s * 0.18, top[1] - 0.12, top[2] - 0.04]); });
        mesh(scene, gBox(0.5, 0.04, 0.07), M.frame, [0, 0.02, low[2] + 0.1]); mesh(scene, gBox(0.5, 0.04, 0.07), M.frame, [0, 0.02, top[2] - 0.02]); mesh(scene, gBox(0.07, 0.04, top[2] - low[2] + 0.2), M.frame, [0.18, 0.02, (top[2] + low[2]) / 2]);
        return twoDB(M, scene);
      }
    });
  };

  /* inverted row */
  MOVES["db_row~2"] = function () {
    var barY = 1.05, zb = -0.46, zA = 0.85, dl = 0.84;
    function pose(bd) {
      var b = bd * DEG, t = [0, Math.sin(b), -Math.cos(b)], A = [0, 0.10, zA], P = add(A, mul(t, dl));
      return { root: { p: P, r: [-(90 - bd), 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0],
        arms: { g: [0.22, barY, zb], fwd: [0, 1, 0], pn: [0, 0, 1], pole: [0.3, -1, 0.2], grip: GRIP },
        legs: { a: [0.09, A[1], A[2]], fdir: [0, 1, 0.3], up: [0, 0.3, -1], pole: [0, 1, 0.2] } };
    }
    return def({
      k0: pose(13), k1: pose(31), tempo: [2, 1, 2],
      frame: { c: [0, 0.65, 0.15], r: 1.6 },
      views: { front: [0, 12, 1.2], grip: [40, 20, 0.34, "gripL"], elbow: [90, 8, 0.7, "elbowL"], spine: [90, 4, 0.95, "hips"], feet: [160, 20, 0.55, "feet"] },
      cues: [
        { t: "Overhand grip a little wider than your shoulders, thumbs wrapped", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Elbows point down and back at about 45° from your body", v: "elbow", pins: ["elbowL", "elbowR"] },
        { t: "Body in one straight line from head to heels: glutes tight, ribs down, hips never sag", v: "spine", pins: ["head", "hips", "back"] },
        { t: "Heels on the floor, toes pulled up, legs straight (bend the knees to make it easier)", v: "feet", pins: ["footL", "footR"] },
        { t: "Pull your chest to the bar and squeeze the shoulder blades", v: "side", pins: ["chest", "gripL"] },
        { t: "Lower for 2 seconds until the arms are straight", v: "tq", pins: ["gripL"] }
      ],
      heat: { p: ["lats", "back"], s: ["biceps", "traps", "abs"] },
      build: function (scene, M) { overBar(scene, M, barY, 0.5, zb); return function () {}; }
    });
  };

  /* ───────── alternatives, part five: squats, wall sit, hamstring work on the floor ───────── */
  function lerp1(a, b, u) { return a + (b - a) * u; }
  function sqCues(o) {
    return [
      { t: o.grip, v: "grip", pins: ["gripL", "gripR"] },
      { t: o.elbow, v: "elbow", pins: ["elbowL", "elbowR", "kneeL"] },
      { t: o.spine, v: "spine", pins: ["head", "back", "lowback"] },
      { t: o.feet, v: "feet", pins: ["footL", "footR", "kneeL"] },
      { t: o.down, v: "side", pins: ["kneeL", "hips"] },
      { t: o.up, v: "tq", pins: ["footL", "footR"] }
    ];
  }
  /* a squat: ankles fixed, pelvis travels from standing to a seated depth */
  function mkSquat(o) {
    var A = o.a || [0.15, 0.08, 0.0];
    function pose(u) {
      var P = [0, lerp1(o.hip0[0], o.hip1[0], u), lerp1(o.hip0[1], o.hip1[1], u)], lean = lerp1(o.lean0, o.lean1, u);
      var p = { root: { p: P, r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.35, 0, 0], head: [-lean * 0.2, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
        legs: { a: [A[0], A[1], A[2]], fdir: [0.2, o.toe || 0, 1], up: [0, 1, -(o.toe || 0)], pole: [0.15, 0.25, 1] } };
      if (o.arms) { var K = solve(p), r = o.arms(K, p, u); for (var k in r) p[k] = r[k]; }
      return p;
    }
    return def({
      k0: pose(0), k1: pose(1), tempo: o.tempo || [2, 1, 2],
      frame: o.frame || { c: [0, 0.8, 0.0], r: 1.5 },
      views: extend({ front: [0, 8, 1.15], grip: [40, 14, 0.34, "gripL"], elbow: [30, 10, 0.7, "kneeL"], spine: [90, 4, 0.9, "back"], feet: [26, 14, 0.5, "feet"] }, o.views || {}),
      cues: o.cues, heat: o.heat, build: o.build
    });
  }

  /* hack squat */
  MOVES["leg_press~0"] = function () {
    var la = 20 * DEG, t = [0, Math.cos(la), -Math.sin(la)], n = [0, Math.sin(la), Math.cos(la)], s0 = [0, 0.84, -0.24], sd = 0.36;
    var P0 = s0, P1 = [0, s0[1] - sd * Math.cos(la), s0[2] - sd * Math.sin(la)];
    return mkSquat({
      a: [0.15, 0.18, 0.26], hip0: [P0[1], P0[2]], hip1: [P1[1], P1[2]], lean0: -20, lean1: -20, toe: 0,
      frame: { c: [0, 0.85, -0.1], r: 1.6 },
      views: { tq: [48, 14, 1], front: [20, 12, 1.2], side: [90, 4, 1], grip: [50, 20, 0.34, "gripL"], elbow: [30, 10, 0.7, "kneeL"], spine: [100, 6, 0.8, "lowback"], feet: [20, 22, 0.55, "feet"] },
      arms: function (K, p) { var q = K.pelvis.q; return { armL: { g: add(p.root.p, qrot(q, [0.27, 0.30, 0.08])), fwd: qrot(q, [0, 0, 1]), pn: qrot(q, [-1, 0, 0]), pole: qrot(q, [0.3, -0.3, -1]), grip: GRIP }, armR: { g: add(p.root.p, qrot(q, [-0.27, 0.30, 0.08])), fwd: qrot(q, [0, 0, 1]), pn: qrot(q, [1, 0, 0]), pole: qrot(q, [-0.3, -0.3, -1]), grip: GRIP } }; },
      cues: sqCues({ grip: "Hold the handles beside your hips, shoulders tight under the pads", elbow: "Knees track over your toes, pointing the same way as your feet, never caving in", spine: "Back and hips flat on the pad, chest up, tailbone stays on the pad", feet: "Feet shoulder-width on the platform, toes slightly out, heels flat", down: "Lower until your thighs are about parallel to the platform", up: "Drive up through the whole foot and stop just short of locking the knees" }),
      heat: { p: ["quads", "glutes"], s: ["hams", "calves"] },
      build: function (scene, M) {
        [1, -1].forEach(function (s) { var r = stick(scene, 0.035, M.frame, 10); aim(r, [s * 0.46, 0.06, -0.10], [s * 0.46, 1.85, -0.10 - 1.79 * Math.tan(la)]); mesh(scene, gBox(0.07, 0.04, 1.0), M.frame, [s * 0.46, 0.02, 0.0]); });
        mesh(scene, gBox(0.9, 0.05, 0.07), M.frame, [0, 0.02, 0.45]); mesh(scene, gBox(0.9, 0.05, 0.07), M.frame, [0, 0.02, -0.55]);
        slabAt(scene, M.steel, 0.70, 0.05, 0.55, [0, 0.12, 0.26], norm([0, 0.9, 0.2]));
        var pad = mesh(scene, gPad(0.38, 0.09, 0.80, 0.025), M.pad), sl = mesh(scene, gPad(0.16, 0.06, 0.22, 0.02), M.pad), sr = mesh(scene, gPad(0.16, 0.06, 0.22, 0.02), M.pad), q = qbasis([1, 0, 0], n, cross([1, 0, 0], n)); pad.quaternion.set(q[0], q[1], q[2], q[3]);
        var hl = mesh(scene, gCyl(0.016, 0.016, 0.16, 14), M.rubber, null, null, [Math.PI / 2, 0, 0]), hr = mesh(scene, gCyl(0.016, 0.016, 0.16, 14), M.rubber, null, null, [Math.PI / 2, 0, 0]);
        return function (K) {
          var h = K.J.hips, c = add(add(h, mul(t, 0.28)), mul(n, -0.16)); pad.position.set(c[0], c[1], c[2]);
          var a = K.J.shoulderL, b = K.J.shoulderR; sl.position.set(a[0], a[1] + 0.07, a[2] - 0.0); sr.position.set(b[0], b[1] + 0.07, b[2] - 0.0);
          hl.position.set(K.gripL.p[0], K.gripL.p[1], K.gripL.p[2]); hr.position.set(K.gripR.p[0], K.gripR.p[1], K.gripR.p[2]);
        };
      }
    });
  };

  /* back squat */
  MOVES["leg_press~1"] = function () {
    return mkSquat({
      hip0: [0.945, 0.0], hip1: [0.62, -0.30], lean0: 0, lean1: 40,
      frame: { c: [0, 0.85, -0.1], r: 1.6 },
      arms: function (K, p) { var q = K.thorax.q, bp = add(K.thorax.p, qrot(q, [0, 0.265, -0.09])); return { armL: { g: add(bp, [0.38, 0, 0]), fwd: [0, 0.8, 0.6], pn: [0, 0, 1], pole: [0.4, -1, -0.8], grip: GRIP }, armR: { g: add(bp, [-0.38, 0, 0]), fwd: [0, 0.8, 0.6], pn: [0, 0, 1], pole: [-0.4, -1, -0.8], grip: GRIP } }; },
      cues: sqCues({ grip: "Hands just outside the shoulders, bar on the upper traps, wrists straight, elbows under the bar", elbow: "Knees track over the toes, never caving in, hips go back and down together", spine: "Chest up, neutral spine, brace your core, eyes forward, no rounding in the bottom", feet: "Feet shoulder-width, toes slightly out, weight mid-foot, heels stay down", down: "Sit down between your hips until the thighs reach parallel or just below", up: "Drive up through the whole foot, chest first, squeeze the glutes at the top" }),
      heat: { p: ["quads", "glutes"], s: ["hams", "lowback", "abs"] },
      build: function (scene, M) {
        [1, -1].forEach(function (s) { mesh(scene, gBox(0.07, 2.0, 0.07), M.frame, [s * 0.62, 1.0, -0.55]); mesh(scene, gBox(0.07, 0.04, 0.9), M.frame, [s * 0.62, 0.02, -0.3]); mesh(scene, gBox(0.07, 0.04, 0.5), M.frame, [s * 0.62, 0.45, -0.3]); });
        mesh(scene, gBox(1.24, 0.07, 0.07), M.frame, [0, 2.0, -0.55]);
        var b = barbell(M); scene.add(b); return function (K) { placeBar(b, K); };
      }
    });
  };
  /* goblet squat, plain and heel-elevated */
  function gobletVar(heel) {
    var hy = heel ? 0.05 : 0;
    return mkSquat({
      a: [0.15, 0.08 + hy, 0.0], toe: heel ? -0.25 : 0, hip0: [0.945 + hy, 0.0], hip1: [0.60 + hy, heel ? -0.14 : -0.22], lean0: 0, lean1: heel ? 20 : 30,
      frame: { c: [0, 0.8, 0.05], r: 1.45 },
      /* the top plate sits in two cupped hands: palms up under the plate, fingers curling round its rim, thumbs along the inside */
      arms: function (K) { var q = K.thorax.q, c = K.J.chest; function h(sx) { return { g: add(c, qrot(q, [sx * 0.066, -0.004, 0.142 + sx * 0.014])), fwd: qrot(q, [-sx, -0.08, 0.16]), pn: qrot(q, [0, 1, 0]), flat: true, curl: 0.1, spread: 0.1, pole: qrot(q, [sx * 0.4, -1, -0.3]) }; } return { armL: h(1), armR: h(-1) }; },
      cues: sqCues({ grip: "Cup the top plate of one dumbbell with both hands and hold it against your chest", elbow: heel ? "Knees travel well forward over the toes, tracking the same way as your feet" : "Knees track over the toes, elbows point down and inside the knees at the bottom", spine: "Torso stays tall, chest up, neutral spine, eyes forward", feet: heel ? "Heels rest on a plate or wedge, feet shoulder-width, toes slightly out" : "Feet shoulder-width, toes slightly out, weight mid-foot", down: heel ? "Sit straight down, let the knees drift forward so the quads do the work" : "Sit down between your hips until the thighs reach parallel or lower", up: "Drive up through the whole foot and squeeze the glutes at the top" }),
      heat: { p: ["quads"], s: ["glutes", "abs"] },
      build: function (scene, M) {
        var d = dumbbell(M); d.scale.set(1.15, 1.15, 1.15); scene.add(d);
        if (heel) [1, -1].forEach(function (s) { mesh(scene, gBox(0.13, 0.05, 0.28), M.mat, [s * 0.15, 0.025, 0.02]); });
        return function (K) { var q = K.thorax.q, c = add(K.J.chest, qrot(q, [0, -0.07, 0.14])), x = qrot(q, [0, 1, 0]), y = qrot(q, [0, 0, 1]), z = cross(x, y), qq = qbasis(x, y, z); d.position.set(c[0], c[1], c[2]); d.quaternion.set(qq[0], qq[1], qq[2], qq[3]); };
      }
    });
  }
  MOVES["leg_press~2"] = function () { return gobletVar(false); };
  MOVES["leg_extension~0"] = function () { return gobletVar(true); };

  /* Bulgarian split squat */
  MOVES["leg_extension~1"] = function () {
    var fa = [0.10, 0.08, 0.32], ra = [-0.10, 0.51, -0.46];
    function pose(P, lean) {
      var p = { root: { p: P, r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.35, 0, 0], head: [-lean * 0.2, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
        legL: { a: fa, fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.1, 0.3, 1] }, legR: { a: ra, fdir: [0, 0, -1], up: [0, -1, 0], pole: [-0.1, 0.5, 1] } };
      var S = solve(p).J.shoulderL; p.arms = { g: [S[0] + 0.03, S[1] - 0.62, S[2] + 0.02], fwd: [0, -1, 0], pn: [-1, 0, 0], pole: [0.3, 0, -1], grip: GRIP };
      return p;
    }
    return def({
      k0: pose([0, 0.93, 0.25], 6), k1: pose([0, 0.64, 0.22], 16), tempo: [2, 1, 2],
      frame: { c: [0, 0.75, -0.05], r: 1.55 },
      views: { front: [0, 8, 1.15], grip: [40, 14, 0.34, "gripL"], elbow: [30, 10, 0.7, "kneeL"], spine: [90, 4, 0.9, "back"], feet: [26, 14, 0.5, "feet"] },
      cues: [
        { t: "Hold a dumbbell in each hand, arms hang straight with the palms facing in", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Front knee tracks over the middle toes and never caves in", v: "elbow", pins: ["kneeL"] },
        { t: "Torso tall with a small forward lean, chest up, neutral spine, hips square", v: "spine", pins: ["head", "back", "hips"] },
        { t: "Front foot flat about two feet out, back foot laces down on the bench", v: "feet", pins: ["footL", "footR"] },
        { t: "Drop straight down until the front thigh is about parallel, back knee nearly touches the floor", v: "side", pins: ["kneeL", "hips"] },
        { t: "Drive up through the whole front foot, hips stay level", v: "tq", pins: ["footL"] }
      ],
      heat: { p: ["quads", "glutes"], s: ["hams", "calves"] },
      build: function (scene, M) {
        mesh(scene, gPad(0.34, 0.1, 0.9, 0.025), M.pad, [-0.10, 0.45, -0.52]); mesh(scene, gBox(0.07, 0.4, 0.07), M.frame, [-0.10, 0.2, -0.80]); mesh(scene, gBox(0.07, 0.4, 0.07), M.frame, [-0.10, 0.2, -0.25]); mesh(scene, gBox(0.5, 0.04, 0.07), M.frame, [-0.10, 0.02, -0.80]); mesh(scene, gBox(0.5, 0.04, 0.07), M.frame, [-0.10, 0.02, -0.25]);
        return twoDB(M, scene);
      }
    });
  };

  /* wall sit */
  MOVES["leg_extension~2"] = function () {
    function pose(hy, lean) {
      var p = { root: { p: [0, hy, -0.12], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.14, 0.08, 0.32], fdir: [0.15, 0, 1], up: [0, 1, 0], pole: [0.1, 0.3, 1] } };
      if (lean) { p.arms = { g: [0.21, hy + 0.08, 0.10], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [1, -0.3, -0.3] }; }
      return p;
    }
    return def({
      k0: pose(0.80, false), k1: pose(0.57, true), tempo: [3, 2, 3],
      frame: { c: [0, 0.7, 0.0], r: 1.4 },
      views: { front: [0, 8, 1.15], grip: [50, 20, 0.34, "gripL"], elbow: [60, 10, 0.7, "kneeL"], spine: [90, 4, 0.9, "back"], feet: [26, 14, 0.5, "feet"] },
      cues: [
        { t: "Hands rest on your thighs or hang by your sides, never push on the knees", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees stack right over the ankles, pointing the same way as your toes", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Back and glutes flat against the wall, ribs down, head resting back", v: "spine", pins: ["head", "back", "lowback"] },
        { t: "Feet hip-width and a big step from the wall, heels flat", v: "feet", pins: ["footL", "footR"] },
        { t: "Slide down until your thighs are parallel to the floor and hold 30–45 seconds", v: "side", pins: ["kneeL", "hips"] },
        { t: "Breathe steadily, stand up by pressing through the whole foot", v: "tq", pins: ["footL", "footR"] }
      ],
      heat: { p: ["quads"], s: ["glutes", "calves"] },
      build: function (scene, M) { mesh(scene, gBox(1.6, 2.2, 0.08), M.frame, [0, 1.1, -0.31]); mesh(scene, gPad(1.0, 0.02, 1.2, 0.01), M.mat, [0, 0.01, 0.3]); return function () {}; }
    });
  };

  /* stability ball leg curl */
  MOVES["leg_curl~1"] = function () {
    var phi = 19, A0 = [0, 0.58, 0.95], A1 = [0, 0.58, 0.64];
    var t = [0, -Math.sin(phi * DEG), -Math.cos(phi * DEG)], P = add(A0, mul(mul(t, -1), -0.86));
    P = [0, A0[1] - Math.sin(phi * DEG) * 0.86 * -1, 0];
    P = [0, 0.58 - Math.sin(phi * DEG) * 0.86, 0.95 - Math.cos(phi * DEG) * 0.86];
    function pose(A) {
      var p = { root: { p: P, r: [-(90 + phi), 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.09, A[1], A[2]], fdir: [0, 1, 0.3], up: [0, 0.3, -1], pole: [0, 1, 0.3] } };
      var S = solve(p).J.shoulderL; p.arms = { g: [S[0] + 0.10, 0.03, S[2] + 0.60], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [1, -0.2, 0] };
      return p;
    }
    return def({
      k0: pose(A0), k1: pose(A1), tempo: [2, 1, 2],
      frame: { c: [0, 0.4, 0.2], r: 1.5 },
      views: { tq: [145, 24, 1], front: [180, 14, 1.2], side: [90, 4, 1], grip: [140, 30, 0.4, "gripL"], elbow: [60, 10, 0.7, "kneeL"], spine: [90, 6, 0.9, "hips"], feet: [150, 20, 0.55, "feet"] },
      cues: [
        { t: "Arms flat on the floor by your sides, palms down, for balance", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees point at the ceiling, bend them and pull the ball toward your glutes", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Lift your hips so the body forms one straight line from shoulders to heels, hips stay high the whole time", v: "spine", pins: ["hips", "back", "lowback"] },
        { t: "Heels on top of the ball, toes pulled toward the shins", v: "feet", pins: ["footL", "footR"] },
        { t: "Roll the ball in as far as you can and squeeze the hamstrings", v: "side", pins: ["kneeL", "ankleL"] },
        { t: "Roll back out for 2 seconds with the hips still lifted", v: "tq", pins: ["ankleL"] }
      ],
      heat: { p: ["hams"], s: ["glutes", "calves", "abs"] },
      build: function (scene, M) {
        scene.add(floorMat(M, 0.9, 2.2, 0.2)); var ball = mesh(scene, gSphere(), M.pad, null, [0.30, 0.30, 0.30]);
        return function (K) { var a = mid(K.J.ankleL, K.J.ankleR); ball.position.set(0, 0.29, a[2] + 0.02); };
      }
    });
  };

  /* Nordic hamstring curl */
  MOVES["leg_curl~2"] = function () {
    var kn = [0.10, 0.045, 0.0], thigh = 0.44;
    function pose(g, hands) {
      var gr = g * DEG, u = [0, Math.cos(gr), Math.sin(gr)], P = add([0, kn[1], kn[2]], mul(u, thigh));
      var p = { root: { p: P, r: [g, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-g * 0.3, 0, 0], head: [-g * 0.2, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.10, 0.10, -0.40], fdir: [0, 0, -1], up: [0, -1, 0], pole: [0, -0.8, 0.6] } };
      var S = solve(p).J.shoulderL; p.arms = hands ? { g: [S[0] + 0.04, 0.04, S[2] + 0.40], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [1, 0.2, -0.2] } : { g: [S[0] + 0.02, S[1] - 0.25, S[2] + 0.28], fwd: [0, 0.3, 1], pn: [0, -0.3, 1], flat: true, curl: 0.1, spread: 0.3, pole: [1, -0.5, -0.5] };
      return p;
    }
    return def({
      k0: pose(8, false), k1: pose(72, true), tempo: [4, 1, 2],
      frame: { c: [0, 0.5, 0.2], r: 1.6 },
      views: { front: [0, 14, 1.2], grip: [50, 20, 0.34, "gripL"], elbow: [60, 10, 0.7, "kneeL"], spine: [90, 4, 0.95, "back"], feet: [150, 18, 0.55, "feet"] },
      cues: [
        { t: "Hands stay in front of the chest, ready to catch the floor when you can't hold on", v: "grip", pins: ["gripL", "gripR"] },
        { t: "Knees pad down on a mat, thighs vertical to start", v: "elbow", pins: ["kneeL", "kneeR"] },
        { t: "Body stays in one straight line from knees to head: glutes tight, hips never fold", v: "spine", pins: ["head", "hips", "back"] },
        { t: "Ankles anchored under a pad or held by a partner, toes tucked down", v: "feet", pins: ["footL", "footR"] },
        { t: "Lower forward as slowly as you can, the hamstrings brake the fall (advanced)", v: "side", pins: ["hips", "kneeL"] },
        { t: "Catch yourself with your hands and push back up, then curl up again", v: "tq", pins: ["gripL", "gripR"] }
      ],
      heat: { p: ["hams"], s: ["glutes", "calves", "abs"] },
      build: function (scene, M) {
        scene.add(floorMat(M, 0.9, 1.9, -0.05)); mesh(scene, gPad(0.5, 0.08, 0.14, 0.025), M.pad, [0, 0.085, -0.40]); mesh(scene, gBox(0.07, 0.2, 0.07), M.frame, [0.3, 0.12, -0.45]); mesh(scene, gBox(0.07, 0.2, 0.07), M.frame, [-0.3, 0.12, -0.45]); mesh(scene, gBox(0.7, 0.04, 0.07), M.frame, [0, 0.02, -0.45]);
        return function () {};
      }
    });
  };

  /* ───────── software renderer: when the browser has no WebGL, the same scene is drawn by a small z-buffer rasteriser ───────── */
  var SOFT = false, SW = { cv: null, cx: null, id: null, u32: null, z: null, w: 0, h: 0, sx: new Float32Array(1), sy: null, sz: null, cr: null, cg: null, cb: null, ok: null, n: 0 };
  function hex3(h) { return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
  function smx(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function fst(m, w) { return Math.min(1, Math.max(0, m / w + 0.5)); }
  function swBuf(w, h) {
    if (!SW.cv) { SW.cv = document.createElement("canvas"); SW.cx = SW.cv.getContext("2d"); }
    if (SW.w !== w || SW.h !== h) { SW.cv.width = w; SW.cv.height = h; SW.id = SW.cx.createImageData(w, h); SW.u32 = new Uint32Array(SW.id.data.buffer); SW.z = new Float32Array(w * h); SW.w = w; SW.h = h; }
  }
  function swScratch(n) {
    if (SW.n >= n) return;
    var m = Math.max(n, 4096); SW.sx = new Float32Array(m); SW.sy = new Float32Array(m); SW.sz = new Float32Array(m); SW.cr = new Float32Array(m); SW.cg = new Float32Array(m); SW.cb = new Float32Array(m); SW.ok = new Uint8Array(m); SW.n = m;
  }
  /* the cloth, hair and beard colours, evaluated per vertex from the rest position (same masks as the GPU shader) */
  function swPaint(kind, x, y, z, th, tu) {
    var skin = hex3(SKIN), dark = kind === "body" ? hex3(CLOTH) : hex3(HAIR), X = Math.abs(x), Y = y, Z = z, i;
    if (kind === "body") {
      var t = smx(-0.045, 0.0, Z), ex = X / (0.076 + 0.004 * t), ey = (Y - 1.505) / (0.062 + 0.043 * t), neck = (Math.sqrt(ex * ex + ey * ey) - 1.0) * 0.08;
      var edge = 0.132 + 0.083 * smx(1.450, 1.305, Y), arm = Y > 1.265 ? edge - X : 1.0;
      var tank = Math.min(Math.min(neck, arm), Math.min(0.215 - X, Math.min(Y - 0.96, 1.56 - Y)));
      var along = (X - th[0]) * tu[0] + (Y - th[1]) * tu[1] + (Z - th[2]) * tu[2];
      var shorts = Math.min(Math.min(1.050 - Y, 0.222 - along), 0.26 - X), c = fst(Math.max(tank, shorts), 0.006);
      var band = fst(Math.min(Math.min(1.050 - Y, Y - 1.024), shorts), 0.006) * 0.09, out = [];
      for (i = 0; i < 3; i++) out.push(skin[i] + ((dark[i] + band) - skin[i]) * c);
      return out;
    }
    function hl(z) { if (z < -0.040) return 1.650 + 0.040 * Math.min(1, Math.max(0, (z + 0.080) / 0.040)); if (z < 0.0) return 1.690 + 0.032 * (z + 0.040) / 0.040; if (z < 0.040) return 1.722 + 0.020 * z / 0.040; return 1.742 + 0.010 * Math.min(1, Math.max(0, (z - 0.040) / 0.026)); }
    function bl(z) { if (z < 0.012) return 1.722 - 0.038 * Math.min(1, Math.max(0, (z + 0.016) / 0.028)); if (z < 0.035) return 1.684 - 0.028 * (z - 0.012) / 0.023; if (z < 0.060) return 1.656 - 0.009 * (z - 0.035) / 0.025; return 1.647 + 0.006 * Math.min(1, Math.max(0, (z - 0.060) / 0.025)); }
    var wob = 0.0016 * Math.sin(X * 330 + Z * 190) * Math.sin(Z * 260 - Y * 140);
    var hair = smx(-0.002, 0.014, Y - hl(Z) + wob), lx = X / 0.018, ly = (Y - 1.640) / 0.0056;
    var lips = Z > 0.07 ? fst((1 - lx * lx - ly * ly) * 0.005, 0.002) : 0;
    var beard = smx(-0.002, 0.011, bl(Z) - Y + wob) * smx(-0.030, -0.016, Z) * 0.92 * (1 - lips);
    var brow = Z > 0.06 ? fst(Math.min(0.0027 - Math.abs(Y - (1.7125 - 0.07 * Math.abs(X - 0.03))), Math.min(X - 0.012, 0.052 - X)), 0.002) * 0.88 : 0;
    var ex2 = (X - 0.031) / 0.0088, ey2 = (Y - 1.694) / 0.0050, eye = Z > 0.06 ? fst((1 - ex2 * ex2 - ey2 * ey2) * 0.004, 0.002) : 0;
    var dk = Math.max(hair, Math.max(beard, brow)), strand = 0.86 + 0.14 * Math.sin((Y + Z * 0.55) * 1500 + Math.sin(X * 260) * 2.2), col = [], sk2 = [skin[0] * 0.86, skin[1] * 0.70, skin[2] * 0.68];
    for (i = 0; i < 3; i++) { var cc = skin[i] + (sk2[i] - skin[i]) * lips; cc = cc + (dark[i] * strand - cc) * dk; col.push(cc + ([0.012, 0.009, 0.008][i] - cc) * eye); }
    return col;
  }
  function swBase(geo, kind) {
    if (geo.__sw) return geo.__sw;
    var F = window.GYM3D_FIG, P = geo.attributes.position.array, n = P.length / 3, off = kind === "head" ? figGeo().headOff : [0, 0, 0], th = F.body.rest.thighL.p, tu = qrot(F.body.rest.thighL.q, [0, 1, 0]), base = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { var c = swPaint(kind, P[i * 3] + off[0], P[i * 3 + 1] + off[1], P[i * 3 + 2] + off[2], th, tu); base[i * 3] = c[0]; base[i * 3 + 1] = c[1]; base[i * 3 + 2] = c[2]; }
    return (geo.__sw = base);
  }
  var SWMAT = null;
  function swMatRGB(m) { return m.__rgb || (m.__rgb = hex3(m.color.getHex())); }
  function swRender(st) {
    var w = st.pw, h = st.ph; if (w < 2 || h < 2) return;
    var ss = QUAL.ss, bw = Math.max(96, Math.round(Math.min(w, QUAL.cap) * ss)), bh = Math.max(64, Math.round(bw * h / w));
    swBuf(bw, bh);
    var sc = st.scene, cam = st.cam3, Z = SW.z, U32 = SW.u32, ctx = st.ctx;
    sc.updateMatrixWorld(true); cam.updateMatrixWorld(true);
    var VP = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), e = VP.elements;
    /* lights */
    var Ls = [], amb = 0.46, gnd = 0.62, ci = st.def.frame.c;
    sc.traverse(function (o) {
      if (o.isDirectionalLight) { var tp = o.target ? o.target.position : new T.Vector3(), d = [o.position.x - tp.x, o.position.y - tp.y, o.position.z - tp.z], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1; Ls.push([d[0] / l, d[1] / l, d[2] / l, 0.27 * o.intensity]); }
      else if (o.isHemisphereLight) amb = 0.34 * o.intensity;
    });
    Z.fill(Infinity); U32.fill(0);
    var NEAR = 1e-4, fig = st.fig, Uh = fig.U, heatCol = hex3(Uh.uHeatCol.value.getHex()), holdCol = hex3(Uh.uHoldCol.value.getHex()), uHeat = Uh.uHeat.value, uHold = Uh.uHold.value;
    function shade(nx, ny, nz) {
      var I = amb * (gnd + (1 - gnd) * (0.5 * ny + 0.5)), k, d;
      for (k = 0; k < Ls.length; k++) { d = nx * Ls[k][0] + ny * Ls[k][1] + nz * Ls[k][2]; if (d > 0) I += d * Ls[k][3]; }
      return I;
    }
    var tris = 0;
    sc.traverseVisible(function (o) {
      if (!o.isMesh) return;
      var m = o.material; if (!m || !m.isMeshStandardMaterial) return;
      var g = o.geometry, pa = g.attributes.position, na = g.attributes.normal; if (!pa || !na) return;
      var P = pa.array, N = na.array, n = pa.count, mw = o.matrixWorld.elements, det = o.matrixWorld.determinant();
      swScratch(n);
      var sx = SW.sx, sy = SW.sy, sz = SW.sz, cr = SW.cr, cg = SW.cg, cb = SW.cb, ok = SW.ok, i, kind = o.userData && o.userData.swKind, base = kind ? swBase(g, kind) : null, rgb = kind ? null : swMatRGB(m), metal = m.metalness || 0;
      var gain = 1 - 0.35 * metal;
      var Dk = null, SI = null, SWt = null, nm = null;
      if (o.isSkinnedMesh) {
        o.skeleton.update();
        var bm = o.skeleton.boneMatrices, nb = o.skeleton.bones.length, tmp = new T.Matrix4(), tmp2 = new T.Matrix4(); Dk = new Float32Array(nb * 16);
        for (var b = 0; b < nb; b++) { tmp.fromArray(bm, b * 16); tmp2.multiplyMatrices(o.bindMatrixInverse, tmp); tmp.multiplyMatrices(tmp2, o.bindMatrix); tmp2.multiplyMatrices(o.matrixWorld, tmp); tmp2.toArray(Dk, b * 16); }
        SI = g.attributes.skinIndex.array; SWt = g.attributes.skinWeight.array;
      } else { nm = new T.Matrix3().getNormalMatrix(o.matrixWorld).elements; }
      var info = kind ? g.attributes.aInfo.array : null;
      for (i = 0; i < n; i++) {
        var x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx0 = N[i * 3], ny0 = N[i * 3 + 1], nz0 = N[i * 3 + 2], wx, wy, wz, nx, ny, nz;
        if (Dk) {
          wx = wy = wz = nx = ny = nz = 0;
          for (var j = 0; j < 4; j++) {
            var wt = SWt[i * 4 + j]; if (wt <= 0) continue; var D = SI[i * 4 + j] * 16;
            wx += wt * (Dk[D] * x + Dk[D + 4] * y + Dk[D + 8] * z + Dk[D + 12]); wy += wt * (Dk[D + 1] * x + Dk[D + 5] * y + Dk[D + 9] * z + Dk[D + 13]); wz += wt * (Dk[D + 2] * x + Dk[D + 6] * y + Dk[D + 10] * z + Dk[D + 14]);
            nx += wt * (Dk[D] * nx0 + Dk[D + 4] * ny0 + Dk[D + 8] * nz0); ny += wt * (Dk[D + 1] * nx0 + Dk[D + 5] * ny0 + Dk[D + 9] * nz0); nz += wt * (Dk[D + 2] * nx0 + Dk[D + 6] * ny0 + Dk[D + 10] * nz0);
          }
        } else {
          wx = mw[0] * x + mw[4] * y + mw[8] * z + mw[12]; wy = mw[1] * x + mw[5] * y + mw[9] * z + mw[13]; wz = mw[2] * x + mw[6] * y + mw[10] * z + mw[14];
          nx = nm[0] * nx0 + nm[3] * ny0 + nm[6] * nz0; ny = nm[1] * nx0 + nm[4] * ny0 + nm[7] * nz0; nz = nm[2] * nx0 + nm[5] * ny0 + nm[8] * nz0;
        }
        var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        var I = shade(nx, ny, nz) * gain, r, gg, bb;
        if (kind) {
          var hh = uHeat[info[i * 4]] * info[i * 4 + 1] / 255 * 0.66, hd = uHold[info[i * 4]] * info[i * 4 + 1] / 255 * 0.58, ao = 0.32 + 0.68 * info[i * 4 + 2] / 255;
          if (Uh.uSide.value) hh *= clamp((x * Uh.uSide.value + 0.015) / 0.045, 0, 1);
          r = base[i * 3]; gg = base[i * 3 + 1]; bb = base[i * 3 + 2];
          r += (heatCol[0] - r) * hh; gg += (heatCol[1] - gg) * hh; bb += (heatCol[2] - bb) * hh;
          r += (holdCol[0] - r) * hd; gg += (holdCol[1] - gg) * hd; bb += (holdCol[2] - bb) * hd;
          r *= ao; gg *= ao; bb *= ao;
          I += hh * 0.3 + hd * 0.2;
        } else { r = rgb[0]; gg = rgb[1]; bb = rgb[2]; }
        cr[i] = r * I; cg[i] = gg * I; cb[i] = bb * I;
        var cw = e[3] * wx + e[7] * wy + e[11] * wz + e[15];
        if (cw <= NEAR) { ok[i] = 0; continue; }
        ok[i] = 1; var iw = 1 / cw;
        sx[i] = ((e[0] * wx + e[4] * wy + e[8] * wz + e[12]) * iw * 0.5 + 0.5) * bw;
        sy[i] = (1 - ((e[1] * wx + e[5] * wy + e[9] * wz + e[13]) * iw * 0.5 + 0.5)) * bh;
        sz[i] = (e[2] * wx + e[6] * wy + e[10] * wz + e[14]) * iw;
      }
      /* triangles */
      var ix = g.index ? g.index.array : null, cnt = ix ? ix.length : n, dbl = m.side === T.DoubleSide, flip = det < 0 ? -1 : 1;
      for (var t = 0; t < cnt; t += 3) {
        var a = ix ? ix[t] : t, b2 = ix ? ix[t + 1] : t + 1, c2 = ix ? ix[t + 2] : t + 2;
        if (!(ok[a] & ok[b2] & ok[c2])) continue;
        var x0 = sx[a], y0 = sy[a], x1 = sx[b2], y1 = sy[b2], x2 = sx[c2], y2 = sy[c2];
        var area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        if (area === 0) continue;
        if (!dbl && area * flip > 0) continue;
        var minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(bw - 1, Math.ceil(Math.max(x0, x1, x2))), miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(bh - 1, Math.ceil(Math.max(y0, y1, y2)));
        if (minx > maxx || miny > maxy) continue;
        var inv = 1 / area, z0 = sz[a], z1 = sz[b2], z2 = sz[c2], r0 = cr[a], r1 = cr[b2], r2 = cr[c2], g0 = cg[a], g1 = cg[b2], g2 = cg[c2], b0 = cb[a], b1 = cb[b2], b22 = cb[c2];
        for (var py = miny; py <= maxy; py++) {
          var fy = py + 0.5, row = py * bw;
          for (var px = minx; px <= maxx; px++) {
            var fx = px + 0.5;
            var w0 = ((x1 - fx) * (y2 - fy) - (x2 - fx) * (y1 - fy)) * inv, w1 = ((x2 - fx) * (y0 - fy) - (x0 - fx) * (y2 - fy)) * inv, w2 = 1 - w0 - w1;
            if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
            var zz = w0 * z0 + w1 * z1 + w2 * z2, ii = row + px;
            if (zz >= Z[ii]) continue;
            Z[ii] = zz;
            var R = (w0 * r0 + w1 * r1 + w2 * r2) * 255, G = (w0 * g0 + w1 * g1 + w2 * g2) * 255, B = (w0 * b0 + w1 * b1 + w2 * b22) * 255;
            U32[ii] = 0xff000000 | ((B > 255 ? 255 : B) << 16) | ((G > 255 ? 255 : G) << 8) | (R > 255 ? 255 : R);
          }
        }
        tris++;
      }
    });
    SW.tris = tris; SW.cx.putImageData(SW.id, 0, 0);
    /* floor shadow, then the picture */
    ctx.clearRect(0, 0, w, h);
    function proj(x, y, z) { var cw = e[3] * x + e[7] * y + e[11] * z + e[15]; return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / cw * 0.5 + 0.5) * w, (1 - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / cw * 0.5 + 0.5)) * h]; }
    var c0 = proj(ci[0], 0, ci[2]), px1 = proj(ci[0] + 0.7, 0, ci[2]), px0 = proj(ci[0] - 0.7, 0, ci[2]), pz1 = proj(ci[0], 0, ci[2] + 0.7), pz0 = proj(ci[0], 0, ci[2] - 0.7);
    var rx = Math.abs(px1[0] - px0[0]) / 2, ry = Math.abs(pz1[1] - pz0[1]) / 2;
    if (rx > 1 && ry > 1 && isFinite(rx + ry)) {
      ctx.save(); ctx.translate(c0[0], c0[1]); ctx.scale(1, ry / rx);
      var gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, "rgba(0,0,0,.26)"); gr.addColorStop(0.55, "rgba(0,0,0,.12)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.2832); ctx.fill(); ctx.restore();
    }
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(SW.cv, 0, 0, bw, bh, 0, 0, w, h);
  }

  /* ───────── audit corrections: biomechanics checked joint by joint ───────── */
  (function () {
    function wrap(id, fn) { var o = MOVES[id]; MOVES[id] = function () { var m = o(); return fn(m) || m; }; }
    function fk(dir, el, pr, bend) { return { dir: dir, bend: bend || [0, 0, 1], el: el, pron: pr, grip: GRIP }; }
    function setArms(m, a, b) { m.k0 = extend(m.k0, { arms: a }); m.k1 = extend(m.k1, { arms: b }); }
    function chestDir(P, v) { var q = solve(P).thorax.q; return norm(qrot([-q[0], -q[1], -q[2], q[3]], v)); }

    /* lateral raise: a soft elbow that stays at ~18°, the arm stops at shoulder height, palms turn from in to down */
    wrap("db_side_raise", function (m) { setArms(m, fk([0.13, -1, 0.08], 18, 90, [0, 0.1, 1]), fk([1, 0.0, 0.2], 18, 90, [0, -0.25, 1])); });

    /* curls: the upper arm stays pinned, only the forearm swings from straight to ~140° */
    function curl(id, dx, pr) { wrap(id, function (m) { setArms(m, fk([dx, -1, 0.03], 4, pr), fk([dx, -1, 0.24], 140, pr)); }); }
    curl("hammer_curl", 0.0, 90); curl("cable_curl", -0.03, 0); curl("cable_reverse_curl", -0.03, 180);
    wrap("hammer_curl", function (m) { m.heat = { p: ["biceps", "forearms"], s: [] }; });
    wrap("incline_db_curl~1", function (m) { m.heat = { p: ["biceps"], s: ["forearms"] }; });
    wrap("cable_reverse_curl", function (m) { m.heat = { p: ["forearms"], s: ["biceps"] }; });

    /* overhead press: at the bottom the elbows sit below the hands, forearms vertical, elbows ~50° out from the ribs */
    wrap("db_overhead_press", function (m) {
      m.k0 = extend(m.k0, { arms: { g: [0.36, 1.59, 0.16], fwd: [-0.1, 1, 0], pn: [0, 0, 1], pole: [0.7, -1, 0.3], grip: GRIP } });
      cue(m, "elbow", "Elbows below the dumbbells, a little in front and out at about 45°, forearms vertical", ["elbowL", "elbowR"]);
    });

    /* flys: one fixed soft elbow (~22°) and the arm sweeps in a horizontal arc */
    wrap("machine_fly~0", function (m) {
      function key(k, dir, bend) { return extend(k, { armL: fk(dir, 22, 0, bend) }); }
      m.k0 = key(m.k0, [1, -0.12, 0.1], [0, 0, 1]); m.k1 = key(m.k1, [0.16, -0.18, 1], [-1, 0, 0.1]);
    });
    wrap("machine_fly~2", function (m) { setArms(m, fk([1, -0.1, 0.12], 22, 0, [0, 0, 1]), fk([0.14, -0.14, 1], 22, 0, [-1, 0, 0.1])); });
    wrap("machine_fly~1", function (m) {            // lying on the bench: the chest's z axis points at the ceiling
      setArms(m, fk([0.1, 0, 1], 22, 0, [-1, 0, 0.1]), fk([1, 0.08, -0.12], 22, 0, [0, 0, 1]));
      m.heat = { p: ["chest"], s: ["delts", "biceps"] };
    });

    /* rear-delt work: soft fixed elbow again */
    wrap("machine_reverse_fly~0", function (m) {
      var base = hinge([0, 0.865, -0.26], 62), L = function (v) { return chestDir(base, v); };
      setArms(m, fk(L([0.05, -1, 0.02]), 20, 0, L([-1, 0, 0.3])), fk(L([1, 0.04, 0.08]), 20, 0, L([0, -1, 0.15])));
    });
    wrap("machine_reverse_fly~1", function (m) {
      function key(dir, bend, pr, dz) { var d = [dir[0], dir[1], dir[2] + dz]; return { armL: fk(d, 22, pr, bend), armR: fk([d[0], d[1], d[2] - 2 * dz], 22, pr, bend) }; }
      m.k0 = extend(m.k0, key([-0.45, -0.12, 1], [0, -1, 0], 0, 0.06)); m.k1 = extend(m.k1, key([1, 0.02, -0.1], [0, 0, 1], 90, 0));
    });
    wrap("machine_reverse_fly~2", function (m) { setArms(m, fk([0.12, 0.08, 1], 8, 90, [0, 1, 0]), fk([0.88, 0.05, -0.3], 118, 0, [0, 1, 0.5])); });

    /* push-up variants */
    wrap("cable_pushdown~2", function (m) { m.heat = { p: ["triceps"], s: ["chest", "delts"] }; });
  })();

  /* ───────── the 6-Day and Dumbbells Only plans: their own moves ─────────
     Most are two poses like the ones above. A move may instead give at(u), the pose at any point of the rep, for paths that
     are not a straight blend: a foot that steps back, a bar that travels round the knees or the face. */
  (function () {
    /* the six coaching cues, one per camera view */
    function six(o) {
      var p = o.pins || {};
      return [["grip", ["gripL", "gripR"]], ["elbow", ["elbowL", "elbowR"]], ["spine", ["back", "lowback"]], ["feet", ["footL", "footR"]], ["side", ["gripL"]], ["tq", ["gripL", "gripR"]]]
        .map(function (c) { return { t: o[c[0]], v: c[0], pins: p[c[0]] || c[1] }; });
    }
    function local(P, v) { var q = solve(P).thorax.q; return norm(qrot([-q[0], -q[1], -q[2], q[3]], v)); }          // a world direction in the chest's frame
    /* arms by angle: the upper arm points along dir, the elbow is bent by el degrees toward bend (world directions, x = outward).
       pron turns the palm: 0 to the flexed side, 90 thumb to it, 180 away from it. */
    function fkArm(P, dir, el, pron, bend) { return { dir: local(P, dir), bend: local(P, bend || [0, 0, 1]), el: el, pron: pron, grip: GRIP }; }
    /* the same with the palm turned away from the flexed side (an overhand grip): the elbow turns out by 40°, as on a real arm, the forearm does the rest */
    function overhand(P, dir, el, bend) {
      var u = norm(dir), b = norm(perp(bend || [0, 0, 1], u)), m = cross(u, b); if (m[0] > 0) m = mul(m, -1);
      return fkArm(P, dir, el, 140, add(mul(b, Math.cos(40 * DEG)), mul(m, Math.sin(40 * DEG))));
    }
    /* the grip point of a hand held at `ext` of full arm length from the shoulder S, straight along dir */
    function reachTo(S, dir, ext, fwd, pn) {
      var f = norm(fwd), w = add(S, mul(norm(dir), (B.ua + B.fa) * ext));
      return add(add(w, mul(f, GRIP.y)), mul(norm(perp(pn, f)), GRIP.z));
    }
    function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    /* one smooth path through three poses */
    function through(a, m, b) { var c = mixPose(mixPose(a, b, 0.5), m, 2); return function (u) { return mixPose(mixPose(a, c, u), mixPose(c, b, u), u); }; }
    function pathDef(at, o) { o.at = at; o.k0 = at(0); o.k1 = at(1); return def(o); }
    var LOCK = 0.9965;                                               // arm length used for a locked-out (not hyperextended) elbow, about 170°

    /* ── chest ── */
    /* a barbell press on a flat bench. touch = where the bar comes down on the chest (chest frame), gap = how far above it, pole = where the elbows point */
    function flatPress(gx, touch, gap, pole) {
      var m = pressVar(0, { gx: gx }), K = solve(m.k0), S = K.J.shoulderL, lat = gx - S[0], a = m.k0.arms, z = m.k1.arms;
      var c = add(K.thorax.p, qrot(K.thorax.q, touch)), L = (B.ua + B.fa) * LOCK, h = Math.sqrt(L * L - lat * lat);
      m.k0 = armsOf(m.k0, { g: [gx, S[1] + h + GRIP.y * a.fwd[1] + GRIP.z * a.pn[1], S[2] + GRIP.y * a.fwd[2] + GRIP.z * a.pn[2]], pole: pole });
      m.k1 = armsOf(m.k1, { g: [gx, c[1] + gap, c[2]], fwd: [0, 1, -0.12], pn: [0, 0.12, 1], pole: pole });
      return m;
    }
    MOVES.bench_press = function () {
      var m = flatPress(0.385, [0, 0.085, 0.124], 0.03, [0.55, -1, 0.5]), stand = m.build;
      m.build = function (scene, M) {                                // the rack: two uprights with hooks behind the head
        [1, -1].forEach(function (s) {
          mesh(scene, gBox(0.07, 1.16, 0.07), M.frame, [s * 0.52, 0.58, -0.80]); mesh(scene, gBox(0.07, 0.045, 0.6), M.frame, [s * 0.52, 0.022, -0.74]);
          mesh(scene, gBox(0.05, 0.03, 0.11), M.steel, [s * 0.52, 1.02, -0.72]); mesh(scene, gBox(0.05, 0.07, 0.025), M.steel, [s * 0.52, 1.05, -0.665]);
        });
        mesh(scene, gBox(1.04, 0.05, 0.05), M.frame, [0, 0.12, -0.80]);
        return stand(scene, M);
      };
      m.cues = six({
        grip: "Hands a little wider than your shoulders, thumbs wrapped, wrists stacked over the forearms",
        elbow: "Elbows about 45–70° from your sides and under the bar, never straight out",
        spine: "Shoulder blades squeezed together and down, a small natural arch, hips stay on the bench",
        feet: "Feet flat and wide, push them into the floor for the whole set",
        side: "Lower the bar to your lower chest and touch it lightly, forearms vertical",
        tq: "Press up and slightly back until the arms are straight over your shoulders",
        pins: { side: ["chest", "wristL"] }
      });
      m.heat = { p: ["chest"], s: ["triceps", "delts"], h: ["back", "forearms", "abs"] };
      return m;
    };
    MOVES.close_grip_bench = function () {
      var m = flatPress(0.215, [0, 0.03, 0.12], 0.05, [0.10, -1, 0.75]), base = m.k0, S = solve(base).J.shoulderL;
      m.at = function (u) {                                          // the elbows drop beside the ribs with the forearms upright over them, so the bar drifts towards the feet on the way down
        var e = mixn(86, -33, u) * DEG, o = 17 * DEG, E = add(S, mul([Math.sin(o) * Math.cos(e), Math.sin(e), Math.cos(o) * Math.cos(e)], B.ua)), x = (0.24 - E[0]) / B.fa, z = -0.20 * u, f = [x, Math.sqrt(1 - x * x - z * z), z], W = add(E, mul(f, B.fa));
        return onBar(extend(base, {}), add(add(W, mul(f, GRIP.y)), mul(norm(perp([0, 0, 1], f)), GRIP.z)), 1, sub(E, lerp(S, W, 0.5)));
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.cues = six({
        grip: "Overhand grip about shoulder-width, no closer, thumbs wrapped, wrists straight",
        elbow: "Elbows brush past your ribs, about 30° from your sides, never flared out",
        spine: "Shoulder blades back and down, small natural arch, hips on the bench",
        feet: "Feet flat and wide on the floor",
        side: "Lower the bar to the bottom of your chest with the forearms vertical",
        tq: "Press up by straightening the elbows and squeeze the triceps at the top",
        pins: { side: ["chest", "wristL"] }
      });
      m.heat = { p: ["triceps"], s: ["chest", "delts"], h: ["back", "forearms", "abs"] };
      return m;
    };

    MOVES.cable_crossover = function () {
      var base = standing({ root: { p: [0, 0.915, 0.02], r: [10, 0, 0] }, neck: [-3, 0, 0], head: [-2, 0, 0],
        legL: { a: [0.11, 0.08, 0.24], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.1, 0.1, 1] }, legR: { a: [-0.11, 0.105, -0.26], fdir: [-0.1, -0.25, 1], up: [0, 1, 0.25], toe: 14, pole: [-0.1, 0.1, 1] } });
      return def({
        k0: extend(base, { arms: fkArm(base, [0.94, 0.26, -0.10], 24, 0, [0, -0.25, 1]) }), k1: extend(base, { arms: fkArm(base, [-0.005, -0.40, 0.92], 24, 0, [-1, 0, 0.05]) }), tempo: [2, 1, 3],
        frame: { c: [0, 1.0, 0.08], r: 1.55 },
        views: { front: [0, 8, 1.1], grip: [30, 14, 0.32, "gripL"], elbow: [0, 40, 0.62, "elbowL"], spine: [90, 4, 0.75, "back"], feet: [60, 12, 0.6, "feet"] },
        cues: six({
          grip: "A handle in each hand, palms facing in, thumbs wrapped, wrists straight",
          elbow: "A soft elbow bend that never changes: hug a big tree, don't press",
          spine: "Lean forward slightly from the hips, chest up, shoulders down away from your ears",
          feet: "Staggered stance, one foot a step in front, weight between both feet",
          side: "Sweep the handles down and together in front of your lower chest, then squeeze",
          tq: "Open slowly for 3 seconds until you feel the chest stretch, hands level with your shoulders",
          pins: { side: ["gripL", "chest"] }
        }),
        heat: { p: ["chest"], s: ["delts"], h: ["abs", "forearms", "back"] },
        build: function (scene, M) {
          var tl = tower(scene, M, 1.12, 0, -Math.PI / 2, 1.88), tr = tower(scene, M, -1.12, 0, Math.PI / 2, 1.88), ha = strapHandle(scene, M, true), hb = strapHandle(scene, M, true);
          return function (K) { ha(K.gripL, tl.pul); hb(K.gripR, tr.pul); };
        }
      });
    };

    MOVES.chest_dip = function () {
      var m = MOVES["skullcrusher~2"]();
      eachKey(m, function (k, i) {
        var lean = i ? 34 : 20, p = extend(k, { root: { p: [0, 0, 0], r: [lean, 0, 0] }, neck: [-lean * 0.35, 0, 0], head: [-lean * 0.1, 0, 0], arms: extend(k.arms, { pole: i ? [0.7, 0.2, -1] : [0.4, 0, -1] }) });
        atShoulder(p, [0, i ? 1.47 : 1.747, i ? 0.13 : 0.10]);
        p.legs = { a: add(p.root.p, [0.07, -0.44, -0.50]), fdir: [0, -0.8, -0.6], up: [0, -0.6, 0.8], pole: [0.1, -0.2, 1] };
        return p;
      });
      m.cues = six({
        grip: "Grip the parallel bars, palms in, arms straight at the top",
        elbow: "Let the elbows travel back and slightly out: that is what loads the chest",
        spine: "Lean your whole torso forward about 30°, chin tucked, shoulders down",
        feet: "Knees bent and feet crossed behind you, legs still",
        side: "Lower until the upper arms are about parallel to the floor and the chest is stretched",
        tq: "Press back up without losing the lean, squeeze the chest (assisted: use the band or machine)",
        pins: { feet: ["footL", "kneeL"], side: ["elbowL", "chest"] }
      });
      m.heat = { p: ["chest"], s: ["triceps", "delts"], h: ["abs", "lats", "forearms"] };
      return gentle(m);
    };

    /* push-ups: a rigid body that tips about the toes. The shoulders are placed at a given height above the hands. */
    function plankPose(al) {
      var a = al * DEG;
      return { root: { p: [0, 0.168 + 0.866 * Math.sin(a), -0.66 + 0.866 * Math.cos(a)], r: [90 - al, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-4, 0, 0], head: [-6, 0, 0], sh: [0, 0],
        legs: extend(tiptoe(0.075, 0.012, -0.6685, 70), { pole: [0, -1, 0.3] }), arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 } };
    }
    function plankFor(sy) {
      var lo = 0, hi = 78, i, m;
      for (i = 0; i < 26; i++) { m = (lo + hi) / 2; if (solve(plankPose(m)).J.shoulderL[1] < sy) lo = m; else hi = m; }
      return plankPose((lo + hi) / 2);
    }
    function pushUp(o) {
      var lat = o.wx - B.shW, back = o.back || 0.05, L = (B.ua + B.fa) * LOCK, top = plankFor(o.wy + 0.012 + Math.sqrt(L * L - lat * lat - back * back)), low = plankFor(o.low), z = solve(top).J.shoulderL[2] - back;      // back: how far the wrists are behind the shoulders at the top
      function at(u) {                                               // the body turns round the toes in one piece; locked out, the elbows always turn outward
        var p = plankPose(90 - mixn(top.root.r[0], low.root.r[0], u * (0.4 + 0.6 * u)));
        return extend(p, { sh: [mixn(0.012, -0.014, u), 0], arms: extend({ g: o.g(z), pole: o.pole ? lerp([1, 0.2, -0.35], o.pole, u) : [0.82, 0.35, -1] }, o.hand) });
      }
      return pathDef(at, { tempo: [2, 1, 2],
        frame: { c: [0, 0.34 + (o.step || 0) * 0.55, 0.12], r: 1.1 + (o.step || 0) * 0.3 },
        views: { tq: [42, 16, 1], front: [0, 8, 0.95], side: [90, 3, 0.96], back: [180, 14, 0.95], top: [0, 80, 0.98], grip: [62, 30, 0.32, "gripL"], elbow: [12, 62, 0.5, "elbowL"], spine: [90, 4, 0.66, "hips"], feet: [128, 12, 0.36, "feet"] },
        cues: o.cues, heat: o.heat || { p: ["chest"], s: ["triceps", "delts"], h: ["abs", "glutes", "quads", "lowback"] },
        build: function (scene, M) {
          scene.add(floorMat(M, 0.9, 2.0, 0.12));
          if (o.step) {                                              // a low bench under the hands
            mesh(scene, gPad(0.9, 0.1, 0.30, 0.03), M.pad, [0, o.step - 0.069, z + 0.115]);
            [0.36, -0.36].forEach(function (x) { mesh(scene, gBox(0.05, o.step - 0.1, 0.22), M.frame, [x, (o.step - 0.1) / 2 + 0.01, z + 0.115]); });
          }
          return o.db ? twoDB(M, scene) : function () {};
        }
      });
    }
    var PALM = { fwd: [0.14, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.02, spread: 0.7 };
    MOVES.classic_push_up = function () {
      return pushUp({ wx: 0.30, wy: 0.041, low: 0.205, g: function (z) { return [0.30, 0.010, z + GRIP.y]; }, hand: PALM,
        cues: six({
          grip: "Hands flat, slightly wider than your shoulders, fingers spread and pointing forward",
          elbow: "Elbows point back at about 45°, not straight out to the sides",
          spine: "One straight line from head to heels: abs and glutes tight, hips level",
          feet: "Feet together on the balls of your feet (or knees down to make it easier)",
          side: "Lower until your chest nearly touches the floor",
          tq: "Push the floor away until your arms are straight",
          pins: { spine: ["head", "hips", "ankleL"], side: ["chest"] }
        }) });
    };
    MOVES.db_push_up = function () {
      return pushUp({ wx: 0.30, wy: 0.070 + GRIP.y, low: 0.267, db: true, g: function (z) { return [0.30 - GRIP.z, 0.070, z]; }, hand: { fwd: [0, -1, 0], pn: [-1, 0, 0], grip: GRIP },
        cues: six({
          grip: "Hold the dumbbell handles with the palms facing each other, wrists straight and strong",
          elbow: "Elbows point back at about 45°, not straight out to the sides",
          spine: "One straight line from head to heels: abs and glutes tight, hips level",
          feet: "Feet a little apart so you don't wobble (knees down to make it easier)",
          side: "Lower your chest between the dumbbells for a deeper stretch than on the floor",
          tq: "Push up until your arms are straight; use flat-sided dumbbells so they can't roll",
          pins: { spine: ["head", "hips", "ankleL"], side: ["chest"] }
        }) });
    };

    /* ── back ── */
    /* straight arms with a bar right in front of the legs. deg: how far forward of straight down they point */
    function barDown(p, deg, x) { p.arms = overhand(p, [x || 0.06, -Math.cos(deg * DEG), Math.sin(deg * DEG)], 3); return p; }
    /* a barbell loaded with full-size plates, so it rests on the floor at the height a real one does */
    function floorBar(M) { var b = barbell(M); [1, -1].forEach(function (s) { mesh(b, gCyl(0.225, 0.225, 0.045, 44), M.plate, [s * 0.712, 0, 0], null, [0, 0, Math.PI / 2]); }); return b; }
    MOVES.deadlift = function () {
      function at(u) {                                               // the knees open first, then the hips come forward, and the bar slides up close to the shins and thighs
        function q(a, m, b) { return a * (1 - u) * (1 - u) + (4 * m - a - b) * u * (1 - u) + b * u * u; }      // a on the floor, m at the knees, b at the top
        return barDown(hinge([0, q(0.622, 0.854, 0.946), q(-0.325, -0.27, -0.01)], q(62, 55, 1.5)), 3.3 + u * (-6.7 + u * (29.5 + u * (-123.7 + u * 113))), 0.10);
      }
      return pathDef(at, { tempo: [2, 1, 2],
        frame: { c: [0, 0.80, -0.08], r: 1.45 },
        views: { tq: [48, 10, 1], front: [0, 8, 1.1], grip: [40, 14, 0.32, "gripL"], elbow: [60, 6, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [38, 12, 0.5, "feet"] },
        cues: six({
          grip: "Overhand grip just outside your legs, arms long, thumbs wrapped",
          elbow: "Arms are hooks: straight from start to finish, never pull with the biceps",
          spine: "Flat back, chest up, shoulders over the bar, brace your belly before every rep",
          feet: "Feet hip-width, the bar over the middle of your feet, almost touching your shins",
          side: "Push the floor away and keep the bar sliding close to your legs",
          tq: "Stand tall and squeeze the glutes, don't lean back; lower by pushing the hips back first",
          pins: { spine: ["head", "back", "lowback"], side: ["gripL", "kneeL"], tq: ["hips"] }
        }),
        heat: { p: ["glutes", "hams", "lowback"], s: ["quads", "traps"], h: ["lats", "forearms", "abs", "back"] },
        build: barOnly(floorBar)
      });
    };
    /* rows that start from straight arms */
    function straightStart(id, gx, pn) {
      var m = MOVES[id](), S = solve(m.k0).J.shoulderL;
      m.k0 = armsOf(m.k0, { pole: [0.9, 0.2, -0.6], g: reachTo(S, [gx - S[0] - pn[0] * GRIP.z, -1 * (B.ua + B.fa), 0.02], LOCK, [0, -1, 0], pn), fwd: [0, -1, 0], pn: pn });
      m.heat = extend(m.heat, { h: ["abs", "lowback", "glutes", "hams", "forearms"] });
      return m;
    }
    /* bent-over rows: the elbows lead and the wrists stay straight. The bar ends at the upper belly, the dumbbells end beside the hips under the elbows */
    MOVES.bent_barbell_row = function () {
      var m = straightStart("barbell_row", 0.27, [0, 0, -1]), k = m.k0, g = k.arms.g;
      m.at = function (u) { var s = u * (0.4 + 0.6 * u); return onBar(extend(k, {}), lerp(g, [g[0], 0.935, 0], s), 1, lerp([0.9, 0.2, -0.6], [0.5, 0.5, -1], s)); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      cue(m, "elbow", "Elbows travel back and up past the ribs, about 30–45° from the body", ["elbowL", "elbowR"]);
      return m;
    };
    MOVES.bent_db_row = function () {
      var m = straightStart("barbell_row~2", 0.22, [-1, 0, 0]), k = m.k0;
      m.at = function (u) { return pressArm(k, lerp([0.18, -1, 0], [0.52, -0.16, -0.80], u), lerp([0.02, -1, 0.17], [-0.12, -1, 0.10], u), [-1, 0, 0]); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      cue(m, "elbow", "Elbows travel back and up past the ribs, about 30–45° from the body", ["elbowL", "elbowR"]);
      cue(m, "side", "Pull both dumbbells to your hips and squeeze the shoulder blades", ["gripL", "back"]);
      return m;
    };
    function gentle(m) { var a = m.k0, b = m.k1; m.at = function (u) { return mixPose(a, b, u * (0.4 + 0.6 * u)); }; return m; }                      // the elbows unlock gently
    /* seated cable row: the shoulder blades open at the start and close at the end, the forearms pass beside the belly */
    MOVES.two_hand_cable_row = function () {
      var m = MOVES.seated_row(), f = 29 * DEG;
      m.k0 = extend(m.k0, { sh: [0.022, 0], arms: extend(m.k0.arms, { g: [0.07, 0.821, 0.6245], fwd: [-0.2, -0.24, 1], pn: [-1, 0, -0.2], pole: [0.3, -0.3, -1] }) });
      m.k1 = extend(m.k1, { sh: [-0.03, 0], arms: extend(m.k1.arms, { g: [0.07, 0.698, 0.105], fwd: [-Math.sin(f), 0, Math.cos(f)], pn: [-Math.cos(f), 0, -Math.sin(f)], pole: [0.6, -0.3, -1] }) });
      m.heat = extend(m.heat, { h: ["abs", "lowback", "forearms"] });
      return gentle(m);
    };
    MOVES.straight_arm_pulldown = function () {
      var m = MOVES["wide_pulldown~1"](), base = hinge([0, 0.92, -0.07], 20);
      m.k0 = extend(base, { arms: overhand(base, [0, 0.62, 0.80], 18, [0, 1, -0.6]) }); m.k1 = extend(base, { arms: overhand(base, [0, -1, 0.10], 18, [0, 0.1, 1]) });
      m.heat = { p: ["lats"], s: ["triceps", "back"], h: ["abs", "lowback", "forearms"] };
      return m;
    };
    MOVES.one_arm_row = function () {
      var P = { root: { p: [0, 0.80, -0.14], r: [62, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-20, 0, 0], head: [-10, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
        legL: { a: [0.12, 0.08, 0.30], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.1, 0.4, 1] }, legR: { a: [-0.15, 0.115, -0.52], fdir: [-0.15, -0.35, 1], up: [0, 1, 0.35], toe: 20, pole: [-0.1, 0.1, 1] } };
      var K = solve(P), kn = K.J.kneeL, hp = K.J.hipL, on = add(lerp(kn, hp, 0.40), [0.0, 0.092, 0.03]);
      P.armL = { g: on, fwd: [-0.30, -0.62, 1], pn: [0, -1, -0.62], flat: true, curl: 0.18, spread: 0.4, pole: [1, 0.2, -0.3] };
      function key(dir, el, bend) { return extend(P, { armR: fkArm(P, dir, el, 90, bend) }); }
      return def({
        k0: key([0.02, -1, 0.06], 4, [0, 0, 1]), k1: key([0.16, 0.10, -1], 84, [0, -1, 0]), tempo: [2, 1, 2],
        frame: { c: [0, 0.72, -0.02], r: 1.35 },
        views: { tq: [-42, 14, 1], front: [-20, 10, 1.1], side: [-90, 4, 1], back: [-150, 20, 1], top: [0, 76, 0.95], grip: [-50, 18, 0.32, "gripR"], elbow: [-110, 10, 0.65, "elbowR"], spine: [-90, 5, 0.8, "back"], feet: [-60, 14, 0.75, "feet"] },
        cues: six({
          grip: "Neutral grip, palm facing your body, thumb wrapped, wrist straight",
          elbow: "Elbow travels back and up past your ribs, close to the body",
          spine: "Flat back, hips and shoulders square to the floor, no twisting",
          feet: "Split stance: one foot forward, the other a long step back, knees soft",
          side: "Free hand presses on the front thigh; pull the weight toward your hip pocket",
          tq: "Lower for 2 seconds to a full stretch, then finish the set and swap sides",
          pins: { grip: ["gripR"], elbow: ["elbowR"], spine: ["head", "back", "lowback"], side: ["gripR", "gripL"], tq: ["gripR"] }
        }),
        heat: { p: ["lats"], s: ["back", "biceps", "traps"], h: ["lowback", "abs", "forearms", "glutes"] },
        build: function (scene, M) { var d = dumbbell(M); scene.add(d); return function (K2) { putOn(d, K2.gripR); }; }
      });
    };

    /* ── lying on the floor: shoulder blades down, knees bent, feet flat ── */
    function onFloor(fz) {
      var p = { root: { p: [0, 0, 0], r: [-88, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [10, 0, 0], head: [6, 0, 0], sh: [-0.012, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.15, 0.092, fz || 0.55], fdir: [0.12, 0, 1], up: [0, 1, 0], pole: [0.12, 1, 0.3] } };
      var b = solve(p).J.back; p.root.p = [0, 0.030 - b[1], -0.42 - b[2]];
      return p;
    }
    var FLOORVIEW = { tq: [42, 18, 1], front: [0, 22, 1.05], side: [90, 5, 1], back: [168, 26, 1], top: [0, 74, 1], grip: [50, 22, 0.34, "gripL"], elbow: [60, 14, 0.6, "elbowL"], spine: [90, 5, 0.75, "back"], feet: [36, 14, 0.5, "feet"] };
    function floorScene(kit) { return function (scene, M) { scene.add(floorMat(M, 1.1, 2.1, -0.12)); return kit(M, scene); }; }
    function floorMove(o) {
      return def({ k0: o.k0, k1: o.k1, at: o.at, tempo: o.tempo || [2, 1, 2], frame: o.frame || { c: [0, 0.42, -0.12], r: 1.2 }, views: extend(FLOORVIEW, o.views || {}), cues: six(o.cues), heat: o.heat, build: floorScene(o.kit || twoDB) });
    }
    /* both hands on one dumbbell, palms against its two ends; the dumbbell lies across the body at c (chest frame) */
    function endHold(P, c, tilt) {
      var K = solve(P), q = K.thorax.q, o = add(K.thorax.p, qrot(q, c)), t = tilt * DEG;
      function h(s) { return { g: add(o, qrot(q, [s * 0.114, 0, 0])), fwd: qrot(q, [0, Math.sin(t), Math.cos(t)]), pn: qrot(q, [-s, 0, 0]), flat: true, curl: 0.22, spread: 0.25, pole: qrot(q, [s * 1, -0.9, -0.2]) }; }
      return extend(P, { armL: h(1), armR: h(-1) });
    }
    function betweenHands(M, scene) {
      var d = dumbbell(M); scene.add(d);
      return function (K) { var a = K.gripL.p, b = K.gripR.p, x = norm(sub(a, b)), z = norm(perp(K.gripL.y, x)), q = qbasis(x, cross(z, x), z), c = mid(a, b); d.position.set(c[0], c[1], c[2]); d.quaternion.set(q[0], q[1], q[2], q[3]); };
    }

    MOVES.db_floor_press = function () {
      var p = onFloor(), up = [-0.66, 0, -0.68];                     // the forearms stay vertical while the upper arms swing in one plane
      return floorMove({
        k0: extend(p, { arms: fkArm(p, [-0.07, 1, 0.02], 5, 135, up) }), k1: extend(p, { arms: fkArm(p, [0.66, -0.27, 0.68], 105, 135, [0, 1, 0]) }),
        cues: {
          grip: "Thumbs wrapped, palms facing your feet, dumbbells over your shoulders",
          elbow: "Elbows about 45° from your sides, forearms vertical the whole way",
          spine: "Shoulder blades pinched and flat on the floor, ribs down",
          feet: "Knees bent, feet flat: they keep your lower back quiet",
          side: "Lower until your upper arms rest softly on the floor, pause, don't bounce",
          tq: "Press up until the arms are straight and squeeze the chest",
          pins: { side: ["elbowL"], elbow: ["elbowL", "elbowR"] }
        },
        heat: { p: ["chest"], s: ["triceps", "delts"], h: ["forearms", "abs", "back"] }
      });
    };
    MOVES.db_squeeze_press = function () {
      var p = onFloor(), K = solve(p), S = K.J.shoulderL, c = add(K.thorax.p, qrot(K.thorax.q, [0, 0.10, 0.125]));
      function arms(g, fwd, pole) { return extend(p, { arms: { g: g, fwd: fwd, pn: [-1, 0, 0], pole: pole, grip: GRIP } }); }
      var m = floorMove({
        k0: arms([0.060, S[1] + 0.628, S[2] + 0.02], [-0.22, 1, 0], [0.6, -0.4, 0.6]), k1: arms([0.060, c[1] + 0.105, c[2]], [-0.35, 1, -0.05], [1, -1, 0.7]),
        cues: {
          grip: "Palms face each other, push the two dumbbells hard together and never let go of that squeeze",
          elbow: "Elbows close to your sides, they brush the floor at the bottom",
          spine: "Shoulder blades down on the floor, ribs down, head resting",
          feet: "Knees bent, feet flat on the floor",
          side: "Lower the pair to the middle of your chest with control",
          tq: "Press up slowly, squeezing the dumbbells together the whole way",
          pins: { side: ["chest", "gripL"] }
        },
        heat: { p: ["chest"], s: ["triceps", "delts"], h: ["forearms", "abs", "back"] }
      }), a = m.k0, b = m.k1;
      m.at = function (u) { return straightWrists(mixPose(a, b, u), "arms"); };      // the dumbbells roll against each other, the wrists stay straight
      m.k0 = m.at(0); m.k1 = m.at(1);
      return m;
    };
    MOVES.db_floor_fly = function () {
      var p = onFloor();
      return floorMove({ tempo: [3, 1, 2],
        k0: extend(p, { arms: fkArm(p, [0.10, 1, 0.02], 24, 0, [-1, 0, 0]) }), k1: extend(p, { arms: fkArm(p, [1, -0.10, 0.14], 24, 0, [0, 1, 0]) }),
        cues: {
          grip: "Palms face each other at the top, wrists straight",
          elbow: "A soft elbow bend that never changes, as if hugging a barrel",
          spine: "Shoulder blades pinched and flat on the floor, ribs down",
          feet: "Knees bent, feet flat on the floor",
          side: "Open the arms wide until your upper arms touch the floor: it stops you going too deep",
          tq: "Sweep back up in the same arc and squeeze the chest at the top",
          pins: { side: ["elbowL"], tq: ["gripL", "chest"] }
        },
        heat: { p: ["chest"], s: ["delts", "biceps"], h: ["forearms", "abs"] }, views: { front: [0, 30, 1.05] }
      });
    };
    /* pullover: the arms swing as one piece about the shoulders, both palms under the top plate of one dumbbell */
    MOVES.db_pullover = function () {
      var p = onFloor();
      function at(u) {
        var q = extend(p, { sh: [-0.012, 0.03 * u] }), S = solve(q).J.shoulderL, a = mixn(4, 76, u) * DEG, ax = [0, Math.cos(a), -Math.sin(a)], e = [0, -Math.sin(a), -Math.cos(a)];      // ax: along the arms, e: on over the head
        var f = norm(add([-0.55, 0, 0], mul(e, 0.84))), wx = 0.066 - f[0] * GRIP.y, l = len(sub(bentTo(S, ax, 22), S)), W = add([wx, S[1], S[2]], mul(ax, Math.sqrt(l * l - (S[0] - wx) * (S[0] - wx))));
        return extend(q, { arms: { g: add(add(W, mul(f, GRIP.y)), mul(ax, GRIP.z)), fwd: f, pn: ax, flat: true, curl: 0.12, spread: 0.2, pole: add([1, 0, 0], mul(e, -0.6)) } });
      }
      return floorMove({ at: at, k0: at(0), k1: at(1), tempo: [3, 1, 2], frame: { c: [0, 0.40, -0.30], r: 1.35 },
        kit: function (M, scene) {
          var d = dumbbell(M); d.scale.set(1.15, 1.15, 1.15); scene.add(d);
          return function (K) {                                      // the handle runs between the thumbs, back along the forearms
            var ax = K.gripL.z, c = sub(mid(K.gripL.p, K.gripR.p), mul(ax, 0.073)), z = norm(perp([1, 0, 0], ax)), q = qbasis(ax, cross(z, ax), z);
            d.position.set(c[0], c[1], c[2]); d.quaternion.set(q[0], q[1], q[2], q[3]);
          };
        },
        cues: {
          grip: "Both palms flat under the top plate of one dumbbell, thumbs round the handle",
          elbow: "Elbows softly bent and locked in place: only the shoulders move",
          spine: "Ribs down and lower back near the floor, don't arch as the weight goes back",
          feet: "Knees bent, feet flat on the floor",
          side: "Lower the dumbbell in an arc behind your head until you feel your lats stretch",
          tq: "Pull it back over your chest in the same arc, squeezing the lats",
          pins: { side: ["gripL", "shoulderL"] }
        },
        heat: { p: ["lats"], s: ["chest", "triceps"], h: ["abs", "forearms"] }
      });
    };
    MOVES.db_floor_skull = function () {
      var p = onFloor();
      return floorMove({
        k0: extend(p, { arms: fkArm(p, [-0.03, 1, -0.16], 4, 90, [0, 0, -1]) }), k1: extend(p, { arms: fkArm(p, [-0.03, 1, -0.16], 112, 90, [0, 0, -1]) }),
        cues: {
          grip: "Palms face each other, thumbs wrapped, wrists straight",
          elbow: "Elbows point at the ceiling, shoulder-width, and stay completely still",
          spine: "Back and head on the floor, ribs down",
          feet: "Knees bent, feet flat on the floor",
          side: "Bend only the elbows and lower the dumbbells beside your ears",
          tq: "Straighten the arms by squeezing the triceps, don't swing the upper arms",
          pins: { side: ["gripL", "elbowL"] }
        },
        heat: { p: ["triceps"], s: ["forearms"], h: ["delts", "abs"] }
      });
    };
    MOVES.db_crunch = function () {
      var p = onFloor(0.50);
      function key(l, t, n) { return endHold(extend(p, { lumbar: [l, 0, 0], thorax: [t, 0, 0], neck: [n, 0, 0], head: [n * 0.5, 0, 0] }), [0, 0.12, 0.20], 60); }
      return floorMove({ kit: betweenHands, k0: key(0, 0, 10), k1: key(9, 25, 14),
        cues: {
          grip: "Hold one dumbbell by its ends on your upper chest (start light, or without weight)",
          elbow: "Elbows stay tucked at your sides, the arms don't pull",
          spine: "Curl the ribs toward the hips; the lower back stays on the floor",
          feet: "Knees bent, feet flat, don't hook them under anything",
          side: "Lift until your shoulder blades leave the floor, breathe out and squeeze",
          tq: "Lower slowly for 2 seconds, keep a fist of space under your chin",
          pins: { spine: ["belly", "lowback"], side: ["head", "belly"], tq: ["belly"] }
        },
        heat: { p: ["abs"], s: [], h: ["forearms", "chest"] }
      });
    };

    /* ── legs ── */
    /* dumbbells hanging at the sides, palms in */
    function sideHang(P, x) { return extend(P, { arms: fkArm(P, [x == null ? 0.10 : x, -1, 0.02], 4, 90) }); }
    MOVES.db_lunge = function () {
      function at(u) {
        var s = smooth(u / 0.62), d = smooth((u - 0.12) / 0.88), lift = Math.sin(Math.PI * s) * 0.09;      // step back first, then sink
        var lean = 10 * d, back = 1 - (1 - d) * (1 - 0.65 * s);
        return sideHang({ root: { p: [0, mixn(0.945, 0.53, d), -0.42 * back], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.4, 0, 0], head: [-lean * 0.2, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
          legL: { a: [0.10, 0.08, 0], fdir: [0.08, 0, 1], up: [0, 1, 0], pole: [0.08, 0.2, 1] },
          legR: extend(tiptoe(-0.10, lift, mixn(0.118, -0.90, s), 70 * smooth(s * 1.15 - 0.15)), { pole: [-0.05, 0.1, 1] }) }, 0.13);
      }
      return pathDef(at, { tempo: [2.2, 0.6, 2.2],
        frame: { c: [0, 0.78, -0.22], r: 1.5 },
        views: { tq: [48, 12, 1], front: [14, 8, 1.1], side: [90, 4, 1], grip: [50, 14, 0.34, "gripL"], elbow: [70, 8, 0.7, "kneeL"], spine: [90, 4, 0.85, "back"], feet: [64, 10, 0.8, "feet"] },
        cues: six({
          grip: "A dumbbell in each hand, palms in, arms hanging long",
          elbow: "Front knee stays over the middle toes and never caves in",
          spine: "Chest up with a small forward lean, hips square to the front",
          feet: "Step straight back onto the ball of the foot, feet hip-width apart, front heel down",
          side: "Sink until both knees are about 90° and the back knee nearly touches the floor",
          tq: "Push through the whole front foot to stand up, then swap legs",
          pins: { elbow: ["kneeL"], side: ["kneeL", "kneeR"], tq: ["footL"], spine: ["back", "hips"] }
        }),
        heat: { p: ["quads", "glutes"], s: ["hams", "calves"], h: ["abs", "forearms", "lowback"] },
        build: function (scene, M) { return twoDB(M, scene); }
      });
    };
    MOVES.split_squat = function () {
      function key(y, z, lean) {
        return sideHang({ root: { p: [0, y, z], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.4, 0, 0], head: [-lean * 0.2, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
          legL: { a: [0.10, 0.08, 0.30], fdir: [0.08, 0, 1], up: [0, 1, 0], pole: [0.08, 0.2, 1] }, legR: extend(tiptoe(-0.10, 0, -0.50, 58), { pole: [-0.05, 0.1, 1] }) });
      }
      return def({
        k0: key(0.825, -0.085, 3), k1: key(0.54, -0.065, 10), tempo: [2, 1, 2],
        frame: { c: [0, 0.72, -0.08], r: 1.45 },
        views: { tq: [48, 12, 1], front: [14, 8, 1.1], side: [90, 4, 1], grip: [50, 14, 0.34, "gripL"], elbow: [70, 8, 0.7, "kneeL"], spine: [90, 4, 0.85, "back"], feet: [64, 10, 0.85, "feet"] },
        cues: six({
          grip: "A dumbbell in each hand, palms in, arms hanging long",
          elbow: "Front knee tracks over the middle toes and never caves in",
          spine: "Chest up with a small forward lean, hips square to the front",
          feet: "Long split stance, feet hip-width apart, back heel up. The feet never move",
          side: "Drop straight down until the back knee nearly touches the floor",
          tq: "Drive up through the front foot; do every rep on one leg, then swap",
          pins: { elbow: ["kneeL"], side: ["kneeL", "kneeR"], tq: ["footL"], spine: ["back", "hips"] }
        }),
        heat: { p: ["quads", "glutes"], s: ["hams", "calves"], h: ["abs", "forearms", "lowback"] },
        build: function (scene, M) { return twoDB(M, scene); }
      });
    };
    MOVES.sumo_squat = function () {
      function hold(P, z) {                                          // both hands hook under the top plate of one hanging dumbbell, z in front of the shoulders so that the forearms clear hips and thighs
        var S = solve(P).J.shoulderL;
        return extend(P, { arms: { g: [0.058, S[1] - 0.60, S[2] + z], fwd: [-0.10, -1, 0], pn: [-1, 0, 0], flat: true, curl: 0.62, spread: 0.1, pole: [1.3, 0, -0.6] } });
      }
      function key(y, z, lean, h) {
        return hold({ root: { p: [0, y, z], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.4, 0, 0], head: [-lean * 0.2, 0, 0], sh: [0.02, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
          legs: { a: [0.34, 0.08, 0.02], fdir: [0.62, 0, 1], up: [0, 1, 0], pole: [0.75, 0.25, 1] } }, h);
      }
      return def({
        k0: key(0.885, -0.01, 3, 0.15), k1: key(0.575, -0.13, 17, 0.125), tempo: [3, 1, 2],
        frame: { c: [0, 0.8, 0], r: 1.45 },
        views: { tq: [32, 10, 1], front: [0, 8, 1.1], side: [90, 4, 1], grip: [24, 14, 0.36, "hands"], elbow: [20, 8, 0.75, "kneeL"], spine: [90, 4, 0.85, "back"], feet: [10, 22, 0.7, "feet"] },
        cues: six({
          grip: "Hold one dumbbell by the top plate with both hands and let it hang between your legs",
          elbow: "Knees push out over your toes the whole way, never caving in",
          spine: "Torso tall, chest up, neutral spine",
          feet: "Feet much wider than your shoulders, toes turned out about 30–45°, heels down",
          side: "Sit straight down between your legs until the thighs are about parallel",
          tq: "Drive up through the heels, squeeze the glutes and inner thighs",
          pins: { elbow: ["kneeL", "kneeR"], side: ["hips", "kneeL"], tq: ["footL", "footR"] }
        }),
        heat: { p: ["quads", "glutes"], s: ["hams"], h: ["abs", "lowback", "forearms"] },
        build: function (scene, M) {
          var d = dumbbell(M); d.scale.set(1.2, 1.2, 1.2); scene.add(d);
          return function (K) { var c = mid(K.gripL.p, K.gripR.p), q = qbasis([0, 1, 0], [0, 0, 1], [1, 0, 0]); d.position.set(0, c[1] - 0.115, c[2]); d.quaternion.set(q[0], q[1], q[2], q[3]); };
        }
      });
    };
    /* Romanian deadlifts with the arms hanging straight from start to finish */
    function rdl(id, at) {
      var m = MOVES[id](); m.at = at; m.k0 = at(0); m.k1 = at(1);
      m.heat = { p: ["hams", "glutes"], s: [], h: ["lowback", "forearms", "abs", "lats"] };
      return m;
    }
    /* the knees keep one soft bend while the hips travel back on an arc round the ankles, and the bar stays on the legs from the thighs to the shins */
    MOVES.barbell_rdl = function () {
      return rdl("db_rdl~0", function (u) {
        var z = -0.31 * u, y = 0.08 + Math.sqrt(0.7247 - (z - 0.02) * (z - 0.02));
        return barDown(hinge([0, y, z], mixn(2, 76, u)), 16 - 55.3 * u + 30 * u * u);
      });
    };
    /* the dumbbells slide down the front of the thighs: straight arms, a little forward at the top, close to the shins at the bottom */
    MOVES.db_romanian = function () {
      return rdl("db_rdl", function (u) {
        var a = (17.5 - 33 * u + 12.5 * u * u) * DEG, p = hinge([0, mixn(0.937, 0.858, u), mixn(0.01, -0.324, u)], mixn(3, 66, u));
        p.arms = overhand(p, [-0.02, -Math.cos(a), Math.sin(a)], 3); return p;
      });
    };
    MOVES.db_calf_raise = function () {
      function at(u) {
        var L = tiptoe(0.10, 0, 0.118, 50 * u), A = L.a;
        return sideHang({ root: { p: [0, A[1] + 0.864, A[2] + 0.005], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 },
          legs: L });
      }
      return pathDef(at, { tempo: [2, 1, 3], frame: { c: [0, 0.94, 0.02], r: 1.4 },
        views: { front: [24, 8, 1.1], grip: [40, 14, 0.34, "gripL"], elbow: [90, 6, 0.6, "kneeL"], spine: [90, 4, 0.8, "back"], feet: [60, 10, 0.42, "feet"] },
        cues: six({
          grip: "A dumbbell in each hand at your sides, palms in, arms long",
          elbow: "Knees straight but not locked, they stay still the whole time",
          spine: "Stand tall, eyes forward, no rocking back and forth",
          feet: "Feet hip-width, toes straight ahead, weight on the big and second toe",
          side: "Rise as high as you can on your toes and squeeze the calves for a second",
          tq: "Lower for 3 seconds until the heels touch; stand on a step for a deeper stretch",
          pins: { elbow: ["kneeL", "kneeR"], side: ["ankleL"], tq: ["ankleL", "ankleR"] }
        }),
        heat: { p: ["calves"], s: [], h: ["quads", "glutes", "abs", "forearms"] },
        build: function (scene, M) { return twoDB(M, scene); }
      });
    };

    /* ── shoulders ── */
    /* a press on a bar or a level handle: the wrists follow the forearms as far as the bar allows */
    function keepOnBar(m) { var path = m.at; m.at = function (u) { var p = path(1 - (1 - u) * (1 - 0.6 * u)); return onBar(p, p.arms.g, 1, p.arms.pole); }; m.k0 = m.at(0); m.k1 = m.at(1); return m; }
    function pressArm(p, d, f, pn) {                                 // d: where the upper arm points, f: the forearm, pn: the palm. The wrist stays straight
      var S = solve(p).J.shoulderL, E = add(S, mul(norm(d), B.ua)), W;
      f = norm(f); pn = norm(perp(pn, f)); W = add(E, mul(f, B.fa));
      return extend(p, { arms: { g: add(add(W, mul(f, GRIP.y)), mul(pn, GRIP.z)), fwd: f, pn: pn, pole: sub(E, lerp(S, W, 0.5)), grip: GRIP } });
    }
    function overheadTop(base, gx, z, pn) {                          // hands locked out above the shoulders, which rise with the arms
      var S = solve(base).J.shoulderL, lat = gx - S[0], L = (B.ua + B.fa) * LOCK, dz = z - S[2];
      return { g: [gx, S[1] + Math.sqrt(L * L - lat * lat - dz * dz) + GRIP.y, z + GRIP.z], fwd: [0, 1, 0], pn: pn || [0, 0, 1], pole: [0.5, -0.6, 0.3], grip: GRIP };
    }
    MOVES.barbell_ohp = function () {
      var m = MOVES["db_overhead_press~1"](), base = extend(m.k0, { sh: [0, 0] }), up = extend(base, { sh: [0, 0.028] });
      function key(P, g, pole, nk) { return extend(P, { neck: [nk, 0, 0], head: [nk * 0.6, 0, 0], arms: { g: g, fwd: [0, 1, 0], pn: [0, 0, 1], pole: pole, grip: GRIP } }); }
      var top = extend(up, { neck: [2, 0, 0], head: [2, 0, 0], arms: overheadTop(up, 0.29, -0.035) });
      m.at = through(key(base, [0.29, 1.505, 0.175], [0.4, -1, 0.35], -4), key(extend(base, { sh: [0, 0.01] }), [0.29, 1.79, 0.19], [0.6, -1, 1], -9), top);      // up in front of the face, then back over the head
      keepOnBar(m); m.frame = { c: [0, 1.12, 0.04], r: 1.58 };
      m.heat = { p: ["delts"], s: ["triceps", "traps"], h: ["abs", "glutes", "forearms"] };
      cue(m, "spine", "Squeeze the glutes and keep the ribs down so the low back doesn't arch", ["lowback", "belly"]);
      cue(m, "front", "Press up close to your face, then move the head through under the bar", ["gripL", "gripR"]);
      return m;
    };
    MOVES.db_shoulder_press = function () {
      var m = MOVES.db_overhead_press(), base = m.k0;
      m.at = function (u) {                                          // the upper arms swing up and out, the forearms stay upright and lean in only at the top
        var e = mixn(-39, 88, u) * DEG, o = mixn(45, 20, u) * DEG, l = mixn(0, 8, u * u) * DEG;
        return pressArm(extend(base, { sh: [0, 0.028 * u] }), [Math.cos(e) * Math.cos(o), Math.sin(e), Math.cos(e) * Math.sin(o)], [-Math.sin(l), Math.cos(l), 0], [0, 0, 1]);
      };
      m.k0 = m.at(0); m.k1 = m.at(1); m.frame = { c: [0, 1.08, 0.04], r: 1.52 };
      m.heat = { p: ["delts"], s: ["triceps", "traps"], h: ["abs", "glutes", "forearms"] };
      cue(m, "front", "Press up until the arms are straight, biceps by your ears", ["gripL", "gripR"]);
      return m;
    };
    MOVES.arnold_press = function () {
      var base = standing({ sh: [0, 0], legs: { f: [0.13, 0], yaw: 10, pole: [0.1, 0, 1] } }), up = extend(base, { sh: [0, 0.028] });
      function key(P, g, pn, pole) { return extend(P, { arms: { g: g, fwd: [0, 1, 0], pn: pn, pole: pole, grip: GRIP } }); }
      var a = key(base, [0.17, 1.50, 0.235], [-0.12, 0, -1], [0.12, -1, 0.6]), b = key(extend(base, { sh: [0, 0.01] }), [0.33, 1.70, 0.17], [-1, 0, 0.12], [0.8, -1, 0.15]), c = extend(up, { arms: overheadTop(up, 0.17, -0.005) }), path = through(a, b, c), ea = elbowOf(a), eb = elbowOf(b), ec = elbowOf(c), em = 2 * eb - (ea + ec) / 2;
      function elbowOf(p) { var J = solve(p).J, x = norm(sub(J.elbowL, J.shoulderL)), y = norm(sub(J.wristL, J.elbowL)); return Math.acos(clamp(dot(x, y), -1, 1)) / DEG; }
      function at(u) {                                               // the hands keep their path, how far they are from the shoulders follows from an evenly opening elbow
        var p = path(u), A = p.arms, f = norm(A.fwd), off = add(mul(f, GRIP.y), mul(norm(perp(A.pn, f)), GRIP.z)), S = solve(p).J.shoulderL;
        return armsOf(p, { g: add(bentTo(S, sub(sub(A.g, off), S), mixn(mixn(ea, em, u), mixn(em, ec, u), u)), off) });
      }
      return pathDef(at, { tempo: [2, 1, 2],
        frame: { c: [0, 1.08, 0.04], r: 1.52 },
        views: { grip: [30, 14, 0.32, "gripL"], elbow: [10, 8, 0.6, "elbowL"], spine: [90, 4, 0.7, "lowback"], feet: [24, 12, 0.5, "feet"] },
        cues: six({
          grip: "Start with the palms facing you, dumbbells in front of your chin",
          elbow: "Elbows open out to the sides as you press, they lead the rotation",
          spine: "Ribs down, glutes tight, no arching of the low back",
          feet: "Feet shoulder-width, knees soft",
          side: "Turn the palms forward smoothly on the way up, finished by forehead height",
          tq: "Straighten the arms overhead, then reverse the turn slowly on the way down",
          pins: { spine: ["lowback", "belly"], side: ["wristL", "gripL"] }
        }),
        heat: { p: ["delts"], s: ["triceps", "traps"], h: ["abs", "glutes", "forearms"] },
        build: function (scene, M) { return twoDB(M, scene); }
      });
    };
    MOVES.front_raise = function () {
      var base = standing({ sh: [0, 0] });
      return def({
        k0: extend(base, { arms: overhand(base, [0, -1, 0.32], 12, [0, 0.1, 1]) }), k1: extend(base, { arms: overhand(base, [0.06, 0.05, 1], 12, [0, 1, 0]) }), tempo: [2, 1, 3], frame: FR,
        views: { grip: [40, 12, 0.32, "gripL"], elbow: [70, 10, 0.6, "elbowL"], spine: [90, 4, 0.75, "back"], feet: [24, 12, 0.5, "feet"] },
        cues: six({
          grip: "Overhand grip, palms facing your thighs, thumbs wrapped",
          elbow: "Arms almost straight, a small elbow bend that stays the same",
          spine: "Stand tall, ribs down, no leaning back to swing the weight up",
          feet: "Feet hip-width, knees soft",
          side: "Raise to shoulder height and stop, palms facing the floor",
          tq: "Lower for 3 seconds, stop just before the dumbbells touch your thighs",
          pins: { side: ["gripL", "shoulderL"] }
        }),
        heat: { p: ["delts"], s: ["chest", "traps"], h: ["abs", "glutes", "forearms"] },
        build: function (scene, M) { return twoDB(M, scene); }
      });
    };

    /* ── abs ── */
    MOVES.russian_twist = function () {
      function at(u) {
        var a = mixn(-1, 1, u), p = { root: { p: [0, 0.135, -0.10], r: [-49, 0, 0] }, lumbar: [4, 0, a * 14], thorax: [4, 0, a * 26], neck: [12, 0, -a * 14], head: [12, 0, -a * 8], sh: [0.01, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
          legs: { a: [0.09, 0.096, 0.55], fdir: [0, 0.42, 1], up: [0, 1, -0.42], pole: [0.08, 1, 0.3] } };
        return endHold(p, [0, 0.03 - 0.07 * a * a, 0.36], 12);
      }
      return pathDef(at, { tempo: [2, 1, 2], acts: ["Ribs turn about 40° to each side", "Hips and knees stay still", "Back stays long, leaning back 45°"],
        frame: { c: [0, 0.45, 0.08], r: 1.05 },
        views: { tq: [32, 14, 1], front: [0, 12, 1], side: [90, 6, 1], back: [180, 14, 1], top: [0, 70, 1], grip: [20, 20, 0.36, "hands"], elbow: [30, 20, 0.55, "elbowL"], spine: [100, 6, 0.7, "back"], feet: [30, 14, 0.5, "feet"] },
        cues: six({
          grip: "Hold one dumbbell by its ends in front of your chest",
          elbow: "Elbows soft; the arms only carry the weight, they don't swing it",
          spine: "Lean back about 45° with a long, straight back, never slumped",
          feet: "Heels lightly on the floor (lift them to make it harder), knees still",
          side: "Turn your ribs and shoulders to one side, eyes follow the weight",
          tq: "Move slowly from side to side, about two seconds each way, and breathe",
          pins: { spine: ["back", "lowback"], side: ["chest"], tq: ["belly"] }
        }),
        heat: { p: ["abs"], s: ["lowback"], h: ["forearms", "delts", "quads"] },
        build: function (scene, M) { scene.add(floorMat(M, 0.9, 1.7, 0.12)); return betweenHands(M, scene); }
      });
    };
    MOVES.plank = function () {
      var top = plankFor(0.356), K = solve(top), S = K.J.shoulderL, w = [0.165, 0.053, S[2] + 0.275];
      var arms = { w: w, pole: [0.25, -1, -0.35], pron: 90, curl: 0.82, spread: 0.1 };
      /* start: the same elbows and toes with the knees resting on the floor */
      var a = 17.5 * DEG, r = 90 - 17.5, low = extend(top, { root: { p: [0, 0, 0], r: [r, 0, 0] } }), S0 = solve(low).J.shoulderL;
      low.root = { p: [0, S[1] - S0[1], S[2] - S0[2]], r: [r, 0, 0] };
      return def({
        k0: extend(low, { arms: arms, neck: [-8, 0, 0] }), k1: extend(top, { arms: arms }), tempo: [1.5, 5, 1.5],
        frame: { c: [0, 0.28, 0.02], r: 1.05 },
        views: { tq: [48, 14, 1], front: [0, 10, 0.95], side: [90, 3, 1], back: [168, 16, 1], top: [0, 78, 1], grip: [50, 30, 0.4, "gripL"], elbow: [60, 12, 0.5, "elbowL"], spine: [90, 4, 0.75, "hips"], feet: [128, 12, 0.4, "feet"] },
        cues: six({
          grip: "Forearms flat and parallel, hands in loose fists",
          elbow: "Elbows right under your shoulders, push the floor away",
          spine: "One straight line from head to heels: ribs down, glutes tight, tailbone tucked",
          feet: "Feet hip-width on the balls of your feet, legs straight",
          side: "Lift the knees and hold still. Hips neither sag nor pike up",
          tq: "Breathe slowly; stop the set when your hips start to drop",
          pins: { spine: ["head", "hips", "ankleL"], side: ["hips"], tq: ["belly"] }
        }),
        heat: { p: ["abs"], s: ["delts"], h: ["glutes", "quads", "lowback", "chest"] },
        build: function (scene, M) { scene.add(floorMat(M, 0.9, 2.0, 0.0)); return function () {}; }
      });
    };

    /* ── corrected takes on demos of the 7-Day plan. The original versions stay in this file as they were; plans.js picks between them ── */
    MOVES.incline_push_up = function () {
      var H = 0.40;
      return pushUp({ wx: 0.30, wy: 0.036 + H, low: 0.215 + H, step: H, g: function (z) { return [0.30, 0.005 + H, z + GRIP.y]; }, hand: PALM,
        cues: six({
          grip: "Hands flat on a bench, sturdy chair or step, slightly wider than your shoulders",
          elbow: "Elbows point back at about 45°, not straight out to the sides",
          spine: "One straight line from head to heels: abs and glutes tight, hips level",
          feet: "Feet together on the balls of your feet, legs straight",
          side: "Lower your chest to the edge with control",
          tq: "Push away until your arms are straight. The lower the surface, the harder it gets",
          pins: { spine: ["head", "hips", "ankleL"], side: ["chest"] }
        }) });
    };
    MOVES.close_push_up = function () {
      return pushUp({ wx: 0.15, wy: 0.041, low: 0.225, back: 0.09, pole: [0.45, 0.35, -1], g: function (z) { return [0.15, 0.010, z + GRIP.y]; }, hand: PALM,
        heat: { p: ["triceps"], s: ["chest", "delts"], h: ["abs", "glutes", "quads", "lowback"] },
        cues: six({
          grip: "Hands flat under your chest, just inside shoulder-width, fingers forward",
          elbow: "Elbows brush your ribs and point straight back: that loads the triceps",
          spine: "One straight line from head to heels: abs and glutes tight, hips level",
          feet: "Feet together on the balls of your feet (or knees down to make it easier)",
          side: "Lower until your chest is a fist above the floor",
          tq: "Push up until your arms are straight and squeeze the triceps",
          pins: { spine: ["head", "hips", "ankleL"], side: ["chest"] }
        }) });
    };
    MOVES.machine_shoulder_press = function () {
      var m = MOVES["db_overhead_press~0"](), up = extend(m.k1, { sh: [0, 0.028] }), S = solve(up).J.shoulderL, c = [0.42, S[1] + 0.34, -0.46];
      m.k1 = extend(up, { arms: extend(overheadTop(up, 0.28, S[2] + 0.02), { pole: [0.6, -1, 0.35] }) }); m.k0 = armsOf(m.k0, { g: [0.43, S[1] + 0.11, S[2] + 0.09], pole: [0.8, -1, 0.35] }); m.frame = { c: [0, 1.06, 0.05], r: 1.5 };
      m.heat = { p: ["delts"], s: ["triceps", "traps"], h: ["abs", "glutes", "forearms"] };
      cue(m, "front", "Press up until the arms are straight but not slammed locked, don't shrug", ["gripL", "gripR"]);
      onLevers(m, c, "arms", true); keepOnBar(m);
      m.build = function (scene, M) {                                // the backrest ends below the neck, the head stays free
        var g = new T.Group(); scene.add(g); pressSeat(g, M, 0.34, 0.56, 0.38);
        mesh(g, gBox(0.80, 0.06, 0.06), M.frame, [0, c[1], c[2]]); mesh(g, gBox(0.6, 0.045, 0.07), M.frame, [0, 0.022, 0.27]);
        var a = lever(g, M, 1, c, [1, 0, 0], m), b = lever(g, M, -1, c, [-1, 0, 0], m);
        return function (K) { a(K.gripL); b(K.gripR); };
      };
      return m;
    };
    /* T-bar row: the bar turns on a floor hinge behind the lifter and runs forward between the legs. The V handle cradles it just behind the plates */
    MOVES.tbar_row = function () {
      var m = straightStart("barbell_row~0", 0.10, [-1, 0, 0]), A = [0, 0.07, -1.35], R = 1.6035, UP = 0.075, k = extend(m.k0, { legs: { a: [0.16, 0.08, 0.02], fdir: [0.12, 0, 1], up: [0, 1, 0], pole: [0.16, 0.5, 1] } });
      function angle(u) { return mixn(15.96, 27.5, u * (0.4 + 0.6 * u)) * DEG; }                                                                // of the bar above the floor
      m.at = function (u) {
        var s = u * (0.4 + 0.6 * u), e = Math.sin(90 * DEG * s), t = angle(u), w = t + 18 * DEG * e, f = (8 + 16 * e) * DEG, d = [0, Math.sin(t), Math.cos(t)], down = [0, -Math.cos(w), Math.sin(w)];
        var g = add(add(A, add(mul(d, R), mul([0, d[2], -d[1]], -0.022))), mul(down, -UP - 0.022));                                                                            // w: the handle tips with the forearms, f: the hands roll around the grips, so the wrists stay straight
        return extend(k, { arms: { g: [0.085, g[1], g[2]], fwd: add(mul(down, Math.cos(f)), [-Math.sin(f), 0, 0]), pn: add([-Math.cos(f), 0, 0], mul(down, -Math.sin(f))), pole: lerp([0.9, 0.2, -0.6], [0.5, 0.5, -1], s), grip: GRIP } });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.frame = { c: [0, 0.80, -0.22], r: 1.45 };
      m.build = function (scene, M) {
        var bar = stick(scene, 0.0145, M.steel, 14), sleeve = stick(scene, 0.025, M.steel, 16), collar = stick(scene, 0.036, M.steel, 16), tube = stick(scene, 0.032, M.frame, 16), pg = new T.Group(), hs = [], cs = [], i; scene.add(pg);
        mesh(scene, gBox(0.44, 0.03, 0.44), M.frame, [0, 0.015, A[2]]); mesh(scene, gBox(0.12, 0.07, 0.10), M.frame, [0, 0.06, A[2]]);
        mesh(pg, gCyl(0.14, 0.14, 0.04, 32), M.plate, null, null, [Math.PI / 2, 0, 0]); mesh(pg, gCyl(0.105, 0.105, 0.03, 32), M.rubber, [0, 0, 0.036], null, [Math.PI / 2, 0, 0]); mesh(pg, gCyl(0.036, 0.036, 0.03, 16), M.frame, [0, 0, 0.068], null, [Math.PI / 2, 0, 0]);
        for (i = 0; i < 2; i++) { hs.push(stick(scene, GRIP.r, M.rubber, 14)); cs.push(stick(scene, 0.006, M.steel, 8), stick(scene, 0.006, M.steel, 8)); }
        return function (K, u) {
          var t = angle(u), d = [0, Math.sin(t), Math.cos(t)], n = [0, d[2], -d[1]], h = add(A, mul(d, R)), c = add(h, mul(d, 0.215)), low = add(h, mul(n, -0.022));
          aim(bar, A, c); aim(tube, A, add(A, mul(d, 0.22))); aim(collar, add(h, mul(d, 0.165)), add(h, mul(d, 0.192))); aim(sleeve, add(h, mul(d, 0.18)), add(h, mul(d, 0.42)));
          pg.position.set(c[0], c[1], c[2]); orientZ(pg, d);
          [K.gripL, K.gripR].forEach(function (G, j) {
            var x = mul(norm(G.x), 0.058), a = add(G.p, x), b = sub(G.p, x);
            aim(hs[j], a, b); aim(cs[j * 2], a, low); aim(cs[j * 2 + 1], b, low);
          });
        };
      };
      return m;
    };
    /* hip thrusts off a bench: the shoulder blades turn on the front edge of the pad. The hips start just above the floor and finish in one
       straight line from the shoulders to the knees, with the shins vertical */
    function benchThrust(k, u) {
      var p = extend(k, { root: { p: [0, 0, 0], r: [mixn(46, 3.65, u) - 90, 0, 0] } }), b = solve(p).J.back;
      p.root.p = [0, 0.437 - b[1], -0.369 - b[2]];
      return p;
    }
    /* a bar in the crease of the hips: while they are bent, the thighs push it up toward the belly. z = how far it lies in front of the hip joints */
    function onHips(p, u, z) { var P = solve(p).pelvis; return add(P.p, qrot(P.q, [0, 0.036 + 0.087 * Math.pow(1 - u, 2.2), z])); }
    MOVES.barbell_hip_thrust = function () {
      var m = MOVES.hip_thrust(), k = extend(m.k0, { legs: extend(m.k0.legs, { a: [0.17, 0.092, 0.480] }) }), bench = thrustVar({ nobar: true }).build;
      m.at = function (u) {
        var p = benchThrust(k, u), b = onHips(p, u, 0.131);
        p.arms = { g: [0.27, b[1], b[2]], fwd: [0, 0, 1], pn: [0, -1, 0], pole: [1, 0.1, 0.1], grip: GRIP };
        return straightWrists(p, "arms");
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["glutes"], s: ["hams", "quads"], h: ["abs", "back"] };
      m.build = function (scene, M) {
        bench(scene, M); var b = barbell(M), pad = mesh(scene, gCyl(0.035, 0.035, 0.34, 18), M.pad, null, null, [0, 0, Math.PI / 2]); scene.add(b);
        return function (K) { var g = K.gripL.p; b.position.set(0, g[1], g[2]); pad.position.set(0, g[1], g[2]); };
      };
      return m;
    };
    /* the hips and the ankles stay put, so the knees can't move: the platform travels with the balls of the feet */
    MOVES.leg_press_calf = function () {
      var m = MOVES["calf_raise~0"](), al = 40 * DEG, d = [0, Math.sin(al), Math.cos(al)], f0 = [0, d[2], -d[1]], A = add([0, 0.40, 0], add(mul(d, 0.842), [0.075, 0, 0]));
      function legs(deg) { var t = deg * DEG; return { a: A, fdir: add(mul(f0, Math.cos(t)), mul(d, Math.sin(t))), up: add(mul(d, -Math.cos(t)), mul(f0, Math.sin(t))), pole: [0.2, f0[1], f0[2]], toe: Math.max(0, deg) * 0.4 }; }
      m.k0 = extend(m.k0, { legs: legs(-15), neck: [1, 0, 0], head: [4, 0, 0] }); m.k1 = extend(m.k1, { legs: legs(38), neck: [1, 0, 0], head: [4, 0, 0] });
      m.heat = { p: ["calves"], s: [], h: ["quads", "glutes", "abs"] };
      var sled = m.build;
      m.build = function (scene, M) {                                // the pads start where the back and the hips end
        var run = sled(scene, M), back = gPad(0.46, 0.09, 0.95, 0.025), low = gPad(0.46, 0.09, 0.42, 0.025);
        scene.traverse(function (o) { if (o.geometry === back) o.translateY(-0.119); else if (o.geometry === low) o.translateY(-0.05); });
        return run;
      };
      return m;
    };
    /* the pec deck used backwards: chest on the pad, both arms sweep back as one piece with a soft elbow */
    MOVES.reverse_pec_deck = function () {
      var seatY = 0.47, base = { root: { p: [0, seatY + 0.098, -0.02], r: [8, 0, 0] }, lumbar: [2, 0, 0], thorax: [2, 0, 0], neck: [-3, 0, 0], head: [-2, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { f: [0.21, 0.40], yaw: 12, pole: [0.35, 0.4, 1] } };
      function sweep(u) {                                            // level: the handles stay at one height, so the levers keep their length
        var a = mixn(4.6, 96.8, u) * DEG, p = extend(base, { sh: [mixn(0.014, -0.016, u), 0] }), y = -0.05, i, G;
        for (i = 0; i < 4; i++) { p.arms = fkArm(base, [Math.sin(a), y, Math.cos(a)], 20, 0, [-Math.cos(a), 0, Math.sin(a)]); G = solve(p).gripL; y += (1.108 - G.p[1] - 0.085 * Math.abs(norm(G.x)[1])) / 0.62; }
        return p;
      }
      var hub = axisOf({ k0: sweep(0), k1: sweep(1), at: sweep }, 0.085);
      return def({
        k0: sweep(0), k1: sweep(1), at: sweep, tempo: [2, 1, 3],
        frame: { c: [0, 0.92, 0.10], r: 1.4 },
        views: { tq: [140, 20, 1], front: [180, 12, 1.05], side: [90, 5, 1], back: [30, 16, 1.05], top: [180, 72, 0.95], grip: [140, 18, 0.36, "gripL"], elbow: [160, 50, 0.65, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [120, 14, 0.55, "feet"] },
        cues: six({
          grip: "Take the handles with the palms facing each other, thumbs wrapped, wrists straight",
          elbow: "A soft elbow bend that stays the same, elbows at shoulder height",
          spine: "Chest on the pad, spine long, shoulders down away from your ears",
          feet: "Feet flat on the floor, seat height so the handles are level with your shoulders",
          side: "Sweep the arms wide and back until they are in line with your body, squeeze the rear delts",
          tq: "Return slowly for 3 seconds and don't let the weights touch",
          pins: { side: ["gripL", "shoulderL"] }
        }),
        heat: { p: ["delts"], s: ["back", "traps"], h: ["triceps", "forearms"] },
        acts: ["Shoulders 5° → 97° from straight ahead · sweep back"],     // measured against the torso, a level sweep would read as "lower the arm"
        build: function (scene, M) {
          var g = new T.Group(), top = 1.60, pz = hub.z; scene.add(g);
          mesh(g, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, -0.34]); mesh(g, gBox(0.07, 0.045, 1.1), M.frame, [0, 0.022, 0.16]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, 0.72]);
          mesh(g, gBox(0.07, seatY - 0.09, 0.07), M.frame, [0, (seatY - 0.09) / 2 + 0.02, -0.07]); mesh(g, gPad(0.38, 0.07, 0.40, 0.022), M.pad, [0, seatY - 0.035, -0.08]);
          mesh(g, gPad(0.22, 0.07, 0.40, 0.022), M.pad, [0, seatY + 0.43, 0.205], null, [Math.PI / 2 + 0.12, 0, 0]); mesh(g, gBox(0.06, 0.06, 0.22), M.frame, [0, seatY + 0.42, 0.33]);
          mesh(g, gBox(0.09, top + 0.06, 0.09), M.frame, [0, (top + 0.06) / 2, 0.46]); mesh(g, gBox(0.30, 0.8, 0.15), M.stack, [0, 0.46, 0.62]);      // the hands start right above the stack
          for (var i = 0; i < 7; i++) mesh(g, gBox(0.31, 0.012, 0.155), M.frame, [0, 0.15 + i * 0.1, 0.62]);
          mesh(g, gBox(0.76, 0.07, 0.09), M.frame, [0, top + 0.035, pz]); mesh(g, gBox(0.09, 0.07, 0.50 - pz), M.frame, [0, top + 0.035, (0.50 + pz) / 2]);
          function lever(s) { mesh(g, gCyl(0.05, 0.05, 0.10, 20), M.steel, [s * hub.x, top - 0.03, pz]); return { s: s, a: stick(g, 0.024, M.frame), b: stick(g, 0.024, M.frame), h: stick(g, 0.0165, M.rubber, 16), k: mesh(g, gSphere(), M.frame, null, [0.03, 0.03, 0.03]) }; }
          function set(A, G) {
            var ax = norm(G.x); if (ax[1] < 0) ax = mul(ax, -1);
            var hi = add(G.p, mul(ax, 0.085)), y = top - 0.07, w = norm([hi[0] - A.s * hub.x, 0, hi[2] - pz]), e = [A.s * hub.x + w[0] * hub.r, y, pz + w[2] * hub.r];      // a lever of one length
            aim(A.h, sub(G.p, mul(ax, 0.085)), hi); aim(A.b, hi, e); aim(A.a, [A.s * hub.x, y, pz], e); A.k.position.set(e[0], e[1], e[2]);
          }
          var L = lever(1), R = lever(-1);
          return function (K) { set(L, K.gripL); set(R, K.gripR); };
        }
      });
    };

    /* the free right hand, flat on its thigh: t = how far along from the knee (0) to the hip (1) */
    function restOnThigh(P, t) {
      var J = solve(P).J, f = norm(sub(J.kneeR, J.hipR));
      return { g: add(lerp(J.kneeR, J.hipR, t), [0, 0.085, 0]), fwd: add(f, [0.2, 0, 0]), pn: [0, -1, 0], flat: true, curl: 0.22, spread: 0.25, pole: [-1, -0.1, -0.7] };
    }
    /* one arm on the reverse pec deck: the other handle stays parked at the front */
    MOVES.one_arm_reverse_fly = function () {
      var m = MOVES.reverse_pec_deck(), park = solve(m.k0).gripR, both = m.build, rest = restOnThigh(m.k0, 0.45);
      var two = m.at; m.at = function (u) { var k = two(u); return extend(k, { shL: k.sh, shR: [0, 0], armL: k.arms, armR: rest }); }; m.k0 = m.at(0); m.k1 = m.at(1);
      m.build = function (scene, M) { var set = both(scene, M); return function (K) { set({ gripL: K.gripL, gripR: park }); }; };
      m.cues = six({
        grip: "Neutral grip on one handle, palm facing in, thumb wrapped, wrist straight",
        elbow: "A soft elbow bend that stays the same, elbow at shoulder height",
        spine: "Chest on the pad, shoulders square and down, no twisting to get more range",
        feet: "Feet flat on the floor, seat height so the handle is level with your shoulder",
        side: "Sweep the arm back until it is in line with your body, squeeze the rear delt",
        tq: "Return slowly for 3 seconds. Finish the set, then swap arms",
        pins: { grip: ["gripL"], elbow: ["elbowL"], spine: ["chest", "back"], side: ["gripL", "shoulderL"], tq: ["gripL"] }
      });
      m.heat = { p: ["delts"], s: ["back", "traps"], h: ["abs", "forearms", "glutes"] };
      m.acts = ["Shoulder 5° → 97° from straight ahead · sweep back"];
      return m;
    };
    /* one handle on a chest-high pulley: the pull ends at the side of the waist and the shoulders stay square */
    MOVES.one_arm_cable_row = function () {
      var m = MOVES.seated_row(), rest = restOnThigh(m.k0, 0.45), a = extend(m.k0, { shL: [0.02, 0], shR: [0, 0], armR: rest }), b = extend(m.k1, { shL: [-0.018, 0], shR: [0, 0], armR: rest });
      var S = solve(a).J.shoulderL, w = solve(b).J.belly, f = [-0.12, -0.16, 1];
      m.k0 = extend(a, { armL: { g: reachTo(S, f, LOCK, f, [-1, 0, 0]), fwd: f, pn: [-1, 0, 0], pole: [0.3, -1, -0.3], grip: GRIP } });
      m.k1 = extend(b, { armL: { g: [0.215, w[1] + 0.02, w[2] + 0.01], fwd: [-0.04, 0.02, 1], pn: [-1, 0, 0], pole: [0.12, -0.3, -1], grip: GRIP } });
      m.cues = six({
        grip: "Neutral grip on the single handle, palm facing in, thumb wrapped",
        elbow: "Drive the elbow straight back past your ribs, close to your side",
        spine: "Sit tall, chest up, shoulders square: no twisting and no rocking",
        feet: "Feet braced on the plate, knees softly bent",
        side: "Pull the handle to the side of your waist and squeeze the shoulder blade",
        tq: "Return for 2 seconds and let the shoulder stretch forward. Finish the set, then swap arms",
        pins: { grip: ["gripL"], elbow: ["elbowL"], feet: ["footL", "footR", "kneeL"], tq: ["gripL"] }
      });
      m.heat = { p: ["lats", "back"], s: ["biceps", "traps"], h: ["abs", "lowback", "forearms"] };
      m.build = function (scene, M) {
        var tw = tower(scene, M, 0, 1.55, Math.PI, 0.78), h = stick(scene, 0.016, M.rubber, 16), c = stick(scene, 0.0035, M.plate, 8), ring = mesh(scene, gSphere(), M.steel, null, [0.012, 0.012, 0.012]);
        var straps = [stick(scene, 0.0045, M.steel, 8), stick(scene, 0.0045, M.steel, 8)];
        mesh(scene, gPad(0.34, 0.07, 0.5, 0.022), M.pad, [0, 0.365, -0.05]); mesh(scene, gBox(0.07, 0.32, 0.07), M.frame, [0, 0.19, -0.05]);
        mesh(scene, gBox(0.07, 0.04, 2.0), M.frame, [0, 0.02, 0.6]); mesh(scene, gBox(0.55, 0.05, 0.3), M.frame, [0, 0.31, 0.88], null, [-0.25, 0, 0]);
        return function (K) {                                        // a D-handle: the grip, two straps to a ring, the cable
          var G = K.gripL, x = mul(norm(G.x), 0.066), r = add(G.p, mul(norm(sub(tw.pul, G.p)), 0.13));
          aim(h, sub(G.p, x), add(G.p, x)); aim(straps[0], add(G.p, x), r); aim(straps[1], sub(G.p, x), r); aim(c, r, tw.pul); ring.position.set(r[0], r[1], r[2]);
        };
      };
      return m;
    };

    /* ── machines whose handles sit on levers ── */
    /* the pivot c moved as little as possible to where both ends a and b of the arc are equally far away, seen from the side */
    function evenHub(c, a, b) { var d = norm([0, b[1] - a[1], b[2] - a[2]]); return add(c, mul(d, dot(sub(mid(a, b), c), d))); }
    /* the point between a and b on the arc round the pivot c, seen from the side: the lever keeps its length */
    function swing(c, a, b, u) {
      function polar(p) { return [len([0, p[1] - c[1], p[2] - c[2]]), Math.atan2(p[1] - c[1], p[2] - c[2])]; }
      var A = polar(a), Z = polar(b), r = mixn(A[0], Z[0], u), t = mixn(A[1], Z[1], u);
      return [mixn(a[0], b[0], u), c[1] + r * Math.sin(t), c[2] + r * Math.cos(t)];
    }
    /* turns the hands of a pose until the wrists are in line with the forearms. key: "arms" for both, "armL" for the left one */
    function straightWrists(p, key) {
      for (var i = 0, J; i < 4; i++) { p[key] = extend(p[key], {}); J = solve(p).J; p[key].fwd = norm(lerp(p[key].fwd, norm(sub(J.wristL, J.elbowL)), 0.7)); }
      return p;
    }
    /* the hands of a two-pose move ride on levers round c. The wrists stay straight unless `own` keeps the hands' own angle */
    function onLevers(m, c, key, own) {
      var a = m.k0, b = m.k1;
      m.at = function (u) {
        var p = mixPose(a, b, u);
        p[key] = extend(p[key], { g: swing(c, a[key].g, b[key].g, u) });
        return own ? p : straightWrists(p, key);
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      return m;
    }
    /* one lever: hub, arm, a short bar to the end of the handle that points along `end`, and the handle, which turns with the hand.
       The arm keeps one length: the mean of the two ends of the rep m */
    function lever(g, M, s, c, end, m) {
      var hub = [s * c[0], c[1], c[2]], R = (reach(m.k0) + reach(m.k1)) / 2, arm = stick(g, 0.024, M.frame, 14), bar = stick(g, 0.019, M.frame), h = stick(g, 0.0165, M.rubber, 16), k = mesh(g, gSphere(), M.frame, null, [0.027, 0.027, 0.027]);
      mesh(g, gCyl(0.05, 0.05, 0.09, 20), M.steel, hub, null, [0, 0, Math.PI / 2]);
      function along(G, d) { var x = norm(G.x); return dot(x, d) < 0 ? mul(x, -1) : x; }
      function reach(k) { var G = solve(k).gripL; return len(sub(add(add(G.p, mul(along(G, [s * end[0], end[1], end[2]]), 0.085)), [0.07, 0, 0]), c)); }
      return function (G) {
        var x = along(G, end), z = add(G.p, mul(x, 0.085)), e = add(hub, mul(norm(sub(add(z, [s * 0.07, 0, 0]), hub)), R));
        aim(h, sub(G.p, mul(x, 0.075)), z); aim(bar, z, e); aim(arm, hub, e); k.position.set(e[0], e[1], e[2]);
        return e;
      };
    }
    /* seat, backrest, base and weight stack of a press machine. The backrest starts where the back ends. w, l: its size, sw: seat width */
    function pressSeat(g, M, w, l, sw) {
      var y = 0.47, L = 4 * DEG, P = [0, y + 0.098, -0.03], up = [0, Math.cos(L), -Math.sin(L)], n = [0, Math.sin(L), Math.cos(L)];
      slabAt(g, M.pad, w, 0.09, l, add(add(P, mul(up, l / 2 - 0.025)), mul(n, -0.21)), n);
      [0.70, l + 0.42].forEach(function (h) { mesh(g, gBox(0.06, 0.05, 0.18), M.frame, [0, h, -0.40]); });
      mesh(g, gPad(sw, 0.07, 0.48, 0.022), M.pad, [0, y - 0.035, 0.06]); mesh(g, gBox(0.07, y - 0.09, 0.07), M.frame, [0, (y - 0.09) / 2 + 0.02, 0.06]);
      mesh(g, gBox(0.09, 1.6, 0.09), M.frame, [0, 0.8, -0.52]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.78]);
      mesh(g, gBox(0.07, 0.045, 1.25), M.frame, [0, 0.022, -0.33]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.95]);
    }
    /* chest press: elbows start just behind the torso with the forearms pointing the way the handles go, so the wrists stay straight */
    MOVES.machine_chest_press = function () {
      var m = MOVES["push_up~2"](), S = solve(m.k0).J.shoulderL, c = [0.42, 0.22, 0.377], end = reachTo(S, [0.04, -0.17, 1], 0.991, [-0.02, 0, 1], [-1, 0, 0]);
      m.k0 = armsOf(m.k0, { g: [0.35, S[1] - 0.10, S[2] + 0.234], fwd: [-0.10, 0.10, 1], pn: [-1, 0, -0.1], pole: [0.7, -0.62, -0.35] });
      m.k1 = armsOf(m.k1, { g: end, fwd: [-0.02, 0, 1], pn: [-1, 0, 0], pole: [0.7, -0.6, -0.3] });
      onLevers(m, c, "arms");
      m.heat = { p: ["chest"], s: ["triceps", "delts"], h: ["back", "forearms", "abs"] };
      m.build = function (scene, M) {
        var g = new T.Group(); scene.add(g); pressSeat(g, M, 0.34, 0.85, 0.38);
        mesh(g, gBox(0.91, 0.045, 0.07), M.frame, [0, 0.022, 0.27]);
        [1, -1].forEach(function (s) { mesh(g, gBox(0.07, 0.045, 0.2), M.frame, [s * c[0], 0.022, 0.34]); mesh(g, gBox(0.05, c[1], 0.06), M.frame, [s * c[0], c[1] / 2, c[2]]); });
        var a = lever(g, M, 1, c, [0, -1, 0], m), b = lever(g, M, -1, c, [0, -1, 0], m);
        return function (K) { a(K.gripL); b(K.gripR); };
      };
      return m;
    };
    /* seated dip: the forearms stay in line with the hands, so the wrists are straight while the palms push down */
    MOVES.triceps_dip_machine = function () {
      var m = MOVES["cable_pushdown~0"](), S = solve(m.k0).J.shoulderL, c = [0.35, 0.435, -0.50], f = [0.05, -0.985, 0.17];
      m.k0 = armsOf(m.k0, { g: [0.275, S[1] - 0.454, S[2] + 0.011], fwd: [0, -0.8, 0.6], pn: [-1, 0, 0], pole: [0.25, 0.1, -1] });
      m.k1 = armsOf(m.k1, { g: reachTo(S, [0.17, -1, 0.06], 0.9995, f, [-1, 0, 0]), fwd: f, pn: [-1, 0, 0], pole: [0.3, 0, -1] });
      onLevers(m, c, "arms");
      m.heat = { p: ["triceps"], s: ["chest", "delts"], h: ["lats", "forearms", "abs"] };
      m.build = function (scene, M) {
        var g = new T.Group(); scene.add(g); pressSeat(g, M, 0.30, 0.56, 0.32);
        mesh(g, gBox(0.62, 0.06, 0.06), M.frame, [0, c[1], c[2]]); mesh(g, gBox(0.6, 0.045, 0.07), M.frame, [0, 0.022, 0.27]);
        var a = lever(g, M, 1, c, [0, 0, -1], m), b = lever(g, M, -1, c, [0, 0, -1], m);
        return function (K) { a(K.gripL); b(K.gripR); };
      };
      return m;
    };
    /* a plate-loaded row: chest pad, seat and one lever per side round c. Gives a function that makes the lever of a side */
    function rowFrame(scene, M, c, m) {
      var g = new T.Group(); scene.add(g);
      mesh(g, gBox(0.07, 0.045, 1.35), M.frame, [0, 0.022, 0.26]); mesh(g, gBox(0.66, 0.045, 0.07), M.frame, [0, 0.022, -0.36]); mesh(g, gBox(0.74, 0.045, 0.07), M.frame, [0, 0.022, 0.90]);
      mesh(g, gPad(0.36, 0.07, 0.40, 0.022), M.pad, [0, 0.435, -0.08]); mesh(g, gBox(0.07, 0.38, 0.07), M.frame, [0, 0.21, -0.07]);
      mesh(g, gPad(0.25, 0.07, 0.36, 0.022), M.pad, [0, 0.92, 0.205], null, [Math.PI / 2 + 0.12, 0, 0]); mesh(g, gBox(0.06, 0.06, 0.32), M.frame, [0, 0.93, 0.40]);
      mesh(g, gBox(0.08, 0.96, 0.08), M.frame, [0, 0.48, c[2]]); mesh(g, gBox(0.62, 0.06, 0.06), M.frame, [0, c[1], c[2]]);
      return function (s) {
        var set = lever(g, M, s, c, [0, -1, 0], m), hub = [s * c[0], c[1], c[2]], plate = mesh(g, gCyl(0.15, 0.15, 0.04, 32), M.plate, null, null, [0, 0, Math.PI / 2]), cap = mesh(g, gCyl(0.03, 0.03, 0.07, 16), M.steel, null, null, [0, 0, Math.PI / 2]);
        return function (G) { var p = add(lerp(hub, set(G), 0.42), [s * 0.055, 0, 0]); plate.position.set(p[0], p[1], p[2]); cap.position.set(p[0] + s * 0.015, p[1], p[2]); };
      };
    }
    /* sitting at that row with the chest on the pad */
    function atRow(k) { return extend(k, { root: { p: [0, 0.568, -0.02], r: [8, 0, 0] }, lumbar: [2, 0, 0], thorax: [2, 0, 0], neck: [-3, 0, 0], legs: { f: [0.21, 0.40], yaw: 12, pole: [0.35, 0.4, 1] } }); }
    /* both arms, pulled to the lower ribs */
    MOVES.chest_supported_row = function () {
      var m = MOVES["barbell_row~1"](), base = atRow(m.k0), c = [0.35, 0.25, 0.577], a = extend(base, { sh: [0.02, 0] }), S = solve(a).J.shoulderL, f = [0, -0.2, 1];
      m.k0 = armsOf(a, { g: reachTo(S, [0.10, -0.20, 1], LOCK, f, [-1, 0, 0]), fwd: f, pn: [-1, 0, 0], pole: [0.2, -1, -0.3] });
      m.k1 = armsOf(extend(base, { sh: [-0.018, 0] }), { g: [0.255, 0.82, 0.215], fwd: [0, -0.1, 1], pn: [-1, 0, 0], pole: [0.15, -0.2, -1] });
      onLevers(m, c, "arms");
      m.heat = { p: ["lats", "back"], s: ["biceps", "traps"], h: ["abs", "forearms"] };
      m.build = function (scene, M) { var side = rowFrame(scene, M, c, m), L = side(1), R = side(-1); return function (K) { L(K.gripL); R(K.gripR); }; };
      return m;
    };
    /* one arm on that machine: the right handle stays parked at the front */
    MOVES.one_arm_machine_row = function () {
      var m = MOVES["seated_row~1"](), base = extend(atRow(m.k0), { shR: [0, 0] });
      var c = [0.35, 0.25, 0.555], a = extend(base, { armR: restOnThigh(base, 0.45), shL: [0.02, 0] }), S = solve(a).J.shoulderL, f = [0, -0.28, 1];
      m.k0 = extend(a, { armL: { g: reachTo(S, [0.10, -0.30, 1], LOCK, f, [-1, 0, 0]), fwd: f, pn: [-1, 0, 0], pole: [0.2, -1, -0.3], grip: GRIP } });
      m.k1 = extend(a, { shL: [-0.018, 0], armL: { g: [0.255, 0.765, 0.225], fwd: [0, -0.1, 1], pn: [-1, 0, 0], pole: [0.1, -0.2, -1], grip: GRIP } });
      onLevers(m, c, "armL");
      m.cues = six({
        grip: "Neutral grip on one handle, palm facing in, thumb wrapped, wrist straight",
        elbow: "Drive the elbow back past your torso, close to your side",
        spine: "Chest firmly on the pad, spine long, no rocking, twisting or shrugging",
        feet: "Feet flat on the floor, seat set so the pad supports your chest",
        side: "Pull to the side of your waist, squeeze the shoulder blade and pause",
        tq: "Return slowly for 2 seconds until the arm is long. Finish the set, then swap arms",
        pins: { grip: ["gripL"], elbow: ["elbowL"], spine: ["chest", "back"], side: ["gripL", "back"], tq: ["gripL"] }
      });
      m.heat = { p: ["lats", "back"], s: ["biceps", "traps"], h: ["abs", "forearms"] };
      m.build = function (scene, M) {
        var side = rowFrame(scene, M, c, m), park = solve(m.k0).gripL, L = side(1), R = side(-1);
        R({ p: [-park.p[0], park.p[1], park.p[2]], x: [-park.x[0], park.x[1], park.x[2]] });
        return function (K) { L(K.gripL); };
      };
      return m;
    };
    /* decline crunch: lying on the board instead of in it, the feet flat under the rollers, the hands beside the ears all the way */
    MOVES.decline_crunch = function () {
      var m = MOVES["cable_crunch~1"](), al = 25 * DEG, d = [0, Math.sin(al), Math.cos(al)], n = [0, d[2], -d[1]], P = [0, 0.70, -0.06];          // d: up the board toward the feet, n: away from it
      function on(s, h) { return add(P, add(mul(d, s), mul(n, h - 0.129))); }                                                                    // a point s along the board from the hips, h above it
      var A = add(on(0.60, 0.075), [0.12, 0, 0]);
      function pose(u) {
        var p = extend(m.k0, { root: { p: P, r: [-115, 0, 0] }, lumbar: [16 * u, 0, 0], thorax: [38 * u, 0, 0], neck: [mixn(6, 10, u), 0, 0], legs: { a: A, fdir: d, up: n, pole: [0.12, n[1], n[2]] } });
        var K = solve(p), q = K.head.q;
        p.arms = { g: add(K.J.head, qrot(q, [0.155, -0.015, 0.03])), fwd: qrot(q, [-0.86, 0.42, -0.2]), pn: qrot(q, [-0.3, 0, 0.95]), flat: true, curl: 0.25, spread: 0.2, pole: qrot(q, [1, 0, 0.25]) };       // fingertips at the ears
        return p;
      }
      m.at = pose; m.k0 = pose(0); m.k1 = pose(1);
      m.frame = { c: [0, 0.76, -0.04], r: 1.1 }; m.views.grip = [70, 38, 0.36, "gripL"];
      m.heat = { p: ["abs"], s: [], h: ["quads", "glutes"] };
      m.build = function (scene, M) {
        slabAt(scene, M.pad, 0.34, 0.08, 1.56, on(-0.05, -0.06), n);
        [0.42, -0.58].forEach(function (s) { var t = on(s, -0.11); mesh(scene, gBox(0.07, t[1], 0.07), M.frame, [0, t[1] / 2, t[2]]); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, t[2]]); });
        mesh(scene, gBox(0.07, 0.04, 0.92), M.frame, [0, 0.02, (on(0.42, 0)[2] + on(-0.58, 0)[2]) / 2 + 0.05]);
        var r = on(0.69, 0.127), low = on(0.69, -0.14);
        [1, -1].forEach(function (s) {
          mesh(scene, gCyl(0.045, 0.045, 0.17, 20), M.pad, [s * 0.12, r[1], r[2]], null, [0, 0, Math.PI / 2]);
          aim(stick(scene, 0.014, M.steel), [s * 0.23, low[1], low[2]], [s * 0.23, r[1], r[2]]);
        });
        aim(stick(scene, 0.014, M.steel), [-0.235, r[1], r[2]], [0.235, r[1], r[2]]); aim(stick(scene, 0.018, M.frame), [-0.235, low[1], low[2]], [0.235, low[1], low[2]]);
        return function () {};
      };
      return m;
    };

    /* incline press machine: head and back on the pad, the levers come down from a beam above and behind the head */
    MOVES.machine_incline_press = function () {
      var m = MOVES["incline_press~2"](), L = 38 * DEG, P = [0, 0.568, -0.03], up = [0, Math.cos(L), -Math.sin(L)], n = [0, Math.sin(L), Math.cos(L)], c = [0.42, 1.62, -0.53];      // up: along the back, n: away from the pad
      eachKey(m, function (k) { return extend(k, { neck: [2, 0, 0], head: [3, 0, 0] }); });
      var S = solve(m.k0).J.shoulderL, d = [0.04, 0.66, 0.75];
      m.k0 = armsOf(m.k0, { g: add(add(S, [0.145, 0, 0]), add(mul(up, -0.07), mul(n, 0.225))), fwd: n, pn: [-1, 0, 0], pole: [0.75, -0.6, 0] });
      m.k1 = armsOf(m.k1, { g: reachTo(S, d, 0.991, d, [-1, 0, 0]), fwd: d, pn: [-1, 0, 0], pole: [0.7, -0.6, 0.2] });
      onLevers(m, c, "arms");
      m.heat = { p: ["chest", "delts"], s: ["triceps"], h: ["back", "forearms", "abs"] };
      m.build = function (scene, M) {
        var g = new T.Group(); scene.add(g);
        slabAt(g, M.pad, 0.34, 0.09, 0.85, add(add(P, mul(up, 0.40)), mul(n, -0.21)), n); mesh(g, gPad(0.38, 0.07, 0.46, 0.022), M.pad, [0, 0.41, 0.08]);
        mesh(g, gBox(0.07, 0.36, 0.07), M.frame, [0, 0.2, 0.08]); mesh(g, gBox(0.09, c[1], 0.09), M.frame, [0, c[1] / 2, -0.82]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -1.02]);
        mesh(g, gBox(0.07, 0.045, 1.35), M.frame, [0, 0.022, -0.42]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -1.12]); mesh(g, gBox(0.7, 0.045, 0.07), M.frame, [0, 0.022, 0.24]);
        mesh(g, gBox(0.07, 0.07, 0.24), M.frame, [0, c[1] - 0.02, (c[2] - 0.80) / 2]); mesh(g, gBox(0.78, 0.06, 0.06), M.frame, [0, c[1], c[2]]);
        var a = lever(g, M, 1, c, [0, 1, 0], m), b = lever(g, M, -1, c, [0, 1, 0], m);
        return function (K) { a(K.gripL); b(K.gripR); };
      };
      return m;
    };
    /* leg press: head, back and hips on the pads, feet shoulder-width, from about 90° to just short of straight */
    MOVES.sled_leg_press = function () {
      var m = MOVES.leg_press(), al = 40 * DEG, d = [0, Math.sin(al), Math.cos(al)], n = [0, d[2], -d[1]], P = [0, 0.40, 0], bd = [0, Math.sin(38 * DEG), -Math.cos(38 * DEG)], bn = [0, -bd[2], bd[1]];        // d: up the rails, n: away from them; bd, bn: the same for the backrest
      var hold = straightWrists(extend(m.k0, { arms: extend(m.k0.arms, { g: [0.32, 0.50, 0.12], fwd: [0.1, 0.15, 1], pn: [-1, 0, 0] }) }), "arms");
      function pose(D) { return extend(hold, { neck: [1, 0, 0], head: [4, 0, 0], legs: { a: add(add(P, mul(d, D)), [0.17, 0, 0]), fdir: add(n, [0.17, 0, 0]), up: mul(d, -1), pole: add(n, [0.45, 0, 0]), toe: 0 } }); }
      m.k0 = pose(0.61); m.k1 = pose(0.857); m.views.elbow = [172, 42, 0.6, "kneeL"]; m.views.feet = [152, 28, 0.5, "feet"];      // from behind, in front the platform hides the feet
      m.heat = { p: ["quads", "glutes"], s: ["hams", "calves"], h: ["abs", "lowback"] };
      m.build = function (scene, M) {
        var g = new T.Group(), H = solve(m.k0); scene.add(g);
        slabAt(g, M.pad, 0.46, 0.09, 0.95, add(add(P, mul(bd, 0.40)), mul(bn, -0.219)), bn); mesh(g, gPad(0.46, 0.09, 0.42, 0.025), M.pad, [0, 0.22, 0.16], null, [-0.14, 0, 0]);
        mesh(g, gBox(0.07, 0.52, 0.07), M.frame, [0, 0.26, -0.64]); mesh(g, gBox(0.07, 0.2, 0.07), M.frame, [0, 0.1, -0.22]); mesh(g, gBox(0.07, 0.04, 1.0), M.frame, [0, 0.02, -0.22]); mesh(g, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, -0.68]); mesh(g, gBox(0.68, 0.04, 0.07), M.frame, [0, 0.02, 0.2]);
        [H.gripL, H.gripR].forEach(function (G, i) {
          var s = i ? -1 : 1, a = [s * 0.34, 0.14, 0.1], x = mul(norm(G.x), G.x[1] > 0 ? 1 : -1);
          aim(stick(g, 0.035, M.frame, 10), a, add(a, mul(d, 1.5))); mesh(g, gBox(0.07, 0.34, 0.5), M.frame, [s * 0.34, 0.17, 0.35]);
          aim(stick(g, 0.0165, M.rubber, 16), sub(G.p, mul(x, 0.07)), add(G.p, mul(x, 0.08))); aim(stick(g, 0.014, M.steel), sub(G.p, mul(x, 0.2)), sub(G.p, mul(x, 0.06)));
        });
        var q = qbasis([1, 0, 0], d, cross([1, 0, 0], d)), plate = mesh(g, gBox(0.74, 0.045, 0.52), M.steel), slab = mesh(g, gBox(0.64, 0.28, 0.12), M.frame), disc = [1, -1].map(function () { return mesh(g, gCyl(0.15, 0.15, 0.04, 28), M.plate, null, null, [0, 0, Math.PI / 2]); });
        plate.quaternion.set(q[0], q[1], q[2], q[3]); slab.quaternion.set(q[0], q[1], q[2], q[3]);
        return function (K) {
          var p = add(mid(K.J.footL, K.J.footR), mul(d, 0.04)), b = add(p, mul(d, 0.18));
          plate.position.set(p[0], p[1], p[2]); slab.position.set(b[0], b[1], b[2]); disc.forEach(function (o, i) { o.position.set(i ? -0.42 : 0.42, b[1], b[2]); });
        };
      };
      return m;
    };
    /* lying leg curl: the knees stay on the pivot at the end of the bench and only the shins swing. The weight stack stands beside the bench */
    MOVES.lying_leg_curl = function () {
      var m = MOVES.leg_curl(), H = solve(m.k0).J.hipL, sl = 5 * DEG, t = [0, -Math.sin(sl), -Math.cos(sl)], b = [0, -t[2], t[1]], kn = add(H, mul(t, B.th));          // t: along the thigh, b: toward its back (up)
      var hold = straightWrists(extend(m.k0, { arms: { g: [0.25, 0.20, 0.76], fwd: [0, 0, 1], pn: [-1, 0, 0], pole: [0.5, -1, -0.4], grip: GRIP } }), "arms").arms;
      function shin(a) { return { d: add(mul(t, Math.cos(a)), mul(b, Math.sin(a))), b: add(mul(b, Math.cos(a)), mul(t, -Math.sin(a))) }; }                                          // d: down the shin, b: toward the calf
      function pose(u) {
        var s = shin(mixn(12, 106, u) * DEG), e = 12 * DEG;
        return extend(m.k0, { arms: hold, legs: { a: add(kn, mul(s.d, B.sh)), fdir: add(mul(s.b, -Math.cos(e)), mul(s.d, Math.sin(e))), up: add(mul(s.d, -Math.cos(e)), mul(s.b, -Math.sin(e))), pole: mul(b, -1) } });
      }
      m.at = pose; m.k0 = pose(0); m.k1 = pose(1); m.views.grip = [60, 20, 0.4, "gripL"]; m.views.elbow = [150, 48, 0.55, "kneeL"];
      m.heat = { p: ["hams"], s: ["calves", "glutes"], h: ["abs", "lowback"] };
      m.build = function (scene, M) {
        var g = new T.Group(), H0 = solve(m.k0), X = -0.26; scene.add(g);
        mesh(g, gPad(0.34, 0.08, 0.855, 0.025), M.pad, [0, 0.26, 0.0275]); mesh(g, gPad(0.34, 0.08, 0.3, 0.025), M.pad, [0, 0.18, 0.5], null, [0.4, 0, 0]);
        mesh(g, gBox(0.07, 0.04, 1.4), M.frame, [0, 0.02, 0.13]); mesh(g, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, 0.80]); mesh(g, gBox(1.05, 0.04, 0.07), M.frame, [-0.22, 0.02, kn[2]]);
        [0.3, -0.3].forEach(function (z) { mesh(g, gBox(0.07, 0.2, 0.07), M.frame, [0, 0.12, z]); });
        mesh(g, gBox(0.06, kn[1], 0.06), M.frame, [X, kn[1] / 2, kn[2]]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [-0.6, 0.5, kn[2]]); mesh(g, gCyl(0.02, 0.02, 0.24, 14), M.steel, [-0.36, kn[1], kn[2]], null, [0, 0, Math.PI / 2]);
        [H0.gripL, H0.gripR].forEach(function (G) { var x = mul(norm(G.x), G.x[1] > 0 ? 1 : -1); aim(stick(g, 0.0165, M.rubber, 16), sub(G.p, mul(x, 0.065)), add(G.p, mul(x, 0.075))); aim(stick(g, 0.014, M.steel), [G.p[0], 0.03, 0.80], sub(G.p, mul(x, 0.06))); });
        mesh(g, gCyl(0.045, 0.045, 0.08, 18), M.steel, [X, kn[1], kn[2]], null, [0, 0, Math.PI / 2]);
        var roll = mesh(g, gCyl(0.045, 0.045, 0.36, 20), M.pad, null, null, [0, 0, Math.PI / 2]), axle = stick(g, 0.014, M.steel), arm = stick(g, 0.022, M.frame);
        return function (K) {
          var a = mid(K.J.ankleL, K.J.ankleR), k = mid(K.J.kneeL, K.J.kneeR), sd = norm(sub(a, k)), p = add(add(a, mul(sd, -0.07)), mul([0, -sd[2], sd[1]], 0.08));
          roll.position.set(p[0], p[1], p[2]); aim(axle, [X, p[1], p[2]], [0.2, p[1], p[2]]); aim(arm, [X, kn[1], kn[2]], [X, p[1], p[2]]);
        };
      };
      return m;
    };
    /* crunch machine: the pad lies on the chest, the hands hold the bar on both sides of it. Its lever turns round the waist */
    MOVES.machine_crunch = function () {
      var m = MOVES["cable_crunch~0"](), c = [-0.42, 0.75, -0.04];
      function bar(K) { return add(K.J.chest, qrot(K.thorax.q, [0, 0.02, 0.125])); }
      function pose(u) {
        var p = extend(m.k0, { lumbar: [20 * u, 0, 0], thorax: [26 * u, 0, 0], neck: [6 * u, 0, 0] }), K = solve(p), q = K.thorax.q;
        p.arms = { g: add(bar(K), [0.235, 0, 0]), fwd: qrot(q, [0, 1, 0.75]), pn: qrot(q, [0, -0.75, 1]), pole: qrot(q, [0.35, -1, 0]), grip: GRIP };
        return p;
      }
      m.at = pose; m.k0 = pose(0); m.k1 = pose(1); c = evenHub(c, bar(solve(m.k0)), bar(solve(m.k1)));
      m.heat = { p: ["abs"], s: [], h: ["glutes", "quads", "forearms"] };
      m.build = function (scene, M) {
        var g = new T.Group(), y = 0.47; scene.add(g);
        mesh(g, gPad(0.38, 0.07, 0.42, 0.022), M.pad, [0, y - 0.035, 0.06]); mesh(g, gBox(0.07, y - 0.09, 0.07), M.frame, [0, (y - 0.09) / 2 + 0.02, 0.06]);
        mesh(g, gBox(0.7, 0.045, 0.07), M.frame, [0, 0.022, 0.27]); mesh(g, gBox(0.07, 0.045, 1.25), M.frame, [0, 0.022, -0.33]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.9]);
        mesh(g, gBox(0.09, 1.5, 0.09), M.frame, [0, 0.75, -0.5]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.72]);
        mesh(g, gBox(0.42, 0.045, 0.07), M.frame, [-0.2, 0.022, c[2]]); mesh(g, gBox(0.06, c[1], 0.06), M.frame, [c[0], c[1] / 2, c[2]]); mesh(g, gCyl(0.05, 0.05, 0.09, 20), M.steel, c, null, [0, 0, Math.PI / 2]);
        var pad = mesh(g, gPad(0.20, 0.07, 0.15, 0.022), M.pad), axle = stick(g, 0.014, M.steel), arm = stick(g, 0.024, M.frame, 14), hs = [1, -1].map(function () { return stick(g, 0.0165, M.rubber, 16); });
        return function (K) {
          var p = bar(K), n = qrot(K.thorax.q, [0, 0, 1]), q = qbasis([1, 0, 0], n, cross([1, 0, 0], n));
          pad.position.set(p[0] - n[0] * 0.083, p[1] - n[1] * 0.083, p[2] - n[2] * 0.083); pad.quaternion.set(q[0], q[1], q[2], q[3]);
          aim(axle, [c[0], p[1], p[2]], [0.32, p[1], p[2]]); aim(arm, c, [c[0], p[1], p[2]]); hs.forEach(function (h, i) { var s = i ? -1 : 1; aim(h, [s * 0.16, p[1], p[2]], [s * 0.315, p[1], p[2]]); });
        };
      };
      return m;
    };
    /* seated calf raise: the pads lie on the lower thighs, the lever runs beside the body, the heels hang free behind the step */
    MOVES.seated_calf_raise = function () {
      var m = MOVES["calf_raise~2"](), sy = 0.54, top = 0.09, tz = 0.52, c = [-0.42, 0.77, -0.50];      // top: height of the step, tz: where the toes begin
      function pads(J) { var f = norm(sub(J.kneeL, J.hipL)); return add(add(mid(J.kneeL, J.kneeR), mul([0, f[1], f[2]], -0.075)), mul(norm([0, f[2], -f[1]]), 0.12)); }
      function pose(u) {
        var a = mixn(-15, 50, u), t = a * DEG, sn = Math.sin(t), cs = Math.cos(t);
        var p = extend(m.k0, { root: { p: [0, sy + 0.098, -0.05], r: [0, 0, 0] }, legs: { a: [0.15, top + 0.029 + 0.052 * cs + 0.118 * sn, tz + 0.052 * sn - 0.118 * cs], fdir: [0, -sn, cs], up: [0, cs, sn], pole: [0.05, 1, 0.2], toe: a } });
        p.arms = { g: add(pads(solve(p).J), [0.16, 0.09, -0.005]), fwd: [-0.32, -0.12, 1], pn: [0, -1, 0], flat: true, curl: 0.35, spread: 0.25, pole: [0.5, -1, -0.3] };
        return p;
      }
      m.at = pose; m.k0 = pose(0); m.k1 = pose(1); c = evenHub(c, pads(solve(m.k0).J), pads(solve(m.k1).J));
      m.frame = { c: [0, 0.64, 0.15], r: 1.3 };
      cue(m, "elbow", "Knees stay bent at about 90° under the pads, only the ankles do the work", ["kneeL", "kneeR"]);
      m.heat = { p: ["calves"], s: [], h: ["quads", "glutes", "abs"] };
      m.build = function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.07, 0.04, 1.45), M.frame, [0, 0.02, 0.0]); mesh(g, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, 0.68]); mesh(g, gBox(0.9, 0.04, 0.07), M.frame, [0, 0.02, -0.55]);
        mesh(g, gBox(0.56, 0.05, 0.22), M.mat, [0, top - 0.025, tz + 0.09]);
        mesh(g, gPad(0.40, 0.07, 0.42, 0.022), M.pad, [0, sy - 0.035, -0.07]); mesh(g, gBox(0.07, sy - 0.09, 0.07), M.frame, [0, (sy - 0.09) / 2 + 0.02, -0.07]);
        mesh(g, gBox(0.09, 1.3, 0.09), M.frame, [0, 0.65, -0.55]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.75]);
        mesh(g, gBox(0.42, 0.06, 0.06), M.frame, [-0.21, c[1], c[2]]); mesh(g, gCyl(0.05, 0.05, 0.09, 20), M.steel, c, null, [0, 0, Math.PI / 2]);
        var kp = [1, -1].map(function () { return mesh(g, gCyl(0.055, 0.055, 0.18, 20), M.pad, null, null, [0, 0, Math.PI / 2]); }), axle = stick(g, 0.016, M.steel), arm = stick(g, 0.024, M.frame, 14);
        return function (K) {
          var p = pads(K.J);
          kp.forEach(function (o, i) { o.position.set(i ? -0.15 : 0.15, p[1], p[2]); }); aim(axle, [c[0], p[1], p[2]], [0.25, p[1], p[2]]); aim(arm, c, [c[0], p[1], p[2]]);
        };
      };
      return m;
    };
    /* turns a flat part so that its thickness points along n */
    function facing(o, n) { var q = qbasis([1, 0, 0], n, cross([1, 0, 0], n)); o.quaternion.set(q[0], q[1], q[2], q[3]); return o; }
    /* a flat bench that runs front to back. top: the height of its surface (a pad comes out 1.8 r thicker than its nominal size) */
    function flatBench(scene, M, x, z, top) {
      mesh(scene, gPad(0.28, 0.07, 1.0, 0.025), M.pad, [x, top - 0.0575, z]); mesh(scene, gBox(0.07, 0.04, 0.8), M.frame, [x, top - 0.13, z]);
      [z + 0.36, z - 0.36].forEach(function (k) { mesh(scene, gBox(0.44, 0.04, 0.07), M.frame, [x, 0.02, k]); mesh(scene, gBox(0.07, top - 0.13, 0.07), M.frame, [x, (top - 0.13) / 2, k]); });
    }
    /* dumbbell row with one hand and one knee on a flat bench: the shin lies along the pad, the dumbbell passes outside the standing leg */
    MOVES.bench_db_row = function () {
      var m = MOVES.db_row(), top = 0.42, P = extend(m.k0, { root: { p: [0.02, 0.895, -0.20], r: [79, 0, 0] }, neck: [-24, 0, 0], head: [-12, 0, 0],
        legL: { a: [0.19, top + 0.040, -0.585], fdir: [0, -0.8, -1], up: [0, -1, 0.8], pole: [0, -1, 0.5] },
        legR: { a: [-0.21, 0.08, -0.25], fdir: [-0.15, 0, 1], up: [0, 1, 0], pole: [-0.1, 0.1, 1] } }), S = solve(P).J.shoulderL;
      P.armL = { g: [S[0] + 0.01, top + 0.008, S[2] + 0.12], fwd: [0, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.05, spread: 0.5, pole: [0.6, -0.1, -1] };
      m.k0 = extend(P, { armR: fkArm(P, [0.03, -1, 0.05], 4, 90) }); m.k1 = extend(P, { armR: fkArm(P, [0.26, 0.30, -1], 92, 90, [0, -1, 0]) });
      m.views = extend(m.views, { side: [-90, 4, 1], feet: [-50, 14, 0.8, "feet"] });
      m.heat = { p: ["lats"], s: ["back", "biceps", "traps"], h: ["lowback", "abs", "glutes", "forearms"] };
      m.build = function (scene, M) { var d = dumbbell(M); scene.add(d); flatBench(scene, M, 0.21, 0, top); return function (K) { putOn(d, K.gripR); }; };
      return m;
    };
    /* 45° back extension: the hips turn over the top edge of the pad and the spine stays straight. Arms crossed on the chest */
    MOVES.hinge_back_extension = function () {
      var m = MOVES["db_rdl~1"](), s = Math.SQRT1_2, H = [0, 0.95, 0], d = [0, -s, -s], f = [0, -s, s], A = add(H, mul(d, 0.864));          // d: down the legs, f: to the front of the body
      function pose(u) {
        var p = extend(m.k1, { root: { p: H, r: [mixn(113, 45, u), 0, 0] }, neck: [mixn(-10, 0, u), 0, 0], head: [mixn(-6, 0, u), 0, 0], sh: [0.03, 0], legs: { a: add(A, [0.10, 0, 0]), fdir: f, up: mul(d, -1), pole: f } });
        var T0 = solve(p).thorax;
        function arm(g, fwd, pn, pole) { return { g: add(T0.p, qrot(T0.q, g)), fwd: qrot(T0.q, fwd), pn: qrot(T0.q, pn), flat: true, curl: 0.24, spread: 0, pole: qrot(T0.q, pole) }; }
        p.armL = arm([-0.114, 0.133, 0.103], [-1.14, 0.29, 0.05], [0.08, 0.27, -0.86], [0.65, -0.78, 0.32]);            // the left forearm lies on the chest, the right one crosses above it
        p.armR = arm([0.100, 0.153, 0.144], [1.2, 0.59, -0.1], [-0.58, -0.28, -0.95], [-0.46, -0.98, 1.15]);
        return p;
      }
      m.at = pose; m.k0 = pose(0); m.k1 = pose(1);
      m.views = extend(m.views, { feet: [50, 16, 0.5, "feet"] });
      m.heat = { p: ["glutes", "hams"], s: [], h: ["lowback", "abs", "back"] };
      m.build = function (scene, M) {
        var g = new T.Group(), c = add(add(H, mul(d, 0.22)), mul(f, 0.171)), sole = add(A, mul(d, 0.081)), r = add(add(A, mul(d, -0.06)), mul(f, -0.085)); scene.add(g);
        slabAt(g, M.pad, 0.38, 0.08, 0.28, c, f); facing(mesh(g, gBox(0.44, 0.03, 0.30), M.steel, add(add(sole, mul(d, 0.015)), mul(f, 0.06))), mul(d, -1));
        mesh(g, gCyl(0.045, 0.045, 0.40, 20), M.pad, r, null, [0, 0, Math.PI / 2]); aim(stick(g, 0.014, M.steel), add(r, [0.24, 0, 0]), add(r, [-0.24, 0, 0]));
        [0.24, -0.24].forEach(function (x) { aim(stick(g, 0.018, M.frame, 10), add(r, [x, 0, 0]), add(add(sole, mul(d, 0.02)), add([x, 0, 0], mul(f, -0.06)))); aim(stick(g, 0.018, M.frame, 10), add(add(sole, mul(d, 0.02)), add([x, 0, 0], mul(f, -0.075))), add(add(sole, mul(d, 0.02)), add([x, 0, 0], mul(f, 0.10)))); });
        var a = add(c, mul(f, 0.075)); aim(stick(g, 0.032, M.frame, 14), a, add(add(sole, mul(d, 0.05)), mul(f, 0.13))); aim(stick(g, 0.032, M.frame, 14), a, [0, 0.04, 0.36]); aim(stick(g, 0.032, M.frame, 14), add(sole, mul(d, 0.05)), [0, 0.04, -0.86]);
        mesh(g, gBox(0.07, 0.04, 1.25), M.frame, [0, 0.02, -0.25]); mesh(g, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, 0.36]); mesh(g, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, -0.86]);
        return function () {};
      };
      return m;
    };
    /* Nordic curl: the knees are the pivot and stay on the mat, knees, hips and head stay in one line, the hands catch the floor beside the chest */
    MOVES.nordic_curl = function () {
      var m = MOVES["leg_curl~2"](), kn = [0, 0.074, 0], legs = { a: [0.10, 0.176, -0.418], fdir: [0, -0.95, -0.25], up: [0, -0.25, 0.95], toe: 68, pole: [0, -1, 0.6] };
      function pose(u) { var g = mixn(4, 73, u), t = g * DEG; return extend(m.k0, { root: { p: add(kn, [0, B.th * Math.cos(t), B.th * Math.sin(t)]), r: [g, 0, 0] }, neck: [-g * 0.2, 0, 0], head: [-g * 0.1, 0, 0], legs: legs }); }
      var a = pose(0), b = pose(1), S0 = solve(a).J.shoulderL, S1 = solve(b).J.shoulderL;
      a.arms = { g: [S0[0] + 0.02, S0[1] - 0.22, S0[2] + 0.28], fwd: [0, 0.5, 1], pn: [0, -0.7, 1], flat: true, curl: 0.1, spread: 0.3, pole: [0.8, -1, -0.5] };
      b.arms = { g: [S1[0] + 0.07, 0.029, S1[2] + 0.13], fwd: [-0.1, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.1, spread: 0.3, pole: [0.9, 0.5, -0.6] };
      m.k0 = a; m.k1 = b; m.at = function (u) { return extend(pose(u), { arms: mixPose(a.arms, b.arms, u) }); };
      m.heat = { p: ["hams"], s: ["glutes", "calves"], h: ["abs", "lowback"] };
      m.build = function (scene, M) {
        var g = new T.Group(), y = 0.275, z = -0.372; scene.add(g); g.add(floorMat(M, 0.9, 2.1, 0.33));
        mesh(g, gCyl(0.05, 0.05, 0.44, 20), M.pad, [0, y, z], null, [0, 0, Math.PI / 2]); aim(stick(g, 0.016, M.steel), [0.34, y, z], [-0.34, y, z]);
        [0.34, -0.34].forEach(function (x) { mesh(g, gBox(0.06, y + 0.04, 0.06), M.frame, [x, (y + 0.04) / 2, z]); mesh(g, gBox(0.07, 0.04, 0.5), M.frame, [x, 0.03, z]); });
        return function () {};
      };
      return m;
    };
    /* hack squat: back and hips lie on the sled's pad, the shoulders push against its two pads, and the sled runs along the rails */
    MOVES.sled_hack_squat = function () {
      var m = MOVES["leg_press~0"](), la = 20 * DEG, t = [0, Math.cos(la), -Math.sin(la)], n = [0, -t[2], t[1]], H = [0, 0.531, -0.116], e = 13 * DEG, f = [0, Math.sin(e), Math.cos(e)], A = [0.16, 0.20, 0.30];          // t: up the rails, n: to the front; H: the hips at the bottom; f: along the platform, which slopes by e
      var P = extend(m.k0, { armL: null, armR: null, root: { p: H, r: [-20, 0, 0] }, neck: [7, 0, 0], head: [4, 0, 0], legs: { a: A, fdir: add(f, [0.18, 0, 0]), up: [0, f[2], -f[1]], pole: [0.2, 0.35, 1] } });
      P.arms = fkArm(P, add(mul(t, -1), add(mul(n, -0.16), [0.16, 0, 0])), 26, 90, n);
      m.k1 = P; m.k0 = extend(P, { root: extend(P.root, { p: add(H, mul(t, 0.35)) }) });
      cue(m, "elbow", "Knees track over your toes, pointing the same way as your feet, never caving in", ["kneeL", "kneeR"]);
      m.heat = { p: ["quads", "glutes"], s: ["hams", "calves"], h: ["abs", "lowback"] };
      m.build = function (scene, M) {
        var g = new T.Group(), sled = new T.Group(), K0 = solve(P), G = K0.gripL, X = 0.37, b = -0.255; scene.add(g); scene.add(sled);
        function at(x, a, c) { return add(add(H, [x, 0, 0]), add(mul(t, a), mul(n, c))); }                                       // a point of the sled: x to the side, a up the rails, c to the front, seen from the hips
        slabAt(sled, M.pad, 0.38, 0.08, 0.84, at(0, 0.29, -0.193), n);
        [0.05, 0.55].forEach(function (a) { aim(stick(sled, 0.022, M.frame), at(X, a, b), at(-X, a, b)); });
        [1, -1].forEach(function (s) {
          var o = facing(mesh(sled, gPad(0.11, 0.06, 0.20, 0.02), M.pad, at(s * 0.145, 0.605, -0.03)), t), x = mul(G.x, dot(G.x, n) > 0 ? 1 : -1), p = [s * G.p[0], G.p[1], G.p[2]]; o.rotateZ(-s * 0.2);
          [0.05, 0.55].forEach(function (a) { aim(stick(sled, 0.045, M.frame, 16), at(s * X, a - 0.05, b), at(s * X, a + 0.05, b)); });
          [[0.64, -0.05], [0.76, -0.14], [0.76, b], [0.55, b]].forEach(function (q, i, l) { if (i) aim(stick(sled, 0.018, M.frame), at(s * 0.145, l[i - 1][0], l[i - 1][1]), at(s * 0.145, q[0], q[1])); });                 // the bracket goes over the top of the back pad
          x = [s * x[0], x[1], x[2]]; aim(stick(sled, 0.0165, M.rubber, 16), sub(p, mul(x, 0.075)), add(p, mul(x, 0.08))); aim(stick(sled, 0.014, M.steel), sub(p, mul(x, 0.27)), sub(p, mul(x, 0.06)));
          aim(stick(sled, 0.02, M.steel), at(s * X, 0.30, b), at(s * (X + 0.15), 0.30, b)); aim(stick(sled, 0.17, M.plate, 28), at(s * (X + 0.07), 0.30, b), at(s * (X + 0.11), 0.30, b)); aim(stick(sled, 0.022, M.frame), at(s * X, 0.05, b), at(s * X, 0.55, b));
          var lo = at(s * X, (0.03 - H[1] - b * n[1]) / t[1], b), hi = at(s * X, 1.12, b); aim(stick(g, 0.03, M.steel, 14), lo, hi); aim(stick(g, 0.03, M.frame, 12), hi, [s * X, 0.03, hi[2] - 0.12]); mesh(g, gBox(0.07, 0.04, 1.42), M.frame, [s * X, 0.02, -0.235]);
        });
        aim(stick(g, 0.03, M.frame, 12), at(X, 1.12, b), at(-X, 1.12, b)); mesh(g, gBox(0.81, 0.04, 0.07), M.frame, [0, 0.02, -0.93]); mesh(g, gBox(0.81, 0.04, 0.07), M.frame, [0, 0.02, 0.45]);
        facing(mesh(g, gBox(0.66, 0.04, 0.46), M.steel, add([0, A[1], A[2]], add(mul(f, 0.05), mul([0, f[2], -f[1]], -0.101)))), [0, f[2], -f[1]]); mesh(g, gBox(0.5, 0.11, 0.06), M.frame, [0, 0.08, 0.45]); mesh(g, gBox(0.5, 0.04, 0.06), M.frame, [0, 0.04, 0.20]);
        return function (K) { sled.position.set(0, K.J.hips[1] - H[1], K.J.hips[2] - H[2]); };
      };
      return m;
    };
    /* hip thrust machine: the roller rests in the crease of the hips, its levers turn at the front and pass outside the knees */
    MOVES.machine_hip_thrust = function () {
      var m = MOVES["hip_thrust~0"](), k = extend(m.k0, { legs: extend(m.k0.legs, { a: [0.17, 0.092, 0.480] }) }), bench = thrustVar({ nobar: true }).build;
      var c = [0, 0.521, 0.95], R = 0.9275;                          // c: the pivot, R: the length of the levers
      m.at = function (u) {
        var p = benchThrust(k, u), P = solve(p).pelvis, d = qrot(P.q, [0, 1, 0]), a = add(P.p, qrot(P.q, [0, 0, 0.1455]));
        var e = sub(a, c), h = dot(e, d), w = add(a, mul(d, Math.sqrt(h * h - dot(e, e) + R * R) - h));      // where the circle of the levers meets the front of the hips
        p.arms = { g: [0.29, w[1], w[2]], fwd: [0, 0, 1], pn: [0, -1, 0], pole: [1, 0.1, 0.1], grip: GRIP };
        return straightWrists(p, "arms");
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.views = extend(m.views, { elbow: [65, 14, 0.75, "kneeL"], feet: [110, 16, 0.6, "feet"] });
      m.heat = { p: ["glutes"], s: ["hams", "quads"], h: ["abs", "back"] };
      m.build = function (scene, M) {
        var g = new T.Group(), X = 0.38; scene.add(g); bench(scene, M);
        mesh(g, gBox(0.3, 0.96, 0.16), M.stack, [-0.61, 0.48, c[2]]); mesh(g, gBox(2 * X + 0.07, 0.04, 0.07), M.frame, [0, 0.03, c[2]]); aim(stick(g, 0.02, M.steel), [X, c[1], c[2]], [-0.5, c[1], c[2]]);
        var pad = mesh(g, gCyl(0.05, 0.05, 0.40, 20), M.pad, null, null, [0, 0, Math.PI / 2]), axle = stick(g, 0.013, M.steel), side = [1, -1].map(function (s) {
          mesh(g, gBox(0.07, c[1], 0.07), M.frame, [s * X, c[1] / 2, c[2]]); mesh(g, gCyl(0.05, 0.05, 0.09, 20), M.steel, [s * X, c[1], c[2]], null, [0, 0, Math.PI / 2]);
          return { s: s, hold: stick(g, 0.0165, M.rubber, 16), arm: stick(g, 0.024, M.frame, 14) };
        });
        return function (K) {
          var o = [0, K.gripL.p[1], K.gripL.p[2]]; pad.position.set(o[0], o[1], o[2]); aim(axle, add(o, [X, 0, 0]), add(o, [-X, 0, 0]));
          side.forEach(function (a) { aim(a.hold, add(o, [a.s * 0.225, 0, 0]), add(o, [a.s * 0.345, 0, 0])); aim(a.arm, [a.s * X, c[1], c[2]], add(o, [a.s * X, 0, 0])); });
        };
      };
      return m;
    };
    /* Bulgarian split squat: laces of the back foot on the bench, the back knee sinks toward the floor */
    MOVES.bulgarian_split_squat = function () {
      var m = MOVES["leg_extension~1"](), top = 0.43, ra = [-0.10, top + 0.036, -0.50];                              // ra: the back ankle, just in front of the bench
      function key(y, z, lean) {
        return sideHang(extend(m.k0, { root: { p: [0, y, z], r: [lean, 0, 0] }, neck: [-lean * 0.4, 0, 0], head: [-lean * 0.2, 0, 0],
          legL: { a: [0.10, 0.08, 0.34], fdir: [0.08, 0, 1], up: [0, 1, 0], pole: [0.08, 0.2, 1] }, legR: { a: ra, fdir: [0, -0.28, -1], up: [0, -1, 0.28], pole: [-0.05, -1, 0.6] } }), 0.14);
      }
      m.k0 = key(0.875, 0.04, 5); m.k1 = key(0.52, -0.02, 14);
      cue(m, "feet", "Front foot flat, a long step in front of the bench, back foot laces down on the pad", ["footL", "footR"]);
      cue(m, "side", "Drop straight down until the front thigh is about parallel, back knee nearly touches the floor", ["kneeL", "kneeR"]);
      m.views = extend(m.views, { feet: [70, 12, 0.8, "feet"] });
      m.heat = { p: ["quads", "glutes"], s: ["hams", "calves"], h: ["abs", "forearms"] };
      m.build = function (scene, M) { flatBench(scene, M, ra[0], ra[2] - 0.50, top); return twoDB(M, scene); };
      return m;
    };
    /* one-arm cable raise: the pulley stands a little in front of the body, so the cable runs clear of the legs. The free arm hangs beside the body */
    MOVES.cable_lateral_raise = function () {
      var m = MOVES.cable_side_raise(), z = 0.13;
      m.k0 = extend(m.k0, { armL: extend(m.k0.armL, { dir: [-0.11, -0.95, 0.39] }), armR: extend(m.k0.armR, { dir: [0.16, -1, 0.02], el: 8 }) });
      m.k1 = extend(m.k1, { armR: m.k0.armR });
      m.heat = { p: ["delts"], s: ["traps"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) { var g = new T.Group(), run = cableColumn(g, M, -0.705, 0.14); g.position.z = z; scene.add(g); return function (K) { run({ p: sub(K.gripL.p, [0, 0, z]), x: K.gripL.x }); }; };
      return m;
    };
    /* cross-body hammer curl: the resting arm hangs beside the thigh, the working hand finishes in front of the breastbone */
    MOVES.cross_body_curl = function () {
      var m = MOVES["hammer_curl~1"](), P = m.k0, hang = fkArm(P, [0.13, -1, 0.02], 6, 90);
      m.k0 = extend(P, { armL: hang, armR: hang }); m.k1 = extend(P, { armL: fkArm(P, [0.07, -1, 0.225], 118, 90, [-0.73, 0, 0.68]), armR: hang });
      m.heat = { p: ["biceps", "forearms"], s: [], h: ["delts", "abs", "glutes"] };
      return m;
    };
    /* single leg hip thrust: the free leg is long, stays level with the working thigh and rises with the hips. The hands rest on the front of the hips */
    MOVES.single_leg_hip_thrust = function () {
      var m = MOVES["hip_thrust~2"](), k = extend(m.k0, { legL: { a: [0.12, 0.092, 0.494], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.2, 1, 0.3] } });
      m.at = function (u) {
        var p = benchThrust(k, u), K = solve(p), t = norm([0, K.J.kneeL[1] - K.J.hipL[1], K.J.kneeL[2] - K.J.hipL[2]]), f = [0, t[2], -t[1]], A = K.abdomen;
        p.legR = { a: add(K.J.hipR, add(mul(t, 0.869), [-0.01, 0, 0])), fdir: f, up: mul(t, -1), pole: f };
        p.arms = { g: add(A.p, qrot(A.q, [0.103, 0.022 + 0.055 * (1 - u) * (1 - u), 0.138])), fwd: qrot(A.q, [-0.75, -0.37, 0.03]), pn: qrot(A.q, [0.04, -0.06, -1]), flat: true, curl: 0.14, spread: 0.2, pole: [1, 0, 0] };
        return p;
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["glutes"], s: ["hams", "quads"], h: ["abs", "back"] };
      return m;
    };
    /* glute bridge: head and shoulder blades stay on the mat, the hips rise until shoulders, hips and knees form one line. Each hand holds one end of the dumbbell */
    MOVES.floor_glute_bridge = function () {
      var m = MOVES["hip_thrust~1"](), k = extend(m.k0, { legs: extend(m.k0.legs, { a: [0.17, 0.092, 0.366] }) }), bench = thrustVar({ floor: true, nobar: true }).build;
      function bell(P, u) { return { p: add(P.p, qrot(P.q, [0, 0.075, mixn(0.129, 0.138, u)])), q: qmul(P.q, qeuler(30 * DEG, 0, 0)) }; }      // the flat side of the heads lies on the hips
      m.at = function (u) {
        var g = mixn(5, 24.84, u), n = g - 7.4, p = extend(k, { root: { p: [0, 0, 0], r: [-(90 + g), 0, 0] }, neck: [n, 0, 0], head: [n * 0.4, 0, 0] });
        atShoulder(p, [0, 0.132, -0.46]);
        var P = solve(p).pelvis, d = bell(P, u).p;
        p.arms = { g: add(d, qrot(P.q, [0.134, 0, 0.047])), fwd: qrot(P.q, [-0.79, -0.61, 0.03]), pn: qrot(P.q, [0.57, 0.20, -0.80]), flat: true, curl: 0.29, spread: 0.1, pole: [1, -0.45, 0] };
        return p;
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.views = extend(m.views, { tq: [60, 20, 1], grip: [50, 42, 0.38, "gripL"] });      // from here the dumbbell and the straight line are both in sight
      m.heat = { p: ["glutes"], s: ["hams", "quads"], h: ["abs", "back"] };
      m.build = function (scene, M) {
        bench(scene, M); var d = dumbbell(M); scene.add(d);
        return function (K, u) { var b = bell(K.pelvis, u); d.position.set(b.p[0], b.p[1], b.p[2]); d.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); };
      };
      return m;
    };
    /* a rope on a cable: each fist holds one end below its knob, the two strands meet at a ring `l` away from the hands.
       o.side: 1 = the strand always leaves the fist on the thumb side, -1 = on the little-finger side; o.long: strands of this length, so the ring moves when the hands spread */
    function ropeEnds(scene, M, l, o) {
      o = o || {};
      function ball(r, mat) { return mesh(scene, gSphere(), mat, null, [r, r, r]); }
      var ring = ball(0.016, M.steel), cable = stick(scene, 0.0035, M.plate, 8), ends = [0, 1].map(function () { return { fist: stick(scene, GRIP.r, M.rubber, 14), strand: stick(scene, 0.0125, M.rubber, 14), knob: ball(0.022, M.rubber), bend: ball(0.0145, M.rubber) }; });
      return function (K, pul) {
        var c = mid(K.gripL.p, K.gripR.p), to = norm(sub(pul, c)), t = l, r;
        function out(G, i) { return mul(G.x, o.side ? (i ? o.side : -o.side) : dot(G.x, sub(pul, G.p)) > 0 ? 1 : -1); }
        if (o.long) { r = sub(add(K.gripL.p, mul(out(K.gripL, 0), 0.055)), c); t = dot(r, to); t += Math.sqrt(Math.max(0.0004, o.long * o.long - dot(r, r) + t * t)); }
        r = add(c, mul(to, t));
        [K.gripL, K.gripR].forEach(function (G, i) {
          var x = out(G, i), a = sub(G.p, mul(x, 0.062)), b = add(G.p, mul(x, 0.055)), e = ends[i];
          aim(e.fist, a, b); aim(e.strand, b, r); e.knob.position.set(a[0], a[1], a[2]); e.bend.position.set(b[0], b[1], b[2]);
        });
        aim(cable, r, pul); ring.position.set(r[0], r[1], r[2]);
      };
    }
    /* cable pull-through: a wide stance, the rope runs between the legs and the straight arms follow it back between the thighs */
    MOVES.cable_pull_through = function () {
      var m = MOVES["db_rdl~2"](), legs = { a: [0.252, 0.08, 0], fdir: [0.42, 0, 1], up: [0, 1, 0], pole: [0.83, 0.3, 1] };
      m.at = function (u) {
        var p = extend(hinge([0, mixn(0.918, 0.84, u), mixn(-0.01, -0.28, u)], mixn(2.5, 60, u)), { sh: [0.035, 0], legs: legs }), S = solve(p).J.shoulderL, a = mixn(16.8, -28.4, u) * DEG, x = (0.046 + GRIP.z - S[0]) / 0.641, h = Math.sqrt(1 - x * x), d = [x, -h * Math.cos(a), h * Math.sin(a)];
        p.arms = { g: reachTo(S, d, LOCK, d, [-1, 0, 0]), fwd: d, pn: [-1, 0, 0], pole: [mixn(1.8, -0.7, u), 0, -1], grip: GRIP };
        return p;
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["glutes", "hams"], s: [], h: ["lowback", "forearms", "abs", "lats"] };
      m.build = function (scene, M) { var tw = tower(scene, M, 0, -0.95, 0, 0.18), rope = ropeEnds(scene, M, 0.30, { long: 0.264 }); return function (K) { rope(K, tw.pul); }; };
      return m;
    };
    /* ball leg curl: head and shoulder blades stay on the mat, the ball rolls under the heels without slipping, and the hips rise as the knees bend */
    MOVES.ball_leg_curl = function () {
      var m = MOVES["leg_curl~1"](), R = 0.30, top = 0.0165, z0 = 0.851, S = [0, 0.13, -0.33], arms = extend(m.k0.arms, { g: [0.305, 0.030, 0.27] });
      function roll(u) { return -0.12 * u; }                                                       // how far the ball has rolled; the heels move with its upper side, about twice as far
      m.at = function (u) {
        var g = mixn(23, 38, u), n = 13 + 0.84 * (g - 20), x = roll(u), al = 8 * DEG + x / R, d = 0.3545 + 0.0275 * Math.pow(1 - u, 8) + 0.0265 * u * u;          // g: slope of the trunk, d: ankles to the middle of the ball. The calves lie on it first, then the heels take over
        var p = extend(m.k0, { root: { p: [0, 0, 0], r: [-(90 + g), 0, 0] }, neck: [n, 0, 0], head: [n * 0.6, 0, 0], arms: arms, legs: { a: [0.09, top + R + d * Math.cos(al), z0 + x + d * Math.sin(al)], fdir: [0, 1, 0.3], up: [0, 0.3, -1], pole: [0, 1, -0.3] } });
        atShoulder(p, S); var J = solve(p).J, s = norm([0, J.ankleL[1] - J.kneeL[1], J.ankleL[2] - J.kneeL[2]]), t = [0, s[2], -s[1]], c = Math.cos(8 * DEG), e = Math.sin(8 * DEG);              // s: down the shin, t: across it, where the toes point
        p.legs = extend(p.legs, { fdir: add(mul(t, c), mul(s, -e)), up: add(mul(s, -c), mul(t, -e)) });
        return p;
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["hams"], s: ["glutes", "calves"], h: ["abs", "lowback"] };
      m.build = function (scene, M) { scene.add(floorMat(M, 0.9, 2.2, 0.2)); var ball = mesh(scene, gSphere(), M.pad, null, [R, R, R]); return function (K, u) { ball.position.set(0, top + R, z0 + roll(u)); }; };
      return m;
    };

    /* both hands round a fixed bar: they turn with the forearms, so the wrists stay straight. pn: 1 = overhand, -1 = underhand */
    function onBar(p, g, pn, pole) {
      for (var i = 0, f = [0, 1, 0], J; i < 8; i++) {
        p.arms = { g: g, fwd: f, pn: [0, -pn * f[2], pn * f[1]], pole: pole, grip: GRIP };
        J = solve(p).J; f = sub(J.wristL, J.elbowL); f = norm([clamp(f[0], -0.03, 0.03), f[1], f[2]]);
      }
      return p;
    }
    /* pull-ups: from a full hang until the chin is over the bar. The body leans back a little, so the face passes behind the bar and the weight stays
       under the hands. sy: height of the shoulders at the start and the end, sz: how deep they are at the start, half way and at the end */
    function chinOver(m, o) {
      var bar = [o.gx, 2.2, 0.02];
      m.at = function (u) {
        var p = { root: { p: [0, 0, 0], r: [-mixn(4, o.lean, Math.sin(u * Math.PI / 2)), 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [mixn(2, o.neck, u), 0, 0], head: [0, 0, 0], sh: [-0.02 * u, mixn(0.02, -0.02, u)], arms: { w: bar } };
        atShoulder(p, [0, mixn(o.sy[0], o.sy[1], u), o.sz[0] + (o.sz[1] - o.sz[0]) * smooth(2 * u) + (o.sz[2] - o.sz[1]) * smooth(5 * u - 4)]);
        var h = p.root.p;                                            // knees bent, one ankle crossed behind the other
        p.legL = { a: add(h, [-0.035, -0.685, -0.171]), fdir: [-0.15, -1, 0.08], up: [0, 0.08, 1], pole: [0.31, -0.3, 1] };
        p.legR = { a: add(h, [0.036, -0.629, -0.298]), fdir: [0.22, -1, -0.13], up: [0, -0.13, 1], pole: [-0.35, -0.3, 1] };
        return onBar(p, bar, o.pn, lerp(o.p0, o.p1, u));
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.frame = { c: [0, 1.58, 0], r: 1.55 };                          // the head ends above the bar and stays clear of the text box
      m.views = extend(m.views, { side: [110, 4, 1.1], spine: [110, 4, 0.9, "back"], elbow: [o.az, 6, 0.72, "chest"] });
      m.heat = { p: m.heat.p, s: m.heat.s.filter(function (k) { return k !== "forearms"; }), h: ["abs", "forearms"] };
      m.build = function (scene, M) { overBar(scene, M, 2.2, 1.04, 0.02); return function () {}; };
      return m;
    }
    MOVES.wide_pull_up = function () { return chinOver(MOVES["wide_pulldown~0"](), { az: 0, gx: 0.42, pn: 1, lean: 21, neck: 7, sy: [1.601, 2.085], sz: [-0.035, -0.09, -0.085], p0: [0.2, -1, -0.1], p1: [0.3, -1, 0] }); };
    MOVES.close_chin_up = function () { return chinOver(MOVES["close_pulldown~0"](), { az: 32, gx: 0.215, pn: -1, lean: 22, neck: 8, sy: [1.565, 2.08], sz: [-0.035, -0.10, -0.12], p0: [0.1, -1, 0.3], p1: [0.3, -1, 0.1] }); };
    /* inverted row: the body turns round the edge of the heels in one straight line until the bar touches the chest, the shoulder blades move from long to squeezed */
    MOVES.bar_inverted_row = function () {
      var m = MOVES["db_row~2"](), bar = [0.31, 0.95, -0.028];
      m.at = function (u) {
        u = u * (0.4 + 0.6 * u);                                                                                                               // the elbows unlock gently
        var b = mixn(16.15, 37.5, u), t = [0, Math.sin(b * DEG), -Math.cos(b * DEG)], n = [0, -t[2], t[1]], a = add([0, 0, 0.897], add(mul(t, 0.0705), mul(n, 0.0718)));      // t: heels to head, n: out of the chest, a: the ankles
        return onBar({ root: { p: add(a, mul(t, 0.866)), r: [b - 90, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [mixn(0.03, -0.035, u), 0],
          legs: { a: [0.09, a[1], a[2]], fdir: n, up: t, pole: n } }, bar, 1, [mixn(0.3, 0.55, u), -1, 0.2]);
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.frame = { c: [0, 0.6, 0.05], r: 1.5 };
      m.views = extend(m.views, { front: [0, 18, 1], side: [110, 5, 1], spine: [110, 4, 0.95, "hips"], elbow: [12, 46, 0.62, "chest"], feet: [40, 14, 0.5, "feet"] });
      m.heat = { p: ["lats", "back"], s: ["biceps", "traps"], h: ["abs", "lowback", "glutes", "forearms"] };
      m.build = function (scene, M) { overBar(scene, M, bar[1], 1.04, bar[2]); return function () {}; };
      return m;
    };

    /* preacher curl: the pad in front of the chest, under both arms (cable_curl~1 has it beside the body) */
    MOVES.preacher_curl = function () {
      var base = extend(seated(0.47, 15), { sh: [0.03, 0] }), S = solve(base).J.shoulderL, a = 48 * DEG, ud = [0, -Math.sin(a), Math.cos(a)], n = [0, ud[2], -ud[1]], E = add(S, mul(ud, 0.30));
      function key(b) { var f = add(mul(ud, Math.cos(b * DEG)), mul(n, Math.sin(b * DEG))), pn = add(mul(n, Math.cos(b * DEG)), mul(ud, -Math.sin(b * DEG))); return extend(base, { arms: { g: add(E, mul(f, 0.343)), fwd: f, pn: pn, pole: [0.05, -0.6, -0.4], grip: GRIP } }); }
      return def({
        k0: key(12), k1: key(134), at: function (u) { return key(mixn(12, 134, u)); }, tempo: [2, 1, 3],
        frame: { c: [0, 0.86, 0.12], r: 1.18 },
        views: { front: [20, 10, 1.1], grip: [34, 16, 0.32, "gripL"], elbow: [90, 8, 0.6, "elbowL"], spine: [90, 4, 0.8, "back"], feet: [30, 12, 0.5, "feet"] },
        cues: MOVES["cable_curl~1"]().cues, heat: { p: ["biceps"], s: ["forearms"], h: ["delts", "abs", "glutes"] },
        build: function (scene, M) {
          var c = add(add(S, mul(ud, 0.34)), mul(n, -0.096)); c[0] = 0;                 // the pad ends above the thighs
          slabAt(scene, M.pad, 0.62, 0.08, 0.28, c, n); mesh(scene, gBox(0.40, 0.03, 0.20), M.frame, add(c, mul(n, -0.05))).quaternion.copy(scene.children[scene.children.length - 1].quaternion);
          mesh(scene, gPad(0.38, 0.07, 0.36, 0.022), M.pad, [0, 0.435, -0.05]); mesh(scene, gBox(0.07, 0.38, 0.07), M.frame, [0, 0.2, -0.05]);
          mesh(scene, gBox(0.07, c[1] - 0.06, 0.07), M.frame, [0, (c[1] - 0.06) / 2, c[2] - 0.02]);
          mesh(scene, gBox(0.35, 0.04, 0.07), M.frame, [0, 0.02, 0.62]); mesh(scene, gBox(0.07, 0.04, 1.1), M.frame, [0, 0.02, 0.09]); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, -0.45]);
          var b = ezBar(M); scene.add(b); return function (K) { placeBar(b, K); };
        }
      });
    };

    /* the wrist of an arm that points along dir with the elbow bent by el degrees: the arm folds evenly, without a jerk where it was straight */
    function bentTo(S, dir, el) { return add(S, mul(norm(dir), Math.sqrt(B.ua * B.ua + B.fa * B.fa + 2 * B.ua * B.fa * Math.cos(el * DEG)))); }
    /* upper arm along d, forearm along f (world directions) */
    function armAlong(P, d, f, pron) { d = norm(d); f = norm(f); return fkArm(P, d, Math.acos(clamp(dot(d, f), -1, 1)) / DEG, pron, f); }
    function onChest(K, v) { return add(K.thorax.p, qrot(K.thorax.q, v)); }
    var FREE = { dir: [0.17, -1, 0.05], bend: [0, 0, 1], el: 14, pron: 90, curl: 0.35 };      // an arm that just hangs beside the body

    /* ── second audit: corrected takes on the rest of the original demos ── */

    /* standing curls: the upper arm hangs a little in front of the body and stays there. The weight starts in front of the thighs instead of in them, and only the forearm moves.
       a, b: the upper arm at the start and the end (x = outward), to: how far the forearm turns, from 0 = straight down, side: how far it points outward at the start and the end
       (the same number twice keeps both hands in place on a bar), pron: 0 = palms up, 90 = neutral, 180 = palms down */
    function curlFrom(id, o) {
      var m = MOVES[id](), base = m.k0, from = Math.atan2(o.a[2], -o.a[1]) / DEG + 5;
      m.at = function (u) {
        var d = norm(lerp(o.a, o.b, u)), t = mixn(from, o.to || 162, u) * DEG, x = mixn(o.side[0], o.side[1], u), k = Math.sqrt(1 - x * x), f = [x, -k * Math.cos(t), k * Math.sin(t)];
        return extend(base, { arms: { dir: d, bend: f, el: Math.acos(clamp(dot(d, f), -1, 1)) / DEG, pron: o.pron, grip: GRIP } });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = extend(m.heat, { h: ["delts", "abs", "glutes"] });
      if (o.build) m.build = o.build;
      return m;
    }
    /* a straight bar on a low pulley */
    function lowBar(scene, M) { var tw = tower(scene, M, 0, 0.95, Math.PI, 0.16), b = strBar(M, 0.6); scene.add(b); return function (K) { placeBar(b, K); tw.run(mid(K.gripL.p, K.gripR.p)); }; }
    /* a rope on a low pulley, held thumbs up: the strands leave each fist on the little-finger side */
    function lowRope(scene, M) { var tw = tower(scene, M, 0, 0.95, Math.PI, 0.16), rope = ropeEnds(scene, M, 0.30, { side: -1, long: 0.27 }); return function (K) { rope(K, tw.pul); }; }
    /* an EZ bar: the hands sit on the sloping parts, EZ degrees off the line of the bar */
    var EZ = 22;
    function ezCurlBar(scene, M) {
      var g = new T.Group(), t = Math.tan(EZ * DEG), y1 = -0.08 * t, y2 = y1 + 0.14 * t, pts = [[0, 0], [0.045, 0], [0.125, y1], [0.265, y2], [0.305, 0], [0.41, 0]];
      [1, -1].forEach(function (s) {
        for (var i = 1; i < pts.length; i++) {
          aim(stick(g, 0.0145, M.steel, 16), [s * pts[i - 1][0], pts[i - 1][1], 0], [s * pts[i][0], pts[i][1], 0]);
          mesh(g, gSphere(), M.steel, [s * pts[i][0], pts[i][1], 0], [0.0145, 0.0145, 0.0145]);
        }
        mesh(g, gCyl(0.09, 0.09, 0.04, 28), M.plate, [s * 0.35, 0, 0], null, [0, 0, Math.PI / 2]);
        mesh(g, gCyl(0.024, 0.024, 0.03, 16), M.steel, [s * 0.315, 0, 0], null, [0, 0, Math.PI / 2]);
      });
      scene.add(g);
      return function (K) {
        var d = sub(K.gripL.p, K.gripR.p), x = norm(d), h = mul(K.gripL.x, dot(K.gripL.x, x) < 0 ? -1 : 1), y = norm(perp(h, x)), z = cross(x, y), q = qbasis(x, y, z);
        var c = sub(mid(K.gripL.p, K.gripR.p), mul(y, y1 + (len(d) / 2 - 0.125) * t)); g.position.set(c[0], c[1], c[2]); g.quaternion.set(q[0], q[1], q[2], q[3]);
      };
    }
    /* a band handle: a grip in the fist, a strap round the back of the hand to a ring, and the band from the ring to the point where it is fixed */
    function strapHandle(scene, M, cable) {
      var h = stick(scene, 0.0165, M.rubber, 12), a = stick(scene, 0.006, M.rubber, 8), b = stick(scene, 0.006, M.rubber, 8), t = cable ? stick(scene, 0.0035, M.plate, 8) : stick(scene, 0.009, bandMat(), 8), ring = mesh(scene, gSphere(), M.steel, null, [0.0115, 0.0115, 0.0115]);
      return function (G, to) {
        var p = sub(G.p, mul(G.x, 0.06)), q = add(G.p, mul(G.x, 0.06)), r = add(G.p, mul(norm(sub(to, G.p)), 0.115));
        var v = sub(r, sub(sub(G.p, mul(G.y, GRIP.y)), mul(G.z, GRIP.z))), need = 0.062 * smooth((0.07 - dot(v, G.y)) / 0.07);      // next to the wrist the ring keeps off the forearm
        r = norm(sub(sub(r, mul(G.z, Math.max(0, need + dot(v, G.z)))), G.p)); v = dot(r, norm(G.x));
        r = add(G.p, mul(r, 1 / Math.sqrt(v * v / 0.0168 + (1 - v * v) / 0.0132)));      // the strap is one loop of a fixed length, 26 cm, the ring slides on it
        aim(h, p, q); aim(a, p, r); aim(b, q, r); aim(t, r, to); ring.position.set(r[0], r[1], r[2]);
      };
    }
    /* a band under both feet: it comes up outside each foot to a handle in each hand */
    function bandStand(scene, M) {
      var p = [0.178, 0.012, 0.05], r = [-p[0], p[1], p[2]], a = strapHandle(scene, M), b = strapHandle(scene, M);
      aim(stick(scene, 0.009, bandMat(), 8), p, r); return function (K) { a(K.gripL, p); b(K.gripR, r); };
    }

    MOVES.straight_bar_cable_curl = function () { return curlFrom("cable_curl", { pron: 0, a: [0.03, -1, 0.29], b: [0.03, -1, 0.35], side: [0.028, 0.028], build: lowBar }); };
    MOVES.barbell_curl = function () { return curlFrom("cable_curl~0", { pron: 0, a: [0.03, -1, 0.27], b: [0.03, -1, 0.35], side: [0.028, 0.028] }); };
    MOVES.band_curl = function () { return curlFrom("cable_curl~2", { pron: 0, a: [0.05, -1, 0.28], b: [0.03, -1, 0.34], side: [0.05, 0], build: bandStand }); };
    MOVES.ez_bar_curl = function () { return curlFrom("incline_db_curl~2", { pron: EZ, a: [0.03, -1, 0.28], b: [0.03, -1, 0.35], side: [0.028, 0.028], build: ezCurlBar }); };
    MOVES.standing_db_curl = function () { return curlFrom("incline_db_curl~1", { pron: 0, a: [0.06, -1, 0.285], b: [0.04, -1, 0.35], side: [0.05, 0] }); };
    MOVES.cable_overhand_curl = function () { return curlFrom("cable_reverse_curl", { pron: 180, a: [0.02, -1, 0.32], b: [0.02, -1, 0.35], side: [0.019, 0.019], to: 157, build: lowBar }); };
    MOVES.ez_reverse_curl = function () { return curlFrom("cable_reverse_curl~0", { pron: 180 - EZ, a: [0.03, -1, 0.33], b: [0.03, -1, 0.35], side: [0.028, 0.028], to: 157, build: ezCurlBar }); };
    MOVES.db_reverse_curl = function () { return curlFrom("cable_reverse_curl~1", { pron: 180, a: [0.07, -1, 0.39], b: [0.05, -1, 0.38], side: [0.07, 0], to: 157 }); };
    MOVES.rope_hammer_curl = function () { return curlFrom("hammer_curl~0", { pron: 90, a: [-0.03, -1, 0.36], b: [0.05, -1, 0.36], side: [-0.04, 0.03], to: 159, build: lowRope }); };
    MOVES.db_hammer_curl = function () { return curlFrom("hammer_curl", { pron: 90, a: [0.13, -1, 0.15], b: [0.06, -1, 0.30], side: [0.13, 0], to: 158 }); };
    MOVES.band_hammer_curl = function () { return curlFrom("hammer_curl~2", { pron: 90, a: [0.10, -1, 0.22], b: [0.06, -1, 0.32], side: [0.10, 0], to: 160, build: bandStand }); };
    /* one arm at a time: the palm starts by the thigh and turns up on the way, the other arm waits with its dumbbell */
    MOVES.one_arm_db_curl = function () {
      var m = MOVES.standing_db_curl(), h = MOVES.db_hammer_curl(), rest = h.k0.arms;
      m.at = function (u) { var p = h.at(u); return extend(p, { armL: extend(p.arms, { pron: 90 * (1 - smooth(u * 1.7)) }), armR: rest }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      cue(m, "grip", "Start with the palm facing your thigh and turn it up as you lift, wrist straight", ["gripL"]);
      cue(m, "elbow", "Elbow pinned to your ribs, it never drifts forward", ["elbowL"]);
      cue(m, "front", "Lower for 2 seconds all the way to a straight arm, then curl the other arm", ["gripL"]);
      return m;
    };

    /* pushdown: the elbows stay at one spot in front of the ribs, the bar goes from chest height to just in front of the thighs */
    MOVES.bar_pushdown = function () {
      var m = MOVES.cable_pushdown(), base = hinge([0, 0.94, -0.035], 7), a = 11.5 * DEG, d = [0.03, -Math.cos(a), Math.sin(a)];
      m.at = function (u) { var t = mixn(116, 17, u) * DEG, f = [0.03, -Math.cos(t), Math.sin(t)]; return extend(base, { arms: fkArm(base, d, Math.acos(dot(norm(d), norm(f))) / DEG, 180, f) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["triceps"], s: ["forearms"], h: ["abs", "lats", "delts"] };
      m.build = function (scene, M) { var tw = tower(scene, M, 0, 0.65, Math.PI, 2.0), b = strBar(M, 0.6); scene.add(b); return function (K) { placeBar(b, K); tw.run(mid(K.gripL.p, K.gripR.p)); }; };
      return m;
    };
    /* shrugs: straight arms, the shoulders travel from hanging low to as high as they go */
    function shrug(id, arms, build) {
      var m = MOVES[id]();
      function key(up) { return extend(standing({ sh: [0, up] }), { arms: arms }); }
      m.k0 = key(-0.025); m.k1 = key(0.035);
      m.heat = { p: ["traps"], s: [], h: ["forearms", "abs", "lowback", "glutes"] };
      if (build) m.build = build;
      return m;
    }
    function inFront(x, z) { return overhand(standing(), [x, -1, z], 3); }
    MOVES.bar_shrug = function () { return shrug("barbell_shrug", inFront(0.07, 0.30)); };
    MOVES.db_shrug = function () { return shrug("barbell_shrug~0", sideHang(standing(), 0.13).arms); };
    MOVES.smith_shrug = function () {
      var m = shrug("barbell_shrug~1", inFront(0.07, 0.30)), z = solve(m.k0).gripL.p[2];                // the rails stand exactly in line with the bar
      m.build = function (scene, M) { var b = barbell(M); scene.add(b); smithPosts(scene, M, z); return function (K) { placeBar(b, K); }; };
      return m;
    };
    MOVES.cable_shrug = function () {
      return shrug("barbell_shrug~2", inFront(0.04, 0.32), function (scene, M) { var tw = tower(scene, M, 0, 0.95, Math.PI, 0.16), b = strBar(M, 0.64); scene.add(b); return function (K) { placeBar(b, K); tw.run(mid(K.gripL.p, K.gripR.p)); }; });
    };
    /* back squat: the bar lies on top of the upper back and stays over the middle of the feet, the thighs reach parallel. BAR: where it rests, in the chest's frame */
    MOVES.barbell_back_squat = function () {
      var m = MOVES["leg_press~1"](), base = extend(m.k0, { sh: [-0.01, 0.01], arms: { dir: [0.1, -1, 0], bend: [0, 0, 1], el: 8 } }), BAR = [0.36, 0.312, -0.111];
      delete base.armL; delete base.armR;
      m.at = function (u) {
        var lean = mixn(9, 43, 1 - Math.pow(1 - u, 1.6)), a = lean * DEG, z = mixn(-0.02, 0.02, u) - (0.582 * Math.sin(a) - 0.126 * Math.cos(a)), T0;
        var p = extend(base, { root: { p: [0, mixn(0.944, 0.498, Math.pow(u, 1.35)), z], r: [lean, 0, 0] }, neck: [-lean * 0.35, 0, 0], head: [-lean * 0.2, 0, 0] });
        T0 = solve(p).thorax;
        return onBar(p, add(T0.p, qrot(T0.q, BAR)), 1, qrot(T0.q, [0.3, -1, 0.25]));
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["quads", "glutes"], s: ["hams"], h: ["abs", "lowback"] };
      return m;
    };

    /* leg extension and seated leg curl: the thighs stay on the seat, the knees stay in line with the pivot and only the shins swing, on one arc with the lever.
       a, b: angle of the shins at the start and the end, 0 = straight down, 90 = straight out in front. toe: how far the feet point, curl: the roller lies behind the legs */
    function kneeMachine(id, o) {
      var m = MOVES[id](), SY = 0.46, X = -0.27, kn, seat = 0.42;
      var base = { root: { p: [0, SY + 0.098, -0.02], r: [-6, 0, 0] }, lumbar: [-3, 0, 0], thorax: [-2, 0, 0], neck: [6, 0, 0], head: [4, 0, 0], sh: [0, 0],
        arms: { g: [0.275, 0.47, 0.03], fwd: [0, -1, 0.1], pn: [-1, 0, 0], pole: [0.5, 0.1, -1], grip: GRIP }, legs: { f: [0.12, 0.42], yaw: 0, pole: [0, 1, 0.2] } };
      kn = add(solve(base).J.hipL, mul(norm([0.045, -0.02, 1]), B.th));
      m.at = function (u) {
        var t = mixn(o.a, o.b, u) * DEG, e = o.toe * DEG, d = [0, -Math.cos(t), Math.sin(t)], f = [0, Math.sin(t), Math.cos(t)];      // d: down the shin, f: out of its front
        return straightWrists(extend(base, { legs: { a: add(kn, mul(d, B.sh)), fdir: add([0.1, 0, 0], add(mul(f, Math.cos(e)), mul(d, Math.sin(e)))), up: add(mul(d, -Math.cos(e)), mul(f, Math.sin(e))), pole: [0, 1, 0.2] } }), "arms");
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.build = function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, 0.24]); mesh(g, gBox(0.07, 0.045, 1.0), M.frame, [0, 0.022, -0.2]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.7]);
        mesh(g, gBox(0.07, SY - 0.09, 0.07), M.frame, [0, (SY - 0.09) / 2 + 0.02, 0.02]);
        mesh(g, gPad(0.40, 0.07, seat, 0.022), M.pad, [0, SY - 0.035, seat / 2 - 0.13]); mesh(g, gPad(0.34, 0.07, 0.7, 0.022), M.pad, [0, SY + 0.40, -0.25], null, [Math.PI / 2 - 0.12, 0, 0]);
        mesh(g, gBox(0.09, 1.2, 0.09), M.frame, [0, 0.6, -0.35]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.6]);
        [1, -1].forEach(function (s) { mesh(g, gCyl(0.0165, 0.0165, 0.18, 16), M.rubber, [s * 0.275, 0.47, 0.03], null, [Math.PI / 2, 0, 0]); [0.105, -0.045].forEach(function (z) { aim(stick(g, 0.012, M.steel), [s * 0.275, 0.47, z], [s * 0.17, SY - 0.05, z]); }); });
        mesh(g, gBox(0.05, kn[1] - 0.02, 0.05), M.frame, [X - 0.07, (kn[1] - 0.02) / 2 + 0.02, kn[2]]); mesh(g, gCyl(0.045, 0.045, 0.13, 18), M.steel, [X - 0.03, kn[1], kn[2]], null, [0, 0, Math.PI / 2]); mesh(g, gBox(0.05, 0.045, kn[2] + 0.75), M.frame, [X - 0.07, 0.022, (kn[2] - 0.65) / 2]);
        if (o.curl) {                                                // the pad that holds the thighs down
          var y = kn[1] + 0.142; mesh(g, gCyl(0.05, 0.05, 0.36, 20), M.pad, [0, y, 0.24], null, [0, 0, Math.PI / 2]); aim(stick(g, 0.014, M.steel), [X - 0.07, y, 0.24], [0.2, y, 0.24]); aim(stick(g, 0.02, M.frame), [X - 0.07, y, 0.24], [X - 0.07, kn[1], kn[2]]);
        }
        var roll = mesh(g, gCyl(0.045, 0.045, 0.36, 20), M.pad, null, null, [0, 0, Math.PI / 2]), axle = stick(g, 0.014, M.steel), arm = stick(g, 0.022, M.frame);
        return function (K) {
          var a = K.J.ankleL, k = K.J.kneeL, d = norm([0, a[1] - k[1], a[2] - k[2]]), p = add(add([0, a[1], a[2]], mul(d, -0.085)), mul([0, d[2], -d[1]], o.curl ? -0.088 : 0.086));
          roll.position.set(p[0], p[1], p[2]); aim(axle, [X, p[1], p[2]], [0.2, p[1], p[2]]); aim(arm, [X, kn[1], kn[2]], [X, p[1], p[2]]);
        };
      };
      return m;
    }
    MOVES.seated_leg_extension = function () { var m = kneeMachine("leg_extension", { a: 0, b: 86, toe: 12 }); m.heat = { p: ["quads"], s: [], h: ["abs", "glutes"] }; return m; };
    MOVES.seated_leg_curl = function () { var m = kneeMachine("leg_curl~0", { a: 80, b: -18, toe: -8, curl: true }); m.heat = { p: ["hams"], s: ["calves"], h: ["abs", "lowback"] }; return m; };

    /* face pull: the elbows stay at shoulder height and travel straight out to the sides while the hands come back beside the ears. The rope keeps its length, so the ring stops in front of the face */
    MOVES.rope_face_pull = function () {
      var m = MOVES["machine_reverse_fly~2"](), base = standing(), S = solve(base).J.shoulderL, a = norm([-0.17, 0.12, 0.97]), b = norm(sub([0.285, 1.57, 0.02], S));
      m.at = function (u) { return extend(base, { arms: { w: bentTo(S, slerp(a, b, u), mixn(10, 143, u)), pole: add(lerp([1, 0.12, 0], [1, -0.02, -0.35], u), [0, -2.8 * u * (1 - u), 0]), pron: 0, grip: GRIP } }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      cue(m, "elbow", "Elbows high and wide, at shoulder height from start to finish", ["elbowL", "elbowR"]);
      m.heat = { p: ["delts"], s: ["back", "traps"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) { var tw = tower(scene, M, 0, 1.30, Math.PI, 1.60), rope = ropeEnds(scene, M, 0.3, { side: -1, long: 0.28 }); return function (K) { rope(K, tw.pul); }; };
      return m;
    };

    /* kickback: the upper arms stay level beside the body, only the forearms swing back. The dumbbells pass outside the hips */
    MOVES.db_kickback = function () {
      var m = MOVES["cable_pushdown~1"](), base = hinge([0, 0.865, -0.26], 60), d = norm([0.13, -0.16, -0.97]);
      m.at = function (u) { var t = mixn(-6, 78, u) * DEG, f = norm([0.15, -Math.cos(t), -Math.sin(t)]); return extend(base, { arms: fkArm(base, d, Math.acos(dot(d, f)) / DEG, 90, f) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["triceps"], s: [], h: ["abs", "lats", "delts", "lowback"] };
      return m;
    };

    /* lateral raise machine: the levers turn round the shoulder joints behind the back pad, an axle carries each pad along the outside of the forearm */
    MOVES.lateral_raise_machine = function () {
      var m = MOVES["cable_side_raise~1"](), base = extend(m.k0, { arms: null }), S, OFF = 0.082, HUB = -0.42;
      m.at = function (u) { var t = mixn(9, 90, u) * DEG; return extend(base, { arms: { dir: [Math.sin(t), -Math.cos(t), 0], bend: [0, 0, 1], el: 90, pron: 90, grip: GRIP } }); };
      m.k0 = m.at(0); m.k1 = m.at(1); S = solve(m.k0).J.shoulderL;
      m.heat = { p: ["delts"], s: ["traps"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) {
        var g = new T.Group(), SY = 0.47; scene.add(g);
        mesh(g, gPad(0.40, 0.07, 0.42, 0.022), M.pad, [0, SY - 0.035, 0.12]); mesh(g, gBox(0.07, SY - 0.09, 0.07), M.frame, [0, (SY - 0.09) / 2 + 0.02, 0.12]);
        mesh(g, gPad(0.34, 0.07, 0.66, 0.022), M.pad, [0, SY + 0.40, -0.22], null, [Math.PI / 2, 0, 0]);
        mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, 0.24]); mesh(g, gBox(0.07, 0.045, 1.13), M.frame, [0, 0.022, -0.305]); mesh(g, gBox(0.8, 0.045, 0.07), M.frame, [0, 0.022, -0.85]);
        mesh(g, gBox(0.09, 1.5, 0.09), M.frame, [0, 0.75, -0.55]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.76]); mesh(g, gBox(0.52, 0.08, 0.06), M.frame, [0, S[1], -0.50]);
        var arms = [1, -1].map(function (s) {
          mesh(g, gCyl(0.045, 0.045, 0.09, 20), M.steel, [s * S[0], S[1], HUB - 0.03], null, [Math.PI / 2, 0, 0]);
          return { hub: [s * S[0], S[1], HUB], arm: stick(g, 0.024, M.frame), axle: stick(g, 0.016, M.steel), pad: stick(g, 0.042, M.pad, 18), h: stick(g, 0.0165, M.rubber, 16), a: stick(g, 0.012, M.steel), b: stick(g, 0.012, M.steel) };
        });
        return function (K) {
          [["L", 1], ["R", -1]].forEach(function (p, i) {
            var A = arms[i], G = K["grip" + p[0]], E = K.J["elbow" + p[0]], d = norm(sub(E, K.J["shoulder" + p[0]])), n = [-d[1] * p[1], d[0] * p[1], 0], q = add(E, mul(n, OFF));      // n: away from the body, across the arm
            var z0 = [q[0], q[1], HUB], z1 = [q[0], q[1], E[2] + 0.41], lo = add(G.p, mul(d, 0.075)), hi = sub(G.p, mul(d, 0.06));
            aim(A.arm, A.hub, z0); aim(A.axle, z0, z1); aim(A.pad, [q[0], q[1], E[2] - 0.02], [q[0], q[1], E[2] + 0.24]); aim(A.h, hi, lo); aim(A.a, z1, [lo[0], lo[1], z1[2]]); aim(A.b, [lo[0], lo[1], z1[2]], lo);
          });
        };
      };
      return m;
    };

    /* cable rear delt fly: the towers stand in front, so the crossed cables run in front of the chest and the arms. One arm passes above the other */
    MOVES.cable_rear_fly = function () {
      var m = MOVES["machine_reverse_fly~1"](), base = standing();
      m.at = function (u) {
        var t = mixn(-18, 98, u) * DEG, e = 0.125 * (1 - smooth(u * 1.6));
        function arm(y) { return { dir: [Math.sin(t), y, Math.cos(t)], bend: [-Math.cos(t), 0, Math.sin(t)], el: 22, pron: 90, grip: GRIP }; }
        return extend(base, { armL: arm(e), armR: arm(-e) });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["delts"], s: ["back", "traps"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) {
        var tl = tower(scene, M, 0.98, 0.80, -Math.PI / 2 - 0.4, 1.45), tr = tower(scene, M, -0.98, 0.80, Math.PI / 2 + 0.4, 1.45), h = [0, 1].map(function () { return [stick(scene, 0.0145, M.rubber, 14), mesh(scene, gSphere(), M.rubber, null, [0.024, 0.024, 0.024])]; });
        return function (K) {                                        // each hand holds the end of the cable from the other side, the stopper ball on the little-finger side
          [[K.gripL, 1, tr], [K.gripR, -1, tl]].forEach(function (c, i) { var x = mul(c[0].x, c[1]), a = add(c[0].p, mul(x, 0.06)), b = sub(c[0].p, mul(x, 0.055)); aim(h[i][0], a, b); h[i][1].position.set(a[0], a[1], a[2]); c[2].run(b); });
        };
      };
      return m;
    };

    /* band seated row: sitting on the floor, the band runs round the soles of both feet */
    MOVES.band_seated_row = function () {
      var m = MOVES["seated_row~2"](), F = [0.09, 0.082, 0.745], loop = [0.15, 0.135, F[2] + 0.09];
      function sit(u) {
        var lean = mixn(9, -5, u);
        return { root: { p: [0, 0.122, -0.10], r: [lean, 0, 0] }, lumbar: [-2, 0, 0], thorax: [-2, 0, 0], neck: [4 - lean * 0.4, 0, 0], head: [2, 0, 0], sh: [mixn(0.028, -0.02, u), 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
          legs: { a: F, fdir: [0.05, 1, 0.08], up: [0, 0.08, -1], pole: [0.05, 1, 0.2] } };
      }
      var a = bentTo(solve(sit(0)).J.shoulderL, [-0.04, -0.42, 0.9], 10), S1 = solve(sit(1)).J.shoulderL, b = add(add(S1, mul(norm([0.26, -0.62, -0.74]), B.ua)), mul(norm([-0.02, -0.2, 0.97]), B.fa));
      m.at = function (u) { return extend(sit(u), { arms: { w: lerp(a, b, u * (0.4 + 0.6 * u)), pole: [0.34, -0.35, -1], pron: 90, grip: GRIP } }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.frame = { c: [0, 0.48, 0.22], r: 1.25 };
      m.views = extend(m.views, { spine: [90, 4, 0.75, "back"], feet: [50, 14, 0.5, "feet"] });
      cue(m, "feet", "Sit on the floor and loop the band around both feet, legs nearly straight with a soft knee bend", ["footL", "footR", "kneeL"]);
      cue(m, "side", "Pull the handles to the sides of your waist and squeeze the shoulder blades", ["belly", "gripL"]);
      m.heat = { p: ["lats", "back"], s: ["biceps", "traps"], h: ["abs", "lowback", "forearms"] };
      m.build = function (scene, M) {
        scene.add(floorMat(M, 0.9, 1.9, 0.25)); aim(stick(scene, 0.009, bandMat(), 8), loop, [-loop[0], loop[1], loop[2]]);
        var l = strapHandle(scene, M), r = strapHandle(scene, M); return function (K) { l(K.gripL, loop); r(K.gripR, [-loop[0], loop[1], loop[2]]); };
      };
      return m;
    };

    /* pulldowns: the body holds still, the hands come straight down from a full stretch overhead, the shoulders come down with them, wrists stay straight.
       base: the seated or kneeling body, top: where the straight arms point, low: where the hands end (chest frame), pn: which way the palms face, p0, p1: where the elbows point at the start and the end */
    function pullFrom(m, base, o) {
      function body(u) { return extend(base, { sh: [mixn(0.004, -0.012, u), mixn(0.026, -0.014, u)] }); }
      var f = norm(o.top), a = reachTo(solve(body(0)).J.shoulderL, f, LOCK, f, o.pn), b = onChest(solve(body(1)), o.low);
      m.at = function (u) {
        u = u * (0.4 + 0.6 * u);                                     // the elbows unlock gently
        var p = body(u), g = lerp(a, b, u), pole = lerp(o.p0, o.p1, u), hand = { g: g, fwd: [0, 1, 0], pn: o.pn, pole: pole, grip: GRIP };
        if (o.one) return straightWrists(extend(p, { armL: hand }), "armL");
        return o.bar ? onBar(p, g, o.bar, pole) : straightWrists(extend(p, { arms: hand }), "arms");
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      return m;
    }
    function kneeling(lean) {                                        // hips over the knees, shins and the tops of the feet on the floor
      return { root: { p: [0, 0.502, 0], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.5, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 },
        legs: { a: [0.12, 0.075, -0.43], fdir: [0, -0.12, -1], up: [0, -1, 0.12], pole: [0, -0.4, 1] } };
    }
    MOVES.lat_pulldown = function () {
      var m = pullFrom(MOVES.wide_pulldown(), seated(0.47, -10), { top: [0.36, 1, 0.24], low: [0.42, 0.20, 0.155], bar: 1, pn: [0, 0, 1], p0: [0.3, -0.6, -0.4], p1: [0.5, -1, -0.1] });
      m.heat = { p: ["lats"], s: ["biceps", "back", "traps"], h: ["abs", "forearms", "quads"] };
      return m;
    };
    MOVES.underhand_pulldown = function () {
      var m = pullFrom(MOVES["close_pulldown~1"](), seated(0.47, -10), { top: [0.02, 1, 0.24], low: [0.23, 0.20, 0.175], bar: -1, pn: [0, 0, -1], p0: [0.2, -0.6, 0.6], p1: [0.5, -1, 0.1] });
      m.heat = { p: ["lats"], s: ["biceps", "back"], h: ["abs", "forearms", "quads"] };
      return m;
    };
    MOVES.v_bar_pulldown = function () {
      var m = MOVES.close_pulldown();
      pullFrom(m, seated(0.47, -14), { top: [-0.23, 1, 0.30], low: [0.05, 0.20, 0.235], pn: [-1, 0, 0], p0: [0.5, -0.6, 0.6], p1: [0.95, -1, 0] });
      m.heat = { p: ["lats"], s: ["biceps", "back"], h: ["abs", "forearms", "quads"] };
      return m;
    };
    MOVES.band_lat_pulldown = function () {
      var m = pullFrom(MOVES["wide_pulldown~2"](), kneeling(-8), { top: [0.22, 1, 0.22], low: [0.325, 0.245, 0.15], pn: [0, 0, 1], p0: [0.3, -0.6, -0.4], p1: [0.35, -1, 0] });
      m.frame = { c: [0, 1.12, 0.05], r: 1.5 };
      cue(m, "feet", "Kneel tall with the hips over the knees, the band anchored overhead and slightly in front", ["kneeL", "kneeR"]);
      cue(m, "side", "Pull the handles down beside your upper chest and squeeze the lats", ["chest", "gripL"]);
      cue(m, "front", "Let the handles rise for 2 seconds until the arms are straight", ["gripL", "gripR"]);
      m.heat = { p: ["lats"], s: ["biceps", "back"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) {
        scene.add(floorMat(M, 0.8, 1.2, -0.2));
        mesh(scene, gBox(0.07, 2.3, 0.07), M.frame, [0, 1.15, 0.78]); mesh(scene, gBox(0.6, 0.04, 0.07), M.frame, [0, 0.02, 0.78]); mesh(scene, gBox(0.07, 0.04, 0.5), M.frame, [0, 0.02, 0.92]); mesh(scene, gBox(0.07, 0.07, 0.56), M.frame, [0, 2.3, 0.53]);
        aim(stick(scene, 0.018, M.steel, 14), [-0.2, 2.3, 0.26], [0.2, 2.3, 0.26]);
        var l = strapHandle(scene, M), r = strapHandle(scene, M); return function (K) { l(K.gripL, [0.13, 2.275, 0.26]); r(K.gripR, [-0.13, 2.275, 0.26]); };
      };
      return m;
    };
    MOVES.kneeling_single_pulldown = function () {
      var m = MOVES["close_pulldown~2"]();
      pullFrom(m, extend(kneeling(-6), { armR: FREE }), { one: true, top: [0, 0.9, 0.42], low: [0.215, 0.215, 0.235], pn: [-1, 0, 0], p0: [0.3, -0.7, 0.5], p1: [0.12, -1, -0.12] });
      m.frame = { c: [0, 1.0, 0.1], r: 1.45 };
      m.heat = { p: ["lats"], s: ["biceps", "back"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) { scene.add(floorMat(M, 0.8, 1.2, -0.2)); var tw = tower(scene, M, 0.2, 0.72, Math.PI, 1.98), h = strapHandle(scene, M, true); return function (K) { h(K.gripL, tw.pul); }; };
      return m;
    };

    /* one-arm curl facing away from the low pulley: the elbow stays behind the body, one foot in front of the other */
    MOVES.bayesian_curl = function () {
      var m = MOVES["incline_db_curl~0"](), base = standing({ root: { p: [0, 0.905, 0.05], r: [8, 0, 0] }, neck: [-4, 0, 0], legL: { a: [0.11, 0.08, -0.19], yaw: 8, pole: [0.1, 0, 1] }, legR: { a: [-0.11, 0.08, 0.22], yaw: 6, pole: [-0.05, 0, 1] }, armR: FREE });
      m.at = function (u) {
        var d = norm(lerp([0.13, -0.86, -0.50], [0.20, -0.93, -0.36], u)), t = mixn(-22, 116, u) * DEG;
        return extend(base, { armL: armAlong(base, d, [0.07, -Math.cos(t), Math.sin(t)], 0) });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["biceps"], s: [], h: ["delts", "back", "forearms", "abs"] };
      m.build = function (scene, M) { var tw = tower(scene, M, 0.24, -1.0, 0, 0.2), h = strapHandle(scene, M, true); return function (K) { h(K.gripL, tw.pul); }; };
      return m;
    };

    /* pike push-up: an upside-down V. The feet and hands stay where they are, the body tips forward round the feet, the head comes down between the hands */
    MOVES.pike_push_up = function () {
      var m = MOVES["db_overhead_press~2"](), F = [0.09, 0.158, -0.62], W = F[2] + 0.94;
      function body(u) {                                             // a: slope of the legs, t: slope of the back
        var a = mixn(56, 37, u) * DEG, t = mixn(35.2, 41, u);
        return { root: { p: [0, F[1] + 0.862 * Math.sin(a), F[2] + 0.862 * Math.cos(a)], r: [90 + t, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [mixn(4, 14, u), 0, 0], head: [mixn(2, 10, u), 0, 0], sh: [0, 0],
          arms: { dir: [0.2, -1, 0], bend: [0, 0, 1], el: 8 }, legs: { a: F, fdir: [0, -0.75, 0.66], up: [0, 0.66, 0.75], toe: 42, pole: [0, -0.4, 1] } };
      }
      m.at = function (u) { return extend(body(u), { arms: { g: [0.25, 0.010, W + GRIP.y], fwd: [0.08, 0, 1], pn: [0, -1, 0], flat: true, curl: 0.02, spread: 0.7, pole: lerp([0.7, 0.5, -0.8], [0.55, 0.5, -1], u) } }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["delts"], s: ["triceps", "chest"], h: ["abs", "quads", "traps"] };
      return m;
    };

    /* presses on a bench: straight arms at the top, wrists straight and forearms upright all the way, elbows out at an angle from the sides.
       top, low: half the distance between the hands, touch: where the hands stop (chest frame), rail: the bar runs in rails and keeps its depth, p0, p1: where the elbows point */
    function benchPress(m, deg, o) {
      var base = benchBase(deg).base, K = solve(base), S = K.J.shoulderL, L = (B.ua + B.fa) * LOCK, b = onChest(K, [0, o.touch[0], o.touch[1]]), dz = o.rail ? b[2] - S[2] - GRIP.z : 0, lat = o.top - S[0];
      var a = [o.top, S[1] + Math.sqrt(L * L - lat * lat - dz * dz) + GRIP.y + (o.rail ? 0 : 0.002), S[2] + dz + GRIP.z];
      m.at = function (u) {
        u = u * (0.4 + 0.6 * u);                                     // the elbows unlock gently
        var g = lerp(a, b, u), pole = lerp(o.p0, o.p1, u); g[0] = mixn(o.low, o.top, o.db ? Math.pow(1 - u, 2.6) : 1 - u);      // dumbbells go straight up first and meet at the end
        return o.db ? straightWrists(extend(base, { arms: { g: g, fwd: [0, 1, 0], pn: [0, 0, 1], pole: pole, grip: GRIP } }), "arms") : onBar(extend(base, {}), g, 1, pole);
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: m.heat.p, s: m.heat.s, h: ["back", "forearms", "abs"] };
      if (o.rail) m.build = function (scene, M) {
        scene.add(bench(M, deg, 0.5)); var bar = barbell(M); scene.add(bar); smithPosts(scene, M, b[2]);
        return function (Ks) { placeBar(bar, Ks); };
      };
      return m;
    }
    MOVES.incline_bench_press = function () { return benchPress(MOVES.incline_press(), 38, { top: 0.36, low: 0.37, touch: [0.19, 0.152], p0: [1, -0.5, 0.62], p1: [1, -0.75, 0.25] }); };
    MOVES.smith_incline_press = function () { return benchPress(MOVES["incline_press~1"](), 38, { top: 0.36, low: 0.36, touch: [0.19, 0.152], rail: true, p0: [1, -0.5, 0.62], p1: [1, -0.75, 0.25] }); };
    MOVES.incline_dumbbell_press = function () { return benchPress(MOVES["incline_press~0"](), 38, { db: true, top: 0.135, low: 0.40, touch: [0.19, 0.13], p0: [1, -0.5, 0.62], p1: [1, -0.75, 0.25] }); };
    MOVES.db_bench_press = function () { return benchPress(MOVES["push_up~1"](), 0, { db: true, top: 0.135, low: 0.40, touch: [0.105, 0.13], p0: [1, -0.6, 0.7], p1: [1, -0.6, 0.7] }); };

    /* triceps moves with a still upper arm: only the forearms move. d: the upper arm, f(t): the forearm, t = its angle in the plane of the body, 0 = straight up, 90 = level, back over the head */
    function backTo(t, x) { var c = Math.sqrt(1 - x * x); return [x, c * Math.cos(t * DEG), -c * Math.sin(t * DEG)]; }
    function skullCrusher(m, deg, o) {
      var base = extend(benchBase(deg).base, { sh: [-0.01, 0.01] }), d = norm([0, Math.cos(o.tilt * DEG), -Math.sin(o.tilt * DEG)]);
      m.at = function (u) { return extend(base, { arms: armAlong(base, d, backTo(mixn(o.tilt + 2, o.to, u), -0.2), 180 - EZ) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["triceps"], s: ["forearms"], h: ["delts", "lats", "abs"] };
      m.build = function (scene, M) { scene.add(bench(M, deg, 0.5)); return ezCurlBar(scene, M); };
      return m;
    }
    MOVES.incline_skullcrusher = function () { return skullCrusher(MOVES.skullcrusher(), 38, { tilt: 4, to: 92 }); };
    MOVES.ez_skullcrusher = function () { return skullCrusher(MOVES["skullcrusher~0"](), 0, { tilt: 12, to: 112 }); };

    /* overhead extensions: the upper arms stay beside the head, elbows to the ceiling, the forearms fold down behind it */
    function foldFully(m) { cue(m, "side", "Lower behind your head until your elbows are fully bent, then squeeze up to straight arms", ["elbowL", "gripL"]); }
    function overheadArm(P, u, x, side, pron, to) { return armAlong(P, [x, 1, 0.05], backTo(mixn(7, to, u), side), pron); }
    MOVES.one_arm_overhead_ext = function () {
      var m = MOVES.overhead_ext(), base = standing({ shL: [0, 0.028], shR: [0, 0], armR: FREE });
      m.at = function (u) { return extend(base, { armL: overheadArm(base, u, -0.06, -0.06, 165, 144) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      foldFully(m); m.heat = { p: ["triceps"], s: [], h: ["abs", "traps", "delts"] };
      return m;
    };
    MOVES.rope_overhead_ext = function () {
      var m = MOVES["overhead_ext~0"](), base = standing({ sh: [0, 0.028], root: { p: [0, 0.925, 0.02], r: [4, 0, 0] }, neck: [-2, 0, 0], legL: { a: [0.11, 0.08, -0.16], yaw: 8, pole: [0.1, 0, 1] }, legR: { a: [-0.11, 0.08, 0.16], yaw: 6, pole: [-0.05, 0, 1] } });
      m.at = function (u) { return extend(base, { arms: overheadArm(base, u, -0.10, -0.17, 90, 136) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      foldFully(m); m.heat = { p: ["triceps"], s: [], h: ["abs", "traps", "delts"] };
      m.build = function (scene, M) { var tw = tower(scene, M, 0, -1.05, 0, 0.70), rope = ropeEnds(scene, M, 0.3, { side: 1, long: 0.26 }); return function (K) { rope(K, tw.pul); }; };
      return m;
    };
    MOVES.ez_overhead_ext = function () {
      var m = MOVES["overhead_ext~2"](), base = standing({ sh: [0, 0.028], legL: { a: [0.11, 0.08, -0.10], yaw: 8, pole: [0.1, 0, 1] }, legR: { a: [-0.11, 0.08, 0.10], yaw: 6, pole: [-0.05, 0, 1] }, root: { p: [0, 0.938, 0], r: [0, 0, 0] } });
      m.at = function (u) { return extend(base, { arms: overheadArm(base, u, -0.06, -0.14, 180 - EZ, 143) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      foldFully(m); m.heat = { p: ["triceps"], s: [], h: ["abs", "traps", "delts"] };
      m.build = ezCurlBar;
      return m;
    };

    /* two hands under one plate: the palms stay level, the handle hangs between the thumbs, so the dumbbell stays upright while the forearms fold down behind the head */
    MOVES.two_hand_overhead_ext = function () {
      var m = MOVES["overhead_ext~1"](), base = standing({ sh: [0, 0.028], legL: { a: [0.11, 0.08, -0.10], yaw: 8, pole: [0.1, 0, 1] }, legR: { a: [-0.11, 0.08, 0.10], yaw: 6, pole: [-0.05, 0, 1] }, root: { p: [0, 0.938, 0], r: [0, 0, 0] } });
      var S = solve(base).J.shoulderL, f = norm([-0.55, 0, -0.84]), wx = 0.066 - f[0] * GRIP.y;
      m.at = function (u) {
        var E = add(S, mul(norm([mixn(-0.17, -0.08, u), 1, 0.05]), B.ua)), W = add(E, mul(backTo(mixn(5, 128, u), (wx - E[0]) / B.fa), B.fa));
        return extend(base, { arms: { g: add(add(W, mul(f, GRIP.y)), [0, GRIP.z, 0]), fwd: f, pn: [0, 1, 0], flat: true, curl: 0.12, spread: 0.2, pole: sub(E, lerp(S, W, B.ua / (B.ua + B.fa))) } });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      cue(m, "grip", "Both palms flat under the top plate of one dumbbell, thumbs round the handle", ["gripL", "gripR"]);
      foldFully(m); m.heat = { p: ["triceps"], s: [], h: ["abs", "traps", "delts"] };
      m.build = function (scene, M) {
        var d = dumbbell(M); d.scale.set(1.15, 1.15, 1.15); d.rotation.z = Math.PI / 2; scene.add(d);
        return function (K) { var c = mid(K.gripL.p, K.gripR.p); d.position.set(c[0], c[1] - 0.073, c[2]); };
      };
      return m;
    };

    /* goblet squats: the dumbbell lies against the chest, its top plate on both palms, the fingers close round the front of it. Hips between the feet, knees out over the toes, elbows inside the knees */
    function gobletSquat(id, heel) {
      var m = MOVES[id](), hy = heel ? 0.05 : 0, tip = heel ? -0.25 : 0, BELL = [0, 0.10, 0.190];
      m.at = function (u) {
        var lean = mixn(3, heel ? 17 : 25, 1 - Math.pow(1 - u, 1.6)), p = {
          root: { p: [0, mixn(0.935 + hy, heel ? 0.47 : 0.41, Math.pow(u, 1.25)), mixn(0, heel ? -0.13 : -0.19, 1 - Math.pow(1 - u, 1.5))], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.4, 0, 0], head: [-lean * 0.2, 0, 0], sh: [0.01, 0],
          arms: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8 }, legs: { a: [0.20, 0.08 + hy, 0], fdir: [0.42, tip, 1], up: [0, 1, -tip], pole: [mixn(0.42, 0.72, u), 0.2, 1] } }, K = solve(p), q = K.thorax.q;
        function hand(s) { return { g: onChest(K, [s * 0.068, BELL[1] + 0.067, BELL[2] + 0.034]), fwd: qrot(q, [s * -0.6, 0, 0.8]), pn: qrot(q, [0, 1, 0]), flat: true, curl: 0.3, spread: 0.12, pole: qrot(q, [s * 0.35, -1, 0.15]) }; }
        return extend(p, { armL: hand(1), armR: hand(-1) });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["quads"], s: ["glutes"], h: ["abs", "back", "forearms"] };
      m.build = function (scene, M) {
        var d = dumbbell(M); d.scale.set(1.15, 1.15, 1.15); scene.add(d);
        if (heel) [1, -1].forEach(function (s) { var g = mesh(scene, gBox(0.13, 0.05, 0.11), M.mat, [s * 0.192, 0.025, -0.02]); g.rotation.y = s * 0.4; });      // a wedge under each heel
        return function (K) { var c = onChest(K, BELL), q = K.thorax.q, x = qrot(q, [0, 1, 0]), y = qrot(q, [0, 0, 1]), r = qbasis(x, y, cross(x, y)); d.position.set(c[0], c[1], c[2]); d.quaternion.set(r[0], r[1], r[2], r[3]); };
      };
      return m;
    }
    MOVES.db_goblet_squat = function () { return gobletSquat("leg_press~2", false); };
    MOVES.heel_goblet_squat = function () { return gobletSquat("leg_extension~0", true); };

    /* hanging knee raise: the pelvis tucks under and the lower back rounds, the knees finish above the hips. The body stays under the bar */
    MOVES.hanging_knee_lift = function () {
      var m = MOVES["cable_crunch~2"](), Y = 2.2;
      m.at = function (u) {
        var tuck = 30 * u, lean = mixn(1, 6, u), t = mixn(5, 110, u) * DEG, k = t - mixn(10, 108, u) * DEG, H;
        var p = { root: { p: [0, 0, 0], r: [lean - tuck, 0, 0] }, lumbar: [tuck * 0.65, 0, 0], thorax: [tuck * 0.35, 0, 0], neck: [mixn(0, 6, u), 0, 0], head: [mixn(0, 4, u), 0, 0], sh: [0, 0.01], arms: { dir: [0.2, 1, 0], bend: [0, 0, 1], el: 8 } };
        atShoulder(p, [0, Y - 0.6365, mixn(-0.02, -0.045, u)]);
        H = solve(extend(p, { legs: { f: [0.1, 0], pole: [0, 0, 1] } })).J.hipL;
        p.legs = { a: add(H, add(mul([-0.035, -Math.cos(t), Math.sin(t)], B.th), mul([0, -Math.cos(k), Math.sin(k)], B.sh))), fdir: [0, -0.5, 0.87], up: [0, 0.87, 0.5], pole: [0.02, Math.sin(t) + 0.2, Math.cos(t) + 1] };
        return onBar(p, [0.25, Y, 0.02], 1, [0.4, -0.2, -1]);
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["abs"], s: [], h: ["forearms", "lats"] };
      return m;
    };

    /* wall sit: the palms stay on the thighs all the way down, the thighs end level with the floor */
    MOVES.wall_sit_hold = function () {
      var m = MOVES["leg_extension~2"]();
      m.at = function (u) {
        var p = { root: { p: [0, mixn(0.82, 0.532, u), -0.12], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: FREE, legs: { a: [0.14, 0.10, 0.32], fdir: [0.15, 0, 1], up: [0, 1, 0], pole: [0.1, 0.3, 1] } };
        var J = solve(p).J, t = norm(sub(J.kneeL, J.hipL)), n = norm(perp([0, 1, 1], t));
        return extend(p, { arms: { g: add(J.hipL, add(mul(t, mixn(0.22, 0.33, u)), add(mul(n, 0.115), [0.03, 0, 0]))), fwd: add(t, [-0.12, 0, 0]), pn: mul(n, -1), flat: true, curl: 0.1, spread: 0.3, pole: [0.7, -1, -0.7] } });
      };
      m.k0 = m.at(0); m.k1 = m.at(1); m.acts = ["Knees 152° → 91° · bend", "Hips 135° → 90° · close (flex)"];      // the hands only rest on the thighs
      m.heat = { p: ["quads"], s: ["glutes", "calves"], h: ["abs"] };
      return m;
    };

    /* the whole foot rolls over the toe joint: the toes stay flat on the surface at height y, the joint at z, and only the heel moves. deg: heel up, below 0 = heel under the edge */
    function tiptoe(x, y, z, deg) {
      var t = deg * DEG, c = Math.cos(t), s = Math.sin(t);
      return { a: [x, y + 0.028 + 0.052 * c + 0.118 * s, z + 0.052 * s - 0.118 * c], fdir: [0, -s, c], up: [0, c, s], pole: [0.05, 0.1, 1], toe: deg };
    }
    /* single-leg calf raise: the dumbbell and the resting leg rise with the body, the free hand steadies on the post */
    MOVES.one_leg_calf_raise = function () {
      var m = MOVES["calf_raise~1"]();
      m.at = function (u) {
        var L = tiptoe(0.12, 0.14, 0.125, mixn(-20, 50, u)), P = [0.05, L.a[1] + 0.85, L.a[2] - 0.02];
        return extend(m.k0, { root: { p: P, r: [0, 0, 0] }, legL: L, legR: { a: add(P, [-0.09, -0.53, -0.24]), fdir: [0, -0.6, 0.8], up: [0, 0.8, 0.6], pole: [0, -0.2, 1] }, armL: { dir: [0.13, -1, 0.03], bend: [0, 0, 1], el: 8, pron: 90, grip: GRIP },
          armR: { g: [-0.28, 1.575, 0.396], fwd: [0.1, 1, 0], pn: [0, 0, 1], flat: true, curl: 0.05, spread: 0.3, pole: [-0.5, -1, 0] } });
      };
      var low = m.build; m.build = function (scene, M) { mesh(scene, gBox(0.08, 0.5, 0.08), M.frame, [-0.28, 1.65, 0.45]); return low(scene, M); };                 // a taller post: the hand rests on it at shoulder height
      var a = m.at(0), b = m.at(1); m.k0 = a; m.k1 = b;
      m.heat = { p: ["calves"], s: [], h: ["quads", "glutes", "abs", "forearms"] }; m.acts = ["Heel rises 12 cm · ankle points the toes"];
      return m;
    };

    /* chest-supported dumbbell row: the forearms hang straight down from start to finish, the elbows travel back and out at about 45° */
    MOVES.incline_db_row = function () {
      var m = MOVES["db_row~0"](), base = extend(m.k0, { armL: null, armR: null });
      m.at = function (u) {
        var p = extend(base, { sh: [mixn(0.022, -0.018, u), 0] });
        return extend(p, { arms: armAlong(p, lerp([0.10, -1, 0.02], [0.60, -0.17, -0.76], u), lerp([0.10, -1, 0.07], [-0.12, -1, 0.05], u), 90) });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["lats", "back"], s: ["biceps", "traps"], h: ["forearms"] };
      m.build = function (scene, M) {                                // a pad narrow enough for the arms to hang beside it, one beam between the feet
        var a = 38 * DEG, t = [0, Math.sin(a), Math.cos(a)], n = [0, Math.cos(a), -Math.sin(a)], c = solve(m.k0).J.chest, z0 = c[2] - 0.45 * t[2], z1 = c[2] + 0.42 * t[2];
        function under(z) { return c[1] - 0.10 + (z - c[2]) * Math.tan(a); }
        slabAt(scene, M.pad, 0.27, 0.09, 0.75, add(add(c, mul(n, -0.05)), mul(t, -0.08)), n);
        [z0 + 0.12, z1 - 0.10].forEach(function (z, i) { mesh(scene, gBox(0.07, under(z) - 0.02, 0.07), M.frame, [0, (under(z) - 0.02) / 2, z]); mesh(scene, gBox(i ? 0.6 : 0.16, 0.04, 0.07), M.frame, [0, 0.02, z]); });
        mesh(scene, gBox(0.07, 0.04, z1 - z0), M.frame, [0, 0.02, (z0 + z1) / 2]);
        return twoDB(M, scene);
      };
      return m;
    };

    /* one-arm band raise: both feet stand on the band, one end stays on the floor, the other goes up outside the leg to the working hand */
    MOVES.one_arm_band_raise = function () {
      var m = MOVES["cable_side_raise~2"](), base = standing({ armR: FREE }), a = fkArm(base, [0.15, -1, 0.10], 18, 90, [0, 0.1, 1]), b = fkArm(base, [1, 0, 0.2], 18, 90, [0, -0.25, 1]);
      m.k0 = extend(base, { armL: a }); m.k1 = extend(base, { armL: b });
      cue(m, "grip", "Hold one band handle, palm in, thumb wrapped, tension from the first inch", ["gripL"]);
      cue(m, "elbow", "Lead with the elbow, a soft bend that stays fixed, wrist never above the elbow", ["elbowL"]);
      cue(m, "front", "Raise to shoulder height and stop, the arm level with the floor", ["gripL"]);
      m.heat = { p: ["delts"], s: ["traps"], h: ["abs", "forearms", "glutes"] };
      m.build = function (scene, M) {
        var p = [0.178, 0.012, 0.05], r = [-0.178, 0.012, 0.05], e = [-0.33, 0.012, 0.16], h = strapHandle(scene, M), rest = strapHandle(scene, M);
        aim(stick(scene, 0.009, bandMat(), 8), p, r); rest({ p: add(e, [-0.10, 0.006, 0.07]), x: norm([0.57, 0, -0.82]), y: norm([-0.82, 0, -0.57]), z: [0, 1, 0] }, r);
        return function (K) { h(K.gripL, p); };
      };
      return m;
    };

    /* flys with a band or a cable: the elbow keeps one soft bend, the hands meet at the midline in front of the chest */
    function flyStance(lean) {
      return standing({ root: { p: [0, 0.92, 0.02], r: [lean, 0, 0] }, neck: [-lean * 0.4, 0, 0], legL: { a: [0.11, 0.08, 0.22], fdir: [0.1, 0, 1], up: [0, 1, 0], pole: [0.1, 0.1, 1] }, legR: { a: [-0.11, 0.095, -0.24], fdir: [-0.1, -0.14, 1], up: [0, 1, 0.14], toe: 8, pole: [-0.1, 0.1, 1] } });
    }
    MOVES.band_fly = function () {
      var m = MOVES["machine_fly~2"](), base = flyStance(4);
      m.k0 = extend(base, { arms: fkArm(base, [1, -0.08, -0.04], 22, 0, [0, 0, 1]) }); m.k1 = extend(base, { arms: fkArm(base, [-0.02, -0.20, 0.97], 22, 0, [-1, 0, 0.05]) });
      m.heat = { p: ["chest"], s: ["delts"], h: ["abs", "forearms", "back"] };
      m.build = function (scene, M) {
        [1, -1].forEach(function (s) { mesh(scene, gBox(0.08, 1.9, 0.08), M.frame, [s * 1.0, 0.95, -0.34]); mesh(scene, gBox(0.4, 0.04, 0.4), M.frame, [s * 1.0, 0.02, -0.34]); });
        var l = strapHandle(scene, M), r = strapHandle(scene, M); return function (K) { l(K.gripL, [1.0, 1.34, -0.30]); r(K.gripR, [-1.0, 1.34, -0.30]); };
      };
      return m;
    };
    MOVES.one_arm_cable_fly = function () {
      var m = MOVES["machine_fly~0"](), base = extend(flyStance(7), { armR: FREE });
      m.k0 = extend(base, { armL: fkArm(base, [1, -0.10, 0.02], 22, 0, [0, 0, 1]) }); m.k1 = extend(base, { armL: fkArm(base, [-0.13, -0.20, 0.96], 22, 0, [-1, 0, 0.05]) });
      m.heat = { p: ["chest"], s: ["delts"], h: ["abs", "forearms", "back"] };
      m.build = function (scene, M) { var tw = tower(scene, M, 1.05, -0.10, -Math.PI / 2, 1.34), h = strapHandle(scene, M, true); return function (K) { h(K.gripL, tw.pul); }; };
      return m;
    };

    /* bar dip: the hands stay on the bars, the forearms stay almost upright, and the body sinks until the upper arms are level with the floor */
    MOVES.parallel_bar_dip = function () {
      var m = MOVES["skullcrusher~2"](), G = [0.27, 1.12, 0.02], W = add(G, [GRIP.z, GRIP.y, 0]);
      m.at = function (u) {
        var t = mixn(2, 11, u) * DEG, a = mixn(2, 86, u) * DEG, dx = mixn(0.17, 0.30, u), k = Math.sqrt(1 - dx * dx), d = [dx, -k * Math.cos(a), -k * Math.sin(a)];      // d: the upper arm, from straight down to straight back
        var fx = (W[0] - B.shW - B.ua * dx) / B.fa, n = Math.sqrt(1 - fx * fx), E = sub(W, mul([fx, -n * Math.cos(t), n * Math.sin(t)], B.fa)), S = sub(E, mul(d, B.ua)), lean = mixn(5, 21, u);
        var p = { root: { p: [0, 0, 0], r: [lean, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [-lean * 0.5, 0, 0], head: [-lean * 0.1, 0, 0], sh: [0, 0], arms: { g: G, fwd: [0, -1, 0], pn: [-1, 0, 0], pole: sub(E, lerp(S, W, B.ua / (B.ua + B.fa))), grip: GRIP } };
        atShoulder(p, S);
        p.legs = { a: add(p.root.p, [0.07, -0.47, -0.46]), fdir: [0, -0.8, -0.6], up: [0, -0.6, 0.8], pole: [0.1, -0.2, 1] };
        return p;
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["triceps"], s: ["chest", "delts"], h: ["abs", "lats", "forearms"] };
      return m;
    };

    /* kneeling cable crunch: the hips stay over the knees, the back rounds piece by piece, and the arms stay fixed to the chest with the fists beside the ears, wrists straight */
    MOVES.kneeling_cable_crunch = function () {
      var m = MOVES.cable_crunch(), d = norm([-0.03, -0.30, 0.95]), f = norm([-0.045, 0.30, -0.205]), el = Math.acos(dot(d, f)) / DEG;
      m.at = function (u) {
        return extend(kneeling(mixn(8, 17, u)), { lumbar: [mixn(4, 32, u), 0, 0], thorax: [mixn(4, 33, u), 0, 0], neck: [mixn(0, 10, u), 0, 0], head: [mixn(2, 8, u), 0, 0], arms: { dir: d, bend: f, el: el, pron: 90, grip: GRIP } });
      };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["abs"], s: [], h: ["glutes", "quads", "forearms"] };
      m.build = function (scene, M) { scene.add(floorMat(M, 0.8, 1.2, -0.2)); var tw = tower(scene, M, 0, -0.95, 0, 2.0), rope = ropeEnds(scene, M, 0.3, { side: 1, long: 0.40 }); return function (K) { rope(K, tw.pul); }; };
      return m;
    };

    /* incline curl: the arms hang straight down a little outside the bench, so the dumbbells pass the hips and finish beside the shoulders */
    MOVES.incline_bench_curl = function () {
      var m = MOVES.incline_db_curl(), base = benchBase(45).base;
      m.at = function (u) { var t = mixn(4, 140, u) * DEG, x = mixn(0.18, 0.24, u), k = Math.sqrt(1 - x * x); return extend(base, { arms: armAlong(base, [0.18, -1, 0], [x, -k * Math.cos(t), k * Math.sin(t)], 0) }); };
      m.k0 = m.at(0); m.k1 = m.at(1);
      m.heat = { p: ["biceps"], s: ["forearms"], h: ["delts", "back"] };
      return m;
    };

    /* fly machines: the levers turn on an axis right above the shoulders, so they keep their length all the way round. axisOf finds that axis from the path of the hand */
    function axisOf(m, off) {
      var a = top(0), b = top(0.5), c = top(1), d = 2 * (a[0] * (b[2] - c[2]) + b[0] * (c[2] - a[2]) + c[0] * (a[2] - b[2])), A = a[0] * a[0] + a[2] * a[2], Q = b[0] * b[0] + b[2] * b[2], C = c[0] * c[0] + c[2] * c[2];
      function top(u) { var G = solve(poseAt(m, u)).gripL; return add(G.p, mul(G.x, (G.x[1] < 0 ? -1 : 1) * off)); }
      var x = (A * (b[2] - c[2]) + Q * (c[2] - a[2]) + C * (a[2] - b[2])) / d, z = (A * (c[0] - b[0]) + Q * (a[0] - c[0]) + C * (b[0] - a[0])) / d;
      return { x: x, z: z, r: len([a[0] - x, 0, a[2] - z]) };
    }
    MOVES.pec_deck_fly = function () {
      var m = MOVES.machine_fly(), base = extend(m.k0, { shL: [-0.010, -0.005] }), hub;
      m.at = function (u) { var a = mixn(-8, 88, u) * DEG; return extend(base, { armL: extend(fkArm(base, [Math.cos(a), -0.03, Math.sin(a)], 20, 0, [-Math.sin(a), 0, Math.cos(a)]), { grip: base.armL.grip }) }); };      // a level sweep: the handle keeps its height
      m.k0 = m.at(0); m.k1 = m.at(1); hub = axisOf(m, 0.185);
      m.heat = { p: ["chest"], s: ["delts"], h: ["abs", "back"] };
      m.build = function (scene, M) { var swing = pecDeck(scene, M, 0.47, hub); return function (K) { swing(K, "L"); }; };
      return m;
    };

    /* standing calf raise: the foot rolls over the toe joint on the edge of the platform, the shoulders stay under the pads */
    MOVES.standing_calf_raise = function () {
      var m = MOVES.calf_raise(), Z = 0.10;
      m.at = function (u) {
        var L = tiptoe(0.12, 0.14, 0.125, mixn(-20, 50, u)), t = Math.asin((Z - L.a[2]) / 1.35);
        return straightWrists(extend(m.k0, { root: { p: [0, L.a[1] + 0.852 * Math.cos(t), L.a[2] + 0.852 * Math.sin(t)], r: [t / DEG, 0, 0] }, neck: [-t / DEG, 0, 0], legs: L,
          arms: { g: [0.30, 1.08, 0.17], fwd: [0, -0.6, 0.8], pn: [0, -0.8, -0.6], pole: [0.35, -0.2, -1], grip: GRIP } }), "arms");
      };
      var a = m.at(0), b = m.at(1), ya = solve(a).J.shoulderL[1], yb = solve(b).J.shoulderL[1]; m.k0 = a; m.k1 = b;
      m.heat = { p: ["calves"], s: [], h: ["quads", "glutes", "abs"] }; m.frame = { c: [0, 0.97, -0.05], r: 1.5 }; m.acts = ["Heels rise 12 cm · ankles point the toes"];
      m.build = function (scene, M) {
        var g = new T.Group(); scene.add(g);
        mesh(g, gBox(0.8, 0.04, 1.2), M.frame, [0, 0.02, -0.1]); mesh(g, gBox(0.62, 0.10, 0.5), M.mat, [0, 0.09, 0.35]);
        mesh(g, gBox(0.09, 1.95, 0.09), M.frame, [0, 0.99, -0.55]); mesh(g, gBox(0.3, 0.9, 0.16), M.stack, [0, 0.5, -0.75]);
        [1, -1].forEach(function (s) { mesh(g, gBox(0.05, 0.05, 0.75), M.frame, [s * 0.40, 1.08, -0.18]); aim(stick(g, GRIP.r, M.rubber, 16), [s * 0.24, 1.08, 0.17], [s * 0.40, 1.08, 0.17]); }); mesh(g, gBox(0.85, 0.05, 0.05), M.frame, [0, 1.08, -0.55]);
        var P = [0, (ya + yb) / 2 + 0.135, -0.55], yoke = mesh(g, gBox(0.44, 0.05, 0.08), M.frame), lev = stick(g, 0.025, M.frame), pads = [1, -1].map(function () { return mesh(g, gBox(0.15, 0.07, 0.2), M.pad); }), hub = mesh(g, gCyl(0.045, 0.045, 0.14, 18), M.steel, P, null, [0, 0, Math.PI / 2]);
        return function (K) {
          var y = K.J.shoulderL[1] + 0.135, z = P[2] + Math.sqrt(0.2809 - (y - P[1]) * (y - P[1]));      // the yoke turns round the post on a lever of 53 cm
          yoke.position.set(0, y, z); aim(lev, P, [0, y, z]); pads.forEach(function (p, i) { p.position.set((i ? -1 : 1) * 0.165, y - 0.02, z + 0.12); });
        };
      };
      return m;
    };
  })();

  /* ───────── stretches and breathing: sitting too long, headache, breathing ─────────
     Shown on a plain bench without a back. Muscles light up where the stretch is felt. */
  (function () {
    var SEAT = 0.42, HIP = SEAT + 0.108, LAP = [0.125, 0.578, 0.27];
    var STRETCH = { p: "Stretching", s: "Also", mv: " · stretch", as: " · stretch", move: "Ease in", ret: "Ease out", stay: "HOLD · BREATHE",
      key: '<u style="color:#30d158">Green arrow</u> into the stretch · <u style="color:#ff9f0a">amber arrow</u> back · <u style="color:#1f8fff">blue HOLD</u> stay there and breathe' };
    function words(o) { return extend(STRETCH, o || {}); }
    function plainBench(scene, M) {
      mesh(scene, gPad(1.13, 0.03, 0.36, 0.014), M.wood, [0, SEAT - 0.0276, -0.02]);
      [1, -1].forEach(function (s) { mesh(scene, gBox(0.05, SEAT - 0.05, 0.30), M.plate, [s * 0.44, (SEAT - 0.05) / 2, -0.02]); });
      mesh(scene, gBox(0.84, 0.05, 0.04), M.plate, [0, SEAT - 0.09, -0.02]);
      return function () {};
    }
    /* sitting tall, feet flat, palms on the thighs */
    function lap(o) { return extend({ g: LAP, fwd: [-0.12, -0.05, 1], pn: [0, -1, 0], flat: true, curl: 0.16, spread: 0.3, pole: [1, -0.5, -0.5] }, o || {}); }
    function sit(o) {
      return extend({ root: { p: [0, HIP, -0.02], r: [0, 0, 0] }, lumbar: [0, 0, 0], thorax: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], sh: [0, 0], arms: lap(),
        legs: { a: [0.13, 0.08, 0.42], yaw: 8, pole: [0.12, 0.5, 1] } }, o || {});
    }
    /* one repetition per line of text, so a loop shows them all */
    function full(o) { o.len = o.len || o.cues.length * (o.beats || o.tempo).reduce(function (a, b) { return a + (o.beats ? b[1] : b); }, 0); return def(o); }
    function pathOf(at, o) { o.at = at; o.k0 = at(0); o.k1 = at(1); return full(o); }
    /* a hand resting on something that moves: point, finger direction and palm direction in the frame of a body part */
    function on(F, p, fwd, pn, o) { return extend({ g: add(F.p, qrot(F.q, p)), fwd: qrot(F.q, fwd), pn: qrot(F.q, pn), flat: true, curl: 0.2, spread: 0.2 }, o || {}); }
    /* a palm on top of thigh n, at share f of its length, r = distance from the bone, out = to the outside */
    function onThigh(K, n, f, o) {
      o = o || {}; var s = n === "L" ? 1 : -1, H = K.J["hip" + n], t = norm(sub(K.J["knee" + n], H)), up = norm(perp([0, 1, 0], t));
      return extend({ g: add(add(H, mul(t, B.th * f)), add(mul(up, o.r == null ? 0.062 : o.r), [s * (o.out || 0), 0, 0])), fwd: norm(add(t, o.turn || [0, 0, 0])), pn: mul(up, -1), flat: true, curl: 0.14, spread: 0.25, pole: [o.side == null ? s : o.side, -0.4, -0.5] }, o.arm || {});
    }
    var SITV = { tq: [38, 12, 1], front: [0, 8, 1], side: [90, 5, 1], back: [180, 12, 1], top: [0, 70, 1], grip: [40, 26, 0.45, "gripL"], elbow: [30, 10, 0.5, "head"], spine: [100, 6, 0.62, "back"], feet: [30, 16, 0.5, "feet"] };
    var NAMES = { grip: "Hands", elbow: "Neck" };

    /* ── sitting too long ── */
    MOVES.seat_catcow = function () {
      return full({
        k0: sit({ root: { p: [0, HIP + 0.014, -0.02], r: [-17, 0, 0] }, lumbar: [22, 0, 0], thorax: [27, 0, 0], neck: [17, 0, 0], head: [13, 0, 0], sh: [0.035, 0.004], arms: lap({ g: [0.13, 0.575, 0.33] }) }),
        k1: sit({ root: { p: [0, HIP - 0.015, -0.02], r: [17, 0, 0] }, lumbar: [-16, 0, 0], thorax: [-15, 0, 0], neck: [-3, 0, 0], head: [-4, 0, 0], sh: [-0.03, -0.006], arms: lap({ g: [0.13, 0.575, 0.33] }) }),
        beats: [["move", 4, 0, 1, "Breathe in, open"], ["return", 4, 1, 0, "Breathe out, round"]], frame: { c: [0, 0.76, 0.08], r: 0.98 }, views: extend(SITV, { tq: [58, 10, 1] }), words: words({ go: ["Open", "Round"], p: "Moving", mv: " · moves", views: NAMES, key: '<u style="color:#30d158">Green arrow</u> breathe in and open · <u style="color:#ff9f0a">amber arrow</u> breathe out and round' }),
        cues: [
          { t: "Sit near the front of the bench, feet flat, hands on your knees", v: "tq", pins: ["gripL", "gripR"] },
          { t: "Breathe in: tip your pelvis forward and open your chest", v: "side", pins: ["chest"] },
          { t: "Breathe out: tuck your pelvis and round your back, chin down", v: "side", pins: ["back", "lowback"] },
          { t: "Pelvis first, then lower back, upper back and neck", v: "spine", pins: ["lowback", "back"] },
          { t: "Shoulders stay loose, away from your ears", v: "front", pins: ["shoulderL", "shoulderR"] },
          { t: "Slow and smooth, only as far as it feels good", v: "tq", pins: ["hips"] }],
        acts: ["Pelvis rocks about 35°", "The whole back opens and rounds", "One breath each way"], heat: { p: ["back", "lowback"], s: ["abs"], h: [] }, trail: [["chest"]], build: plainBench
      });
    };
    MOVES.seat_twist = function () {
      function at(u) {
        return sit({ lumbar: [0, 0, 7 * u], thorax: [-2, 0, 33 * u], neck: [0, 0, 13 * u], head: [0, 0, 17 * u],
          armR: { g: [0.165, 0.588, 0.235], fwd: [0.42, -0.12, 0.9], pn: [0.1, -1, 0], flat: true, curl: 0.2, spread: 0.2, pole: [-0.6, -0.8, 0.5] },
          armL: { g: [0.245, SEAT + 0.002, -0.145], fwd: [0.45, 0, -0.9], pn: [0, -1, 0], fz: [-0.45, 0, 0.9], flat: true, curl: 0.06, spread: 0.5, pole: [0.5, 0.1, -1] } });
      }
      return pathOf(at, {
        tempo: [2.5, 5, 2.5], frame: { c: [0, 0.78, 0.08], r: 0.98 }, views: extend(SITV, { grip: [60, 24, 0.5, "gripR"] }), words: words({ go: ["Turn left", "Turn back"], views: NAMES }),
        cues: [
          { t: "Sit tall. Right hand on your left thigh, left hand behind you", v: "tq", pins: ["gripL", "gripR"] },
          { t: "Breathe in and grow taller through the top of your head", v: "side", pins: ["head"] },
          { t: "Breathe out and turn your ribs to the left, the head follows last", v: "tq", pins: ["chest"] },
          { t: "Hips and knees stay facing forward, both sit bones heavy", v: "front", pins: ["kneeL", "kneeR"] },
          { t: "The hands only guide. Never pull yourself further round", v: "grip", pins: ["gripR"] },
          { t: "Hold, breathe slowly, come back and repeat on the other side", v: "tq", pins: ["back"] }],
        acts: ["Ribs turn about 40°", "Hips stay facing forward", "The head follows last"], heat: { p: ["back", "abs"], s: ["lowback"], h: [] }, trail: [["shoulderL", "shoulderR"]], build: plainBench
      });
    };
    MOVES.chest_clasp = function () {
      function pose(o) {
        function hand(s) { return { g: [s * -0.004, o.y + s * 0.006, o.z], fwd: [s * -0.10, o.f[1], o.f[2]], pn: [-s, 0, 0], flat: true, curl: 0.55, spread: 0, pole: o.pole ? [s * o.pole[0], o.pole[1], o.pole[2]] : [s, 0, -0.4] }; }
        return standing({ root: { p: [0, 0.945, 0], r: [o.lean, 0, 0] }, lumbar: [o.lum, 0, 0], thorax: [o.thx, 0, 0], neck: [o.neck, 0, 0], head: [0, 0, 0], sh: o.sh, armL: hand(1), armR: hand(-1) });
      }
      return full({
        k0: pose({ lean: 0, lum: 0, thx: 2, neck: 0, sh: [0, 0], y: 0.90, z: -0.185, f: [0, -0.96, 0.1] }), k1: pose({ lean: 1, lum: -2, thx: -11, neck: 5, sh: [-0.05, -0.012], y: 0.942, z: -0.412, f: [0, -0.8, -0.6] }),
        tempo: [2.5, 5, 2.5], frame: { c: [0, 1.08, -0.02], r: 1.16 }, views: { tq: [128, 12, 1], front: [0, 8, 1], side: [90, 5, 1], back: [180, 10, 1], grip: [150, 16, 0.36, "gripL"], elbow: [28, 8, 0.5, "chest"], spine: [90, 4, 0.6, "chest"], feet: [30, 14, 0.5, "feet"] }, words: words({ go: ["Down & back", "Let go"], views: { grip: "Hands", elbow: "Chest" } }),
        cues: [
          { t: "Stand tall, clasp your hands behind you (or hold a towel)", v: "tq", pins: ["gripL", "gripR"] },
          { t: "Roll your shoulders back and down, away from your ears", v: "back", pins: ["shoulderL", "shoulderR"] },
          { t: "Straighten your arms and slide the knuckles down and back", v: "side", pins: ["gripL"] },
          { t: "Lift your breastbone, the front of the shoulders opens", v: "elbow", pins: ["chest"] },
          { t: "Ribs stay down, don't arch your lower back or push your chin out", v: "side", pins: ["lowback", "head"] },
          { t: "Hold and breathe into your chest", v: "tq", pins: ["chest"] }],
        heat: { p: ["chest", "delts"], s: ["biceps"], h: ["back"] }, build: function () { return function () {}; }
      });
    };
    MOVES.blade_squeeze = function () {
      function arms(d) { return { dir: d, bend: [0, 0, 1], el: 92, pron: 90, curl: 0.45, spread: 0.1 }; }
      return full({
        k0: sit({ thorax: [3, 0, 0], sh: [0.03, 0.004], arms: arms([0.16, -1, 0.06]) }), k1: sit({ thorax: [-5, 0, 0], neck: [2, 0, 0], sh: [-0.06, -0.018], arms: arms([0.40, -1, -0.52]) }),
        beats: [["move", 1, 0, 1, "Squeeze"], ["hold", 5, 1, 1, "Hold"], ["return", 1.5, 1, 0, "Let go"], ["rest", 1.5, 0, 0, "Rest"]], frame: { c: [0, 0.80, 0.04], r: 0.98 }, views: extend(SITV, { tq: [150, 14, 1], back: [180, 8, 0.72], grip: [30, 20, 0.6, "hands"], elbow: [150, 16, 0.55, "elbowL"], spine: [172, 8, 0.55, "back"] }), words: words({ go: ["Back & down", "Let go"], p: "Working", s: "Stretching", mv: " · squeeze", stay: "HOLD · SQUEEZE", views: { grip: "Arms", elbow: "Elbows" } }),
        cues: [
          { t: "Sit tall, elbows bent at your sides, hands relaxed", v: "tq", pins: ["elbowL", "elbowR"] },
          { t: "Slide your shoulder blades back and down, into your back pockets", v: "spine", pins: ["back"] },
          { t: "Squeeze as if holding a pencil between them, about half strength", v: "back", pins: ["back"] },
          { t: "Shoulders stay low, neck long and relaxed", v: "elbow", pins: ["shoulderL", "shoulderR"] },
          { t: "Don't arch your lower back or push your chin forward", v: "side", pins: ["lowback", "head"] },
          { t: "Hold 5 seconds, keep breathing, then let go completely", v: "tq", pins: ["back"] }],
        heat: { p: ["back", "traps"], s: [], h: [] }, build: plainBench
      });
    };
    MOVES.seat_fig4 = function () {
      function at(u) {
        return sit({ root: { p: [0, HIP - 0.012 * u, -0.02], r: [mixn(3, 31, u), 0, 0] }, lumbar: [mixn(0, 4, u), 0, 0], thorax: [0, 0, 0], neck: [mixn(0, -9, u), 0, 0], head: [mixn(0, -4, u), 0, 0],
          legR: { a: [-0.12, 0.08, 0.42], yaw: 5, pole: [-0.05, 0.5, 1] }, legL: { a: [-0.175, 0.628, 0.335], fdir: [0.1, 0.18, 1], up: [1, 0.1, -0.1], pole: [1, 0.05, 0.35] },
          armR: { g: [-0.215, 0.665, 0.29], fwd: [0.12, -0.25, 1], pn: [0.25, -1, 0], flat: true, curl: 0.35, spread: 0.1, pole: [-1, 0, -0.5] }, armL: { g: [0.19, 0.668, 0.325], fwd: [0.25, -0.1, 1], pn: [0, -1, 0], flat: true, curl: 0.3, spread: 0.1, pole: [1, 0.1, -0.5] } });
      }
      return pathOf(at, {
        tempo: [2.5, 5, 2.5], frame: { c: [0, 0.74, 0.08], r: 0.98 }, views: extend(SITV, { tq: [32, 16, 1], side: [-90, 6, 1], grip: [10, 34, 0.68, "ankleL"], elbow: [30, 20, 0.72, "kneeL"], spine: [-95, 5, 0.75, "back"], feet: [-30, 14, 0.5, "ankleR"] }), words: words({ go: ["Lean forward", "Come up"], views: { grip: "Ankle", elbow: "Knee" } }),
        cues: [
          { t: "Rest your left ankle on your right thigh, just above the knee", v: "tq", pins: ["ankleL"] },
          { t: "Pull the toes of the top foot up, that protects the knee", v: "grip", pins: ["footL"] },
          { t: "Sit tall first and let the left knee sink out to the side", v: "elbow", pins: ["kneeL"] },
          { t: "Lean forward from the hips with a long, flat back", v: "side", pins: ["hips", "chest"] },
          { t: "Stop at a stretch deep in the left buttock, never at knee pain", v: "tq", pins: ["hipL"] },
          { t: "Hold, breathe, then change legs", v: "tq", pins: ["hips"] }],
        acts: ["Torso leans forward about 30°", "Bend at the hips, back stays long", "Toes of the top foot pulled up"], side: 1, heat: { p: ["glutes"], s: ["lowback"], h: [] }, trail: [["chest"]], build: plainBench
      });
    };
    MOVES.seat_ham = function () {
      function at(u) {
        var z = 0.055, p = sit({ root: { p: [0, HIP + 0.015, z], r: [mixn(4, 38, u), 0, 0] }, lumbar: [mixn(0, 3, u), 0, 0], neck: [mixn(0, -12, u), 0, 0], head: [mixn(0, -5, u), 0, 0],
          legL: { a: [0.12, 0.092, z + 0.743], fdir: [0.08, 0.92, 0.36], up: [0, 0.42, -0.9], pole: [0.05, 1, 0.3] }, legR: { a: [-0.14, 0.08, 0.44], yaw: 8, pole: [-0.12, 0.5, 1] } }), K = solve(p);
        p.armL = onThigh(K, "L", mixn(0.60, 0.92, u), { out: 0.004 }); p.armR = onThigh(K, "R", mixn(0.60, 0.84, u), { out: 0.004 });
        return p;
      }
      return pathOf(at, {
        tempo: [2.5, 5, 2.5], frame: { c: [0, 0.74, 0.24], r: 1.0 }, views: extend(SITV, { tq: [48, 12, 1], grip: [60, 24, 0.55, "gripL"], elbow: [70, 10, 0.6, "kneeL"], feet: [60, 10, 0.45, "footL"], spine: [90, 5, 0.85, "hips"] }), words: words({ go: ["Lean forward", "Come up"], views: { grip: "Hands", elbow: "Knee" } }),
        cues: [
          { t: "Sit on the front edge, left leg long, heel on the floor, toes up", v: "tq", pins: ["footL"] },
          { t: "The other foot stands flat under its knee", v: "front", pins: ["footR"] },
          { t: "Sit tall, then tip forward from the hips, chest leads", v: "side", pins: ["hips", "chest"] },
          { t: "Keep your back long. A round back takes the stretch away", v: "spine", pins: ["back", "lowback"] },
          { t: "Knee straight but not forced, hands rest on your thighs", v: "elbow", pins: ["kneeL"] },
          { t: "Hold a gentle pull behind the thigh, then change legs", v: "tq", pins: ["kneeL"] }],
        acts: ["Torso leans forward about 35°", "Bend at the hips, back stays long", "Knee almost straight"], side: 1, heat: { p: ["hams"], s: ["calves"], h: ["lowback"] }, trail: [["chest"]], build: plainBench
      });
    };
    MOVES.kneel_hip = function () {
      var KN = [-0.10, 0.062, -0.02];                                     // the right knee stays on this spot
      function at(u) {
        var a = mixn(-1, 12, u) * DEG, tuck = mixn(0, -8, u), H = add(KN, [0, B.th * Math.cos(a), B.th * Math.sin(a)]);
        var p = standing({ root: { p: add(H, [B.hipW, 0, 0]), r: [tuck, 0, 0] }, lumbar: [mixn(0, 5, u), 0, 0], thorax: [mixn(0, 2, u), 0, 0], neck: [mixn(0, 1, u), 0, 0], head: [0, 0, 0], sh: [0, 0],
          legR: { a: add(KN, [0, 0.013, -B.sh]), fdir: [0, -0.12, -1], up: [0, -1, 0.12], pole: [0, -0.4, 1] }, legL: { a: [0.12, 0.08, 0.46], yaw: 5, pole: [0.05, 0.6, 1] } }), K = solve(p);
        p.armL = onThigh(K, "L", 0.80, { out: 0.01 }); p.armR = onThigh(K, "L", 0.62, { out: -0.02, side: -1, r: 0.066, turn: [0.45, 0, 0] });
        return p;
      }
      return pathOf(at, {
        tempo: [2.5, 5, 2.5], frame: { c: [0, 0.72, 0.06], r: 0.98 }, views: { tq: [-52, 10, 1], front: [0, 8, 1], side: [-90, 4, 1], back: [180, 12, 1], top: [0, 70, 1], grip: [30, 24, 0.5, "gripL"], elbow: [-90, 5, 0.55, "hips"], spine: [-90, 4, 0.75, "lowback"], feet: [-60, 10, 0.5, "kneeR"] }, words: words({ go: ["Glide forward", "Back"], views: { grip: "Hands", elbow: "Hips", feet: "Knee" } }),
        cues: [
          { t: "Kneel on something soft, one foot in front, knees at about 90°", v: "tq", pins: ["kneeR"] },
          { t: "Stand tall over the back knee, hands on the front thigh", v: "side", pins: ["hips", "chest"] },
          { t: "Squeeze the buttock of the kneeling side, tuck your tailbone", v: "elbow", pins: ["hips"] },
          { t: "Keep that tuck and glide forward a few centimetres", v: "side", pins: ["hips"] },
          { t: "Don't arch your lower back to go further", v: "spine", pins: ["lowback"] },
          { t: "Feel it at the front of the back hip, hold, then change sides", v: "tq", pins: ["hipR"] }],
        acts: ["Hips glide forward about 10 cm", "Pelvis tucks under a little", "Upper body stays upright"], side: -1, heat: { p: ["quads"], s: [], h: ["glutes"] }, trail: [["hips"]], build: function (scene, M) { scene.add(floorMat(M, 0.62, 1.35, -0.02)); return function () {}; }
      });
    };
    MOVES.back_bend = function () {
      function at(u) {
        var p = standing({ root: { p: [0, 0.945 - 0.004 * u, 0.055 * u], r: [mixn(0, -7, u), 0, 0] }, lumbar: [mixn(0, -15, u), 0, 0], thorax: [mixn(0, -11, u), 0, 0], neck: [mixn(0, -4, u), 0, 0], head: [mixn(0, -3, u), 0, 0], sh: [mixn(-0.01, -0.035, u), 0],
          legs: { f: [0.12, 0], yaw: 9, pole: [0.1, 0, 1] } }), P = solve(p).pelvis;
        p.armL = on(P, [0.082, 0.095, -0.112], [-0.28, -0.95, -0.05], [0, 0.03, 1], { curl: 0.18, pole: [0.75, 0, -1] });
        p.armR = on(P, [-0.082, 0.095, -0.112], [0.28, -0.95, -0.05], [0, 0.03, 1], { curl: 0.18, pole: [-0.75, 0, -1] });
        return p;
      }
      return pathOf(at, {
        tempo: [2, 2, 2], frame: { c: [0, 1.04, 0], r: 1.14 }, views: { tq: [62, 10, 1], front: [0, 8, 1], side: [90, 4, 1], back: [180, 10, 1], grip: [160, 12, 0.45, "hips"], elbow: [90, 6, 0.55, "chest"], spine: [90, 4, 0.6, "lowback"], feet: [30, 12, 0.75, "kneeL"] }, words: words({ go: ["Bend back", "Come up"], move: "Bend back", ret: "Come up", views: { grip: "Hands", elbow: "Neck" } }),
        cues: [
          { t: "Stand up, feet hip-width, hands on the back of your hips", v: "tq", pins: ["gripL", "gripR"] },
          { t: "Look straight ahead and stand tall first", v: "side", pins: ["head"] },
          { t: "Bend backwards over your hands, hips move slightly forward", v: "side", pins: ["hips", "lowback"] },
          { t: "Knees stay straight, weight over the middle of the feet", v: "feet", pins: ["kneeL", "kneeR"] },
          { t: "Don't throw your head back, it moves with your chest", v: "elbow", pins: ["head"] },
          { t: "Pause 2 seconds, come up and repeat", v: "tq", pins: ["lowback"] }],
        heat: { p: ["abs"], s: ["chest"], h: ["glutes", "lowback"] }, trail: [["chest"]], build: function () { return function () {}; }
      });
    };

    /* ── headache: the neck and the head, shown close up ── */
    var FACE = { c: [0, 1.10, 0.02], r: 0.56 }, NECK = { traps: "Neck & upper traps", back: "Upper back" };
    var NECKV = { tq: [38, 8, 1], front: [0, 4, 1], side: [90, 3, 1], back: [180, 8, 1], top: [0, 72, 1], grip: [30, 10, 0.62, "head"], elbow: [70, 6, 0.55, "head"], spine: [140, 10, 0.75, "head"], feet: [30, 12, 1.55, "hips"] };
    function nwords(o) { return words(extend({ names: NECK }, o || {})); }
    MOVES.chin_tuck = function () {
      return full({
        k0: sit({ thorax: [5, 0, 0], neck: [24, 0, 0], head: [-27, 0, 0], sh: [0.012, 0.004] }), k1: sit({ thorax: [-2, 0, 0], neck: [-9, 0, 0], head: [13, 0, 0], sh: [-0.012, -0.004] }),
        beats: [["move", 1, 0, 1, "Slide back"], ["hold", 5, 1, 1, "Hold"], ["return", 1.5, 1, 0, "Let go"], ["rest", 1.5, 0, 0, "Rest"]], frame: FACE, views: extend(NECKV, { tq: [66, 6, 1], grip: [90, 3, 0.6, "head"], elbow: [90, 3, 0.8, "head"], spine: [120, 6, 0.8, "head"] }),
        words: nwords({ go: ["Slide back", "Let go"], p: "Working", mv: " · works", s: "Stretching", stay: "HOLD · BREATHE", names: { traps: "Back of the neck", back: "Upper back" }, views: { grip: "Face", elbow: "Neck", feet: "Whole body" } }),
        acts: ["Head slides back 4–5 cm", "Chin drops a little", "Eyes stay level"],
        cues: [
          { t: "Sit tall and look straight ahead", v: "tq", pins: ["head"] },
          { t: "Slide your whole head straight back, as if making a double chin", v: "side", pins: ["head"] },
          { t: "The chin moves back and slightly down. Don't look up or down", v: "grip", pins: [] },
          { t: "Feel it at the base of your skull and along the back of the neck", v: "spine", pins: ["head"] },
          { t: "Shoulders and jaw stay relaxed", v: "front", pins: ["shoulderL", "shoulderR"] },
          { t: "Hold 5 seconds, let go and repeat", v: "tq", pins: [] }],
        heat: { p: ["traps"], s: [], h: [] }, trail: [["head"]], build: plainBench
      });
    };
    /* the hand that lies on the head travels with it. p, f, n: palm centre, fingers and palm direction in the head's own frame */
    function handOnHead(p, K, side, o) { p["arm" + side] = on(K.head, o.p, o.f, o.n, { curl: o.curl == null ? 0.3 : o.curl, spread: 0.12, pole: o.pole }); return p; }
    MOVES.neck_side = function () {
      function at(u) {
        var p = sit({ thorax: [-1, 0, 0], neck: [0, 21 * u, 0], head: [2 * u, 17 * u, 0], shL: [0, -0.008 * u], shR: [0, 0.012],
          armL: { g: [0.275, SEAT + 0.002, -0.02], fwd: [0.35, 0, 0.94], pn: [0, -1, 0], fz: [-0.35, 0, -0.94], flat: true, curl: 0.06, spread: 0.4, pole: [1, 0, -0.6] } }), K = solve(p);
        return handOnHead(p, K, "R", { p: [0.012, 0.212, 0.012], f: [0.93, -0.36, -0.05], n: [-0.36, -0.93, 0], curl: 0.3, pole: [-1, 0.35, 0.1] });
      }
      return pathOf(at, {
        tempo: [2.5, 5, 2.5], frame: { c: [0, 1.06, 0.02], r: 0.62 }, views: extend(NECKV, { tq: [16, 8, 1], grip: [24, 14, 0.62, "head"], elbow: [8, 6, 0.8, "chest"], spine: [180, 10, 0.9, "head"], feet: [30, 12, 1.5, "hips"] }), words: nwords({ go: ["Ear to shoulder", "Come up"], views: { grip: "Hand", elbow: "Shoulder", spine: "Neck", feet: "Whole body" } }),
        acts: ["Ear moves about 35° toward the shoulder", "Nose stays forward", "Left shoulder stays low"],
        cues: [
          { t: "Sit tall, left hand on the bench. It keeps the shoulder down", v: "tq", pins: ["gripL"] },
          { t: "Let your right ear sink toward your right shoulder", v: "front", pins: ["head"] },
          { t: "Keep your nose pointing forward, don't turn or drop the chin", v: "tq", pins: ["head"] },
          { t: "Rest your right hand on your head. Don't pull", v: "grip", pins: ["gripR"] },
          { t: "Feel it from the left side of the neck down to the shoulder", v: "elbow", pins: ["shoulderL"] },
          { t: "Hold, breathe, come up slowly and change sides", v: "tq", pins: [] }],
        side: 1, heat: { p: ["traps"], s: [], h: [] }, trail: [["head"]], build: plainBench
      });
    };
    MOVES.neck_levator = function () {
      function at(u) {
        var p = sit({ thorax: [mixn(-1, 2, u), 0, 0], neck: [23 * u, 6 * u, -22 * u], head: [14 * u, 3 * u, -20 * u], shL: [0, -0.008 * u], shR: [0.01, 0.012],
          armL: { g: [0.275, SEAT + 0.002, -0.02], fwd: [0.35, 0, 0.94], pn: [0, -1, 0], fz: [-0.35, 0, -0.94], flat: true, curl: 0.06, spread: 0.4, pole: [1, 0, -0.6] } }), K = solve(p);
        return handOnHead(p, K, "R", { p: [-0.006, 0.170, -0.062], f: [0.90, -0.34, -0.28], n: [-0.12, -0.62, 0.78], curl: 0.36, pole: [-0.8, 0.5, 0.6] });
      }
      return pathOf(at, {
        tempo: [2.5, 5, 2.5], frame: { c: [0, 1.06, 0.02], r: 0.62 }, views: extend(NECKV, { tq: [-32, 8, 1], grip: [-60, 18, 0.62, "head"], elbow: [150, 14, 0.7, "head"], spine: [160, 12, 0.85, "head"], side: [-90, 4, 1], feet: [30, 12, 1.5, "hips"] }), words: nwords({ go: ["Nose to armpit", "Come up"], names: { traps: "Back of the neck", back: "Shoulder blade" }, views: { grip: "Hand", elbow: "Neck", spine: "Rear close", feet: "Whole body" } }),
        acts: ["Head turns about 40°", "Nose drops toward the armpit", "Left shoulder stays low"],
        cues: [
          { t: "Sit tall, left hand on the bench", v: "front", pins: ["gripL"] },
          { t: "Turn your head halfway to the right", v: "tq", pins: ["head"] },
          { t: "Drop your nose toward your right armpit", v: "tq", pins: ["head"] },
          { t: "Rest your right hand on the back of your head. Don't pull", v: "grip", pins: ["gripR"] },
          { t: "Feel it at the back left of the neck, down to the shoulder blade", v: "spine", pins: ["shoulderL"] },
          { t: "Hold, breathe, come up slowly and change sides", v: "tq", pins: [] }],
        side: 1, heat: { p: ["traps"], s: ["back"], h: [] }, trail: [["head"]], build: plainBench
      });
    };
    MOVES.neck_turn = function () {
      function at(u) { var a = mixn(-1, 1, u); return sit({ thorax: [-2, 0, 0], neck: [-2, 0, 32 * a], head: [4, 0, 31 * a] }); }
      return pathOf(at, {
        beats: [["move", 4, 0, 1, "Turn left"], ["return", 4, 1, 0, "Turn right"]], frame: FACE, views: extend(NECKV, { tq: [0, 10, 1], grip: [0, 4, 0.62, "head"], elbow: [150, 10, 0.7, "head"], spine: [180, 10, 0.85, "head"] }), words: nwords({ p: "Moving", mv: " · turns", names: { traps: "Neck", back: "Upper back" }, views: { grip: "Face", elbow: "Neck", spine: "Rear close", feet: "Whole body" } }),
        acts: ["Head turns about 60° to each side", "Chin stays level"],
        cues: [
          { t: "Sit tall and draw your chin gently back", v: "tq", pins: ["head"] },
          { t: "Turn slowly to one side, as if looking over your shoulder", v: "side", pins: [] },
          { t: "Keep the chin level, don't tilt your head", v: "front", pins: ["head"] },
          { t: "Shoulders stay still and low", v: "tq", pins: ["shoulderL", "shoulderR"] },
          { t: "Stop where it gets tight, breathe out, turn to the other side", v: "elbow", pins: [] },
          { t: "Slow means about 4 seconds each way. Stop if you feel dizzy", v: "tq", pins: [] }],
        heat: { p: ["traps"], s: [], h: [] }, trail: [["head"]], build: plainBench
      });
    };
    MOVES.shoulder_roll = function () {
      /* one full circle: forward, up, back, down. u runs once round */
      function at(u) { var a = u * 2 * Math.PI, f = 0.036 * Math.cos(a), y = 0.004 + 0.036 * Math.sin(a); return sit({ thorax: [2.5 * Math.cos(a), 0, 0], sh: [f, y] }); }
      return pathOf(at, {
        beats: [["roll", 4, 0, 1, "Roll back"]], frame: { c: [0, 1.02, 0.02], r: 0.66 }, views: extend(NECKV, { tq: [58, 8, 1], grip: [90, 4, 0.7, "shoulderL"], elbow: [30, 8, 0.75, "shoulderL"], spine: [170, 12, 0.85, "back"], feet: [30, 12, 1.4, "hips"] }), words: nwords({ p: "Moving", mv: " · moves", views: { grip: "Shoulder", elbow: "Collarbone", spine: "Rear close", feet: "Whole body" }, key: '<u style="color:#30d158">Green arrow</u> shows the way round: up, back, down · dashed line = the circle' }),
        acts: ["Shoulders circle about 7 cm", "Up, back and down"],
        cues: [
          { t: "Sit or stand tall, arms heavy", v: "tq", pins: ["shoulderL"] },
          { t: "Lift both shoulders toward your ears", v: "front", pins: ["shoulderL", "shoulderR"] },
          { t: "Roll them back, the shoulder blades come together", v: "spine", pins: ["back"] },
          { t: "Let them slide all the way down", v: "grip", pins: ["shoulderL"] },
          { t: "Make the circles big and slow, breathe in up and out down", v: "tq", pins: [] },
          { t: "Head still, jaw loose", v: "side", pins: ["head"] }],
        heat: { p: ["traps"], s: [], h: [] }, trail: [["shoulderL", "shoulderR"]], build: plainBench
      });
    };
    MOVES.skull_rub = function () {
      function at(u) {
        var a = u * 2 * Math.PI, dx = 0.007 * Math.cos(a), dy = 0.007 * Math.sin(a), p = sit({ thorax: [-2, 0, 0], neck: [7, 0, 0], head: [6, 0, 0], sh: [-0.005, 0.03] }), K = solve(p);
        [["L", 1], ["R", -1]].forEach(function (q) { var s = q[1]; handOnHead(p, K, q[0], { p: [s * (0.092 + dx), 0.063 + dy, -0.030], f: [0, 0.96, -0.25], n: [s * -0.75, 0.15, 0.64], curl: 0.3, pole: [s, 0.25, 0.25] }); });
        return p;
      }
      return pathOf(at, {
        beats: [["roll", 4, 0, 2, "Small circles"]], frame: { c: [0, 1.10, 0], r: 0.60 }, views: extend(NECKV, { tq: [145, 10, 1], grip: [180, 4, 0.5, "head"], elbow: [140, 8, 0.6, "head"], spine: [180, 10, 0.9, "head"], feet: [30, 12, 1.5, "hips"] }), words: nwords({ p: "Massaging", mv: " · massage", names: { traps: "Skull base" }, views: { grip: "Thumbs", elbow: "Neck", spine: "Rear close", feet: "Whole body" }, key: "Small circles, about one per second" }),
        acts: ["Small thumb circles", "Firm but comfortable"],
        cues: [
          { t: "Rest your fingers on the back of your head, elbows wide", v: "tq", pins: ["elbowL", "elbowR"] },
          { t: "Your thumbs find the two hollows just under the skull", v: "grip", pins: [] },
          { t: "Press gently up into the hollows and make small, slow circles", v: "grip", pins: [] },
          { t: "Firm but never painful. Stop if it makes the headache worse", v: "elbow", pins: [] },
          { t: "Move the thumbs a little outward, then back to the middle", v: "spine", pins: [] },
          { t: "Shoulders down, breathe slowly for a minute", v: "front", pins: ["shoulderL", "shoulderR"] }],
        heat: { p: ["traps"], s: [], h: [] }, trail: [], build: plainBench
      });
    };
    MOVES.temple_rub = function () {
      /* u 0–2: eight circles on the temples, then a slide down; u 2–4: eight on the jaw muscles, then back up */
      function at(u) {
        var a = u * 4 * Math.PI, k = u < 2 ? ease(clamp((u - 1.8) / 0.2, 0, 1)) : 1 - ease(clamp((u - 3.8) / 0.2, 0, 1)), dy = 0.007 * Math.sin(a), dz = 0.007 * Math.cos(a), p = sit({ thorax: [3, 0, 0], neck: [5, 0, 0], head: [6, 0, 0], sh: [0.03, 0.005] }), K = solve(p);
        [["L", 1], ["R", -1]].forEach(function (q) { var s = q[1]; handOnHead(p, K, q[0], { p: [s * 0.078, mixn(0.078, -0.022, k) + dy, mixn(0.082, 0.108, k) + dz], f: [s * -0.10, mixn(0.90, 0.72, k), mixn(-0.42, -0.68, k)], n: [s * -1, -0.08, 0.06], curl: 0.1, pole: [s * 0.55, -1, 0.35] }); });
        return p;
      }
      return pathOf(at, {
        beats: [["roll", 4, 0, 1, "Temples"], ["roll", 4, 1, 2, "Temples"], ["roll", 4, 2, 3, "Jaw muscles"], ["roll", 4, 3, 4, "Jaw muscles"]], lines: 1, len: 32,
        frame: { c: [0, 1.10, 0.04], r: 0.58 }, views: extend(NECKV, { tq: [34, 8, 1], grip: [40, 8, 0.6, "head"], elbow: [20, 6, 0.6, "head"], spine: [90, 4, 0.8, "head"], feet: [30, 12, 1.5, "hips"] }), words: nwords({ views: { grip: "Fingers", elbow: "Face", spine: "Side close", feet: "Whole body" }, key: "Small circles, about two seconds each" }),
        acts: ["Small circles with the fingertips", "Light pressure", "Teeth apart"],
        cues: [
          { t: "Put two or three fingertips on each temple", v: "tq", pins: [] },
          { t: "Make small, slow circles with light pressure, shoulders down", v: "grip", pins: [] },
          { t: "Slide down to the jaw muscles in front of your ears", v: "tq", pins: [] },
          { t: "Let your jaw hang loose, teeth apart, and breathe out slowly", v: "elbow", pins: [] }],
        heat: { p: [], s: [], h: [] }, trail: [], build: plainBench
      });
    };

    /* ── breathing: the belly and the ribs fill with the breath (def.air), the phases are the real seconds ── */
    var AIRV = { tq: [40, 8, 1], front: [0, 6, 1], side: [90, 4, 1], back: [180, 10, 1], top: [0, 70, 1], grip: [50, 12, 0.6, "belly"], elbow: [30, 4, 0.42, "head"], spine: [90, 4, 0.55, "belly"], feet: [30, 14, 0.5, "feet"] };
    function awords(o) {
      return extend({ p: "Fills first", s: "Fills after", h: "Relaxed", mv: " · fills", as: " · widen", hd: " · relaxed", names: { abs: "Belly", chest: "Ribs", traps: "Neck & shoulders" }, views: { grip: "Belly", elbow: "Face", spine: "Side close", feet: "" },
        key: '<u style="color:#30d158">Green arrow</u> breathe in · <u style="color:#ff9f0a">amber arrow</u> breathe out · <u style="color:#1f8fff">blue</u> hold, no strain' }, o || {});
    }
    function breath(at, o) {
      var t = o.beats.reduce(function (a, b) { return a + b[1]; }, 0);
      o.lines = 1; o.len = t * Math.max(1, Math.round(30 / t)); o.views = extend(AIRV, o.views || {}); o.words = awords(o.words); o.heat = o.heat || { p: ["abs"], s: ["chest"], h: [] };
      o.cues = o.beats.map(function (b, i) { return { t: o.say[i], v: "tq", pins: [] }; });
      return pathOf(at, o);
    }
    /* how far the surface of belly or ribs comes forward at lung volume u (z = where it lies with empty lungs) */
    function swell(share, z, u) { return share * u * (z + AIR.back); }
    function palmsUp(o) { return extend({ g: [0.150, 0.642, 0.25], fwd: [-0.10, -0.02, 1], pn: [0.12, 1, 0], flat: true, curl: 0.38, spread: 0.1, pole: [1, -0.6, -0.4] }, o || {}); }

    MOVES.belly_breath = function () {
      var A = { belly: 1.25, chest: 0.25 }, Y = 0.146;
      function at(u) {
        var p = { root: { p: [0, Y, 0.02], r: [-90, 0, 0] }, lumbar: [2, 0, 0], thorax: [0, 0, 0], neck: [6, 0, 0], head: [2, 0, 0], sh: [-0.005, 0], arms: lap(), legs: { a: [0.115, 0.092, 0.40], fdir: [0.12, 0, 1], up: [0, 1, 0], pole: [0.12, 1, 0.2] } }, K = solve(p);
        p.armL = on(K.abdomen, [0.030, 0.052, 0.106 + swell(AIR.belly * A.belly, 0.12, u)], [-0.96, 0.10, -0.16], [-0.06, 0, -1], { curl: 0.16, pole: [1, -0.9, 0.25] });
        p.armR = on(K.thorax, [-0.030, 0.150, 0.106 + swell(AIR.chest * A.chest, 0.12, u)], [0.93, 0.26, -0.10], [0.04, 0, -1], { curl: 0.16, pole: [-1, -0.9, 0.2] });
        return p;
      }
      return breath(at, {
        air: A, beats: [["move", 4, 0, 1, "In", "nose"], ["return", 6, 1, 0, "Out", "mouth"]], say: ["Breathe in through your nose, the belly rises", "Breathe out through soft, pursed lips, the belly sinks"],
        frame: { c: [0, 0.27, -0.06], r: 0.86 }, views: { tq: [58, 18, 1], side: [90, 5, 1], front: [20, 30, 1], back: [180, 24, 1], grip: [70, 24, 0.55, "belly"], spine: [90, 6, 0.6, "belly"], elbow: [120, 20, 0.5, "head"] },
        acts: ["Lower hand rises", "Upper hand stays still", "6 breaths a minute"], heat: { p: ["abs"], s: [], h: [] }, words: { p: "Rises and sinks", mv: " · rises" },
        build: function (scene, M) { scene.add(floorMat(M, 0.72, 1.86, -0.12)); mesh(scene, gPad(0.42, 0.052, 0.30, 0.022), M.pillow, [0, 0.040, -0.76]); return function () {}; }
      });
    };
    MOVES.even_breath = function () {
      var A = { belly: 0.9, chest: 0.8 };
      function at(u) { return sit({ lumbar: [-1, 0, 0], thorax: [mixn(1, -2, u), 0, 0], sh: [0, 0.004 * u] }); }
      return breath(at, {
        air: A, beats: [["move", 5, 0, 1, "In", "nose"], ["return", 5, 1, 0, "Out", "mouth"]], say: ["Breathe in for 5: belly first, then the ribs", "Breathe out for 5: let it flow, don't push"],
        frame: { c: [0, 0.74, 0.08], r: 0.98 }, acts: ["In and out are equally long", "6 breaths a minute"], build: plainBench
      });
    };
    MOVES.box_breath = function () {
      var A = { belly: 0.9, chest: 0.9 };
      function at(u) { return sit({ lumbar: [-1, 0, 0], thorax: [mixn(1, -2, u), 0, 0], sh: [0, 0.004 * u], arms: palmsUp() }); }
      return breath(at, {
        air: A, beats: [["move", 4, 0, 1, "In", "nose"], ["hold", 4, 1, 1, "Hold"], ["return", 4, 1, 0, "Out", "mouth"], ["rest", 4, 0, 0, "Hold"]], say: ["Breathe in through your nose for 4", "Hold for 4, throat and shoulders soft", "Breathe out for 4", "Hold empty for 4, stay relaxed"],
        frame: { c: [0, 0.74, 0.08], r: 0.98 }, views: { tq: [-36, 8, 1] }, acts: ["Four equal sides of a box", "One round = 16 seconds"], build: plainBench
      });
    };
    MOVES.breath_478 = function () {
      var A = { belly: 1.15, chest: 0.6 }, Y = 0.146;
      function at(u) {
        return { root: { p: [0, Y, 0.06], r: [-90, 0, 0] }, lumbar: [1, 0, 0], thorax: [0, 0, 0], neck: [6, 0, 0], head: [2, 0, 0], sh: [-0.006, 0],
          arms: { g: [0.36, 0.066, -0.075], fwd: [0.18, 0, 1], pn: [0, 1, 0], flat: true, curl: 0.42, spread: 0.1, pole: [1, 0.15, -0.1] }, legs: { a: [0.125, 0.100, 0.918], fdir: [0.32, 0.92, 0.22], up: [0, 0.22, -0.95], pole: [0.25, 1, 0] } };
      }
      return breath(at, {
        air: A, beats: [["move", 4, 0, 1, "In", "nose"], ["hold", 7, 1, 1, "Hold"], ["return", 8, 1, 0, "Out", "mouth"]], say: ["Breathe in quietly through your nose for 4", "Hold gently for 7", "Breathe out through your mouth for 8, with a soft whoosh"],
        frame: { c: [0, 0.22, 0.05], r: 1.06 }, views: { tq: [60, 20, 1], side: [90, 6, 1], front: [16, 34, 1], back: [180, 30, 1], grip: [70, 24, 0.5, "belly"], spine: [90, 6, 0.55, "belly"], elbow: [120, 20, 0.42, "head"] }, acts: ["Long breath out calms you", "One round = 19 seconds"],
        build: function (scene, M) { scene.add(floorMat(M, 0.94, 2.06, 0.12)); mesh(scene, gPad(0.42, 0.052, 0.30, 0.022), M.pillow, [0, 0.040, -0.72]); return function () {}; }
      });
    };
    MOVES.sigh_breath = function () {
      var A = { belly: 0.8, chest: 1.15 };
      function at(u) { return standing({ lumbar: [mixn(1, -1, u), 0, 0], thorax: [mixn(5, -5, u), 0, 0], neck: [mixn(3, 0, u), 0, 0], head: [mixn(2, -2, u), 0, 0], sh: [mixn(0.022, -0.012, u), mixn(-0.008, 0.016, u)] }); }
      return breath(at, {
        air: A, beats: [["move", 2, 0, 0.72, "In", "nose"], ["move", 1, 0.72, 1, "Sip in", "nose"], ["return", 6, 1, 0, "Out", "mouth"], ["rest", 1, 0, 0, "Rest"]], say: ["Breathe in deeply through your nose", "One more short sip on top, until the lungs are full", "Long, slow sigh out through your mouth, shoulders drop", "Pause a moment, then the next one"],
        frame: { c: [0, 1.02, 0.02], r: 1.06 }, acts: ["Two breaths in, one long breath out", "The breath out is twice as long"], build: function () { return function () {}; }
      });
    };
    MOVES.pursed_breath = function () {
      var A = { belly: 1.0, chest: 0.6 };
      function at(u) {
        var p = sit({ root: { p: [0, HIP - 0.014, 0.0], r: [24, 0, 0] }, lumbar: [mixn(9, 6, u), 0, 0], thorax: [mixn(8, 4, u), 0, 0], neck: [-8, 0, 0], head: [-14, 0, 0], sh: [0.012, 0.006], legs: { a: [0.17, 0.08, 0.42], yaw: 12, pole: [0.2, 0.5, 1] } }), K = solve(p);
        p.arms = undefined; ["L", "R"].forEach(function (n) { var s = n === "L" ? 1 : -1; p["arm" + n] = onThigh(K, n, 0.86, { out: 0.012, r: 0.064, turn: [s * -0.25, 0, 0], arm: { curl: 0.24, pole: [s, -0.7, -0.2] } }); });
        return p;
      }
      return breath(at, {
        air: A, beats: [["move", 2, 0, 1, "In", "nose"], ["return", 4, 1, 0, "Out", "pursed lips"]], say: ["Breathe in through your nose for 2, mouth closed", "Breathe out for 4 through pursed lips, as if cooling hot soup"],
        frame: { c: [0, 0.70, 0.12], r: 0.94 }, views: { tq: [62, 6, 1], elbow: [70, 2, 0.45, "head"] }, acts: ["Out takes twice as long as in", "Leaning forward frees the belly"], heat: { p: ["abs"], s: ["chest"], h: [] }, build: plainBench
      });
    };
  })();
  /* ───────── running ─────────
     One cycle is two steps. The figure stays in place and the ground moves back under it, so that a standing foot is fixed to the ground.
     On the ground the leg follows the foot; in the air thigh, knee and ankle follow measured curves (contact times: Patoz 2022, joint angles: Quan 2021, Roggio 2022). */
  (function () {
    /* a smooth curve (cubic spline) through [x, y] points; s0, s1: its slope at the two ends */
    function curve(p, s0, s1) {
      var n = p.length - 1, h = [], a = [0], b = [1], c = [0], d = [s0], m = [], i, w;
      for (i = 0; i < n; i++) h[i] = p[i + 1][0] - p[i][0];
      for (i = 1; i < n; i++) { a[i] = h[i]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i - 1]; d[i] = 3 * (h[i] * (p[i][1] - p[i - 1][1]) / h[i - 1] + h[i - 1] * (p[i + 1][1] - p[i][1]) / h[i]); }
      a[n] = 0; b[n] = 1; c[n] = 0; d[n] = s1;
      for (i = 1; i <= n; i++) { w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
      m[n] = d[n] / b[n]; for (i = n - 1; i >= 0; i--) m[i] = (d[i] - c[i] * m[i + 1]) / b[i];
      return function (x) {
        var k = 0, t, t2, t3; x = clamp(x, p[0][0], p[n][0]); while (k < n - 1 && x > p[k + 1][0]) k++;
        t = (x - p[k][0]) / h[k]; t2 = t * t; t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * p[k][1] + (t3 - 2 * t2 + t) * h[k] * m[k] + (3 * t2 - 2 * t3) * p[k + 1][1] + (t3 - t2) * h[k] * m[k + 1];
      };
    }
    function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    var TAU = 2 * Math.PI, BEND = 48;                                // BEND: how far the toes bend at push-off before the foot rolls on over their tips
    /* o.v speed in m/s · T seconds per cycle · d share of the cycle one foot is on the ground · H height of the hips, A half their travel up and down, low: when in the stance they are lowest
       o.z how far in front of the hip the ankle lands · x how far beside the middle · slope of the ground in degrees · y height of the ground at the middle
       o.heel: lift of the heel over the stance, as [share, degrees], end slopes h0, h1 (below 0 the foot rolls over the heel) · th, kn, an: thigh, knee and ankle in the air between push-off and landing
       o.lean, yaw, drop: trunk, turn and tilt of the pelvis · arm: [middle, swing, elbow, how much more it bends in front] */
    function gait(o) {
      var L1 = B.th, L2 = B.sh, sl = (o.slope || 0) * DEG, cs = Math.cos(sl), sn = Math.sin(sl), y0 = o.y == null ? 0.02 : o.y, w = 1 - o.d, e = 1e-3, wide = o.x == null ? 0.05 : o.x;
      var heel = curve(o.heel, o.h0 || 0, o.h1 || 0), turn = o.turn == null ? 1 : o.turn;
      function frac(x) { return x - Math.floor(x); }
      function pelvis(f) {
        return { p: [(o.sway || 0.012) * Math.sin(TAU * f), y0 + o.H - o.A * Math.cos(2 * TAU * (f - o.d * (o.low || 0.5))), 0], r: [o.lean, -o.yaw * Math.cos(TAU * f), o.drop * Math.sin(TAU * (f + 0.03))] };
      }
      function hip(f) { var P = pelvis(f); return add(P.p, qrot(qeuler(P.r[0] * DEG, P.r[1] * DEG, P.r[2] * DEG), [B.hipW, 0, 0])); }      // of the left leg
      /* the standing foot: its ankle [height, forward] along the ground, the lift of the heel, the bend of the toes */
      function foot(s) {
        var g = heel(s), p = g * DEG, c = Math.cos(p), q = Math.sin(p), z = o.z - o.v * o.T * o.d * s, t, r;
        if (g < 0) return [0.08 * c - 0.06 * q, z - 0.06 + 0.08 * q + 0.06 * c, g, 0];
        t = g < 0.6 * BEND ? g : BEND * (1 - 0.4 * Math.exp(1.5 - g / (0.4 * BEND))); r = (g - t) * DEG;
        return [0.028 * Math.cos(r) + 0.07 * Math.sin(r) + 0.052 * c + 0.118 * q, z + 0.188 - 0.07 * Math.cos(r) + 0.028 * Math.sin(r) + 0.052 * q - 0.118 * c, g, t];
      }
      function stand(f) {
        var k = foot(f / o.d), h = hip(f), a = [wide, y0 + k[0] * cs + k[1] * sn, k[1] * cs - k[0] * sn], dy = a[1] - h[1], dz = a[2] - h[2], L = Math.min(Math.sqrt(dy * dy + dz * dz), (L1 + L2) * 0.9995);
        var kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - L * L) / (2 * L1 * L2), -1, 1)), th = Math.atan2(dz, -dy) + Math.acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1));
        return { a: a, pitch: k[2] - (o.slope || 0), toe: k[3], th: th / DEG, kn: kn / DEG };
      }
      /* the curves in the air start and end with the angles, and the speed, of the leg on the ground */
      var up = stand(o.d - 1e-6), up1 = stand(o.d - e), dn = stand(0), dn1 = stand(e);
      function an(q) { return q.pitch + q.th - q.kn; }
      function air(key, f) { return curve([[0, f(up)]].concat(o[key], [[1, f(dn)]]), (f(up) - f(up1)) / e * w, (f(dn1) - f(dn)) / e * w); }
      var TH = air("th", function (q) { return q.th; }), KN = air("kn", function (q) { return q.kn; }), AN = air("an", an);
      function leg(f) {
        f = frac(f); if (f < o.d) return stand(f);
        var s = (f - o.d) / w, th = TH(s), kn = KN(s), h = hip(f), x = th * DEG, y = (th - kn) * DEG, q = Math.sin(Math.PI * s);
        return { a: [mixn(wide, h[0] - 0.015, q * q), h[1] - L1 * Math.cos(x) - L2 * Math.cos(y), h[2] + L1 * Math.sin(x) + L2 * Math.sin(y)], pitch: AN(s) - th + kn, toe: up.toe * (1 - smooth(s / (o.un || 0.2))) + dn.toe * smooth(s * 5 - 4), th: th, kn: kn };
      }
      function spec(q, s) {
        var p = q.pitch * DEG, m = (q.th - q.kn / 2) * DEG;             // the knee points forward, square to the line from hip to ankle
        return { a: [s * q.a[0], q.a[1], q.a[2]], fdir: [s * 0.06, -Math.sin(p), Math.cos(p)], up: [0, Math.cos(p), Math.sin(p)], pole: [0.02 * s, Math.sin(m), Math.cos(m)], toe: q.toe };
      }
      function arm(f) {
        var c = -Math.cos(TAU * (f - 0.02)), a = (o.arm[0] + o.arm[1] * c) * DEG, k = 0.5 + 0.5 * c;             // k: 0 = elbow behind the back, 1 = hand in front of the chest
        return { dir: [mixn(0.20, 0.13, k), -Math.cos(a), Math.sin(a)], bend: [mixn(-0.05, -0.36, k), Math.sin(a), Math.cos(a)], el: o.arm[2] + o.arm[3] * c, pron: 90, curl: 0.5, spread: 0.1 };
      }
      function at(u) {
        var f = frac(u), P = pelvis(f), t = -P.r[1] * (1 + turn), n = -(P.r[1] + t);      // t: the chest turns against the pelvis, n: the head stays where it is
        return { root: P, lumbar: [0, -P.r[2] * 0.6, t * 0.5], thorax: [0, -P.r[2] * 0.4, t * 0.5], neck: [-o.lean * 0.5, 0, n * 0.5], head: [-o.lean * 0.3, 0, n * 0.5], sh: [0, 0],
          armL: arm(f), armR: arm(f + 0.5), legL: spec(leg(f), 1), legR: spec(leg(f + 0.5), -1) };
      }
      return { at: at, leg: leg, o: o, step: o.v * o.T };
    }
    /* the ground: a strip of running track. The white dashes at both sides move back as fast as the standing foot */
    var TRACK = null;
    function track(o) {
      return function (scene, M) {
        var g = new T.Group(), sl = (o.slope || 0) * DEG, y0 = o.y == null ? 0.02 : o.y, LEN = 2.7, GAP = 0.9, i, rows = [];
        if (!TRACK) TRACK = new T.MeshStandardMaterial({ color: 0xb4593f, roughness: 0.92 });
        scene.add(g); g.position.y = y0; g.rotation.x = -sl;
        mesh(g, gBox(1.16, 0.02, LEN), TRACK, [0, -0.0102, 0]);
        [1, -1].forEach(function (s) { for (i = 0; i < 4; i++) rows.push([mesh(g, gBox(0.045, 0.004, 1), M.sole, [s * 0.46, 0.0004, 0]), i]); });
        return function (K, u) {
          var run = u * o.v * o.T % GAP;
          rows.forEach(function (r) {
            var a = -LEN / 2 + r[1] * GAP - run, b = a + 0.45; a = clamp(a, -LEN / 2, LEN / 2); b = clamp(b, -LEN / 2, LEN / 2);
            r[0].visible = b - a > 0.01; r[0].position.z = (a + b) / 2; r[0].scale.z = Math.max(0.01, b - a);
          });
          K.J.low = [0, y0 + 0.24, -0.06];                              // a fixed point for the camera that watches the feet
        };
      };
    }
    /* a treadmill: the lines on its belt move back as fast as the standing foot */
    function mill(o) {
      return function (scene, M) {
        var g = new T.Group(), GAP = 0.5, Z0 = -0.94, Z1 = 0.62, i, rows = [], m = (Z0 + Z1) / 2;
        scene.add(g); g.position.y = o.y; g.rotation.x = -(o.slope || 0) * DEG;
        mesh(g, gBox(0.50, 0.02, Z1 - Z0), M.rubber, [0, -0.0102, m]);
        for (i = 0; i < 4; i++) rows.push(mesh(g, gBox(0.44, 0.003, 0.018), M.stack, [0, 0.0006, 0]));
        [1, -1].forEach(function (s) {
          mesh(g, gPad(0.09, 0.10, Z1 - Z0 + 0.06, 0.02), M.frame, [s * 0.30, -0.04, m]);
          aim(stick(g, 0.026, M.frame), [s * 0.34, -0.04, 0.82], [s * 0.34, 0.98, 0.72]); aim(stick(g, 0.018, M.pad), [s * 0.34, 0.86, 0.735], [s * 0.34, 0.84, 0.44]);
        });
        mesh(g, gPad(0.68, 0.15, 0.36, 0.04), M.stack, [0, -0.01, 0.82]); mesh(g, gPad(0.68, 0.05, 0.24, 0.02), M.plate, [0, 1.02, 0.74], null, [-0.95, 0, 0]);
        aim(stick(g, 0.03, M.frame), [-0.3, -0.10, -0.80], [0.3, -0.10, -0.80]);
        return function (K, u) {
          var run = u * o.v * o.T % GAP;
          rows.forEach(function (r, k) { var z = Z1 - 0.02 - k * GAP - run; r.visible = z > Z0 + 0.02; r.position.z = z; });
          K.J.low = [0, o.y + 0.24, -0.06];
        };
      };
    }
    var RUNW = { p: "Working", s: "Also working", h: "Holding still", mv: " · works", as: " · works", hd: " · steady", names: { abs: "Core" },
      views: { grip: "Hands", elbow: "Arms", spine: "Posture" }, key: 'The dashed line is the path of one foot, seen from the runner · <u style="color:#30d158">green arrow</u> where it is going' };
    /* a demo that repeats a cycle of T seconds: a few cycles at real speed, then one in slow motion */
    function cycle(at, T, d) {
      var n = Math.round(3.6 / T);
      d.at = at; d.k0 = at(0); d.k1 = at(d.end); d.tempo = [1, 1, 1]; d.loop = 1;
      d.beats = [["roll", +(n * T).toFixed(2), 0, n, "Real speed"], ["roll", +(4 * T).toFixed(2), n, n + 1, "Slow motion"]];
      d.len = d.cues.length * (d.beats[0][1] + d.beats[1][1]); d.frame = d.frame || { c: [0, 0.93, -0.03], r: 1.22 }; d.trail = [["footL", "footR"]];
      d.views = extend({ tq: [52, 9, 1], front: [0, 6, 1], side: [90, 3, 1], back: [180, 10, 1], top: [0, 70, 1], grip: [38, 12, 0.5, "chest"], elbow: [72, 10, 0.62, "chest"], spine: [90, 3, 0.8, "belly"], feet: [84, 5, 0.52, "low"] }, d.views || {});
      d.words = extend(RUNW, d.words || {}); return def(d);
    }
    function runner(o, d) {
      var G = gait(o); d.end = o.d; d.gait = G; d.build = (o.belt ? mill : track)(o); d.heat = d.heat || { p: ["quads", "glutes", "hams", "calves"], s: [], h: ["abs"] };
      if (o.belt) d.frame = { c: [0, 1.02, 0.02], r: 1.3 };
      return cycle(G.at, o.T, d);
    }
    /* every pace: speed and steps first, then the leg on the ground (heel) and in the air (th, kn, an) */
    var WALK = { v: 1.6, T: 0.92, d: 0.60, H: 0.920, A: 0.013, z: 0.345, low: 0.05, yaw: 9, drop: 4, lean: 4, x: 0.062, sway: 0.018, turn: 0.8, un: 0.35, arm: [-9, 25, 78, 8],
      heel: [[0, -18], [0.07, -6], [0.14, 0], [0.35, 0], [0.56, 0], [0.7, 4.8], [0.8, 14.7], [0.9, 35], [1, 64]], h0: 210, h1: 300,
      th: [[0.35, 14], [0.7, 29]], kn: [[0.25, 62], [0.5, 50], [0.8, 14]], an: [[0.3, 3], [0.6, -3], [0.85, -3]] };
    var EASY = { v: 2.6, T: 0.71, d: 0.365, H: 0.908, A: 0.030, z: 0.172, low: 0.47, yaw: 6, drop: 3, lean: 7, arm: [-19, 29, 88, 8],
      heel: [[0, 0], [0.36, 0], [0.5, 4], [0.7, 18], [0.85, 33], [1, 54]], h1: 145,
      th: [[0.12, -20], [0.5, 11], [0.8, 35]], kn: [[0.12, 38], [0.45, 92], [0.72, 64]], an: [[0.12, 24], [0.5, 4], [0.8, -2]] };
    var TEMPO = { v: 3.3, T: 0.69, d: 0.335, H: 0.902, A: 0.032, z: 0.222, low: 0.47, yaw: 7, drop: 3.5, lean: 8, arm: [-18, 34, 90, 9],
      heel: [[0, 0], [0.38, 0], [0.5, 3.1], [0.7, 18], [0.85, 35.5], [1, 59.5]], h1: 176,
      th: [[0.12, -21], [0.5, 16], [0.8, 44]], kn: [[0.12, 40], [0.45, 101], [0.72, 74]], an: [[0.12, 24], [0.5, 4], [0.8, -3]] };
    var FAST = { v: 4.0, T: 0.665, d: 0.30, H: 0.898, A: 0.033, z: 0.25, low: 0.47, yaw: 8, drop: 4, lean: 8, arm: [-17, 40, 92, 10],
      heel: [[0, 0], [0.4, 0], [0.5, 2.1], [0.7, 15.1], [0.85, 32.5], [1, 57.9]], h1: 186,
      th: [[0.12, -22], [0.5, 20], [0.8, 52]], kn: [[0.12, 42], [0.45, 109], [0.72, 82]], an: [[0.12, 24], [0.5, 4], [0.8, -3]] };
    var STRIDE = { v: 5.0, T: 0.63, d: 0.26, H: 0.897, A: 0.031, z: 0.275, low: 0.47, yaw: 9, drop: 4, lean: 8, arm: [-16, 46, 92, 12],
      heel: [[0, 6], [0.2, 2], [0.4, 1], [0.5, 2.5], [0.7, 12], [0.85, 28], [1, 53.5]], h0: -30, h1: 186,
      th: [[0.12, -22], [0.5, 26], [0.8, 60]], kn: [[0.12, 44], [0.45, 117], [0.72, 90]], an: [[0.12, 24], [0.5, 4], [0.8, -3]] };
    var HILL = { v: 2.4, T: 0.70, d: 0.385, H: 0.908, A: 0.030, z: 0.20, low: 0.47, slope: 4.6, y: 0.14, yaw: 7, drop: 3.5, lean: 11, arm: [-16, 36, 92, 10],
      heel: [[0, 0], [0.36, 0], [0.5, 6.8], [0.7, 28], [0.85, 40.6], [1, 58.9]], h1: 142,
      th: [[0.12, -16], [0.5, 22], [0.8, 50]], kn: [[0.12, 36], [0.45, 96], [0.72, 76]], an: [[0.12, 24], [0.5, 4], [0.8, -3]] };
    var MARCH = { v: 0.62, T: 1.16, d: 0.58, H: 0.956, A: 0.008, z: 0.19, low: 0.05, yaw: 4, drop: 2, lean: 2, x: 0.07, sway: 0.03, un: 0.3, arm: [-8, 36, 90, 8],
      heel: [[0, 14], [0.3, 8], [0.6, 12], [0.85, 24], [1, 38]], h0: -20, h1: 100,
      th: [[0.24, 44], [0.5, 88], [0.76, 58]], kn: [[0.24, 82], [0.5, 100], [0.76, 58]], an: [[0.24, 2], [0.5, -8], [0.76, -4]] };
    var KNEES = { v: 0.95, T: 0.56, d: 0.35, H: 0.949, A: 0.028, z: 0.12, low: 0.47, yaw: 4, drop: 2, lean: 3, x: 0.07, arm: [-10, 36, 90, 8],
      heel: [[0, 14], [0.4, 7], [0.7, 16], [1, 36]], h0: -40, h1: 90,
      th: [[0.2, 22], [0.5, 87], [0.8, 60]], kn: [[0.2, 62], [0.5, 106], [0.8, 68]], an: [[0.12, 12], [0.5, -6], [0.8, 0]] };
    var HEELS = { v: 1.1, T: 0.58, d: 0.36, H: 0.945, A: 0.026, z: 0.11, low: 0.47, yaw: 4, drop: 2, lean: 4, x: 0.07, arm: [-14, 28, 90, 8],
      heel: [[0, 12], [0.4, 5], [0.7, 17], [1, 40]], h0: -40, h1: 100,
      th: [[0.2, -8], [0.5, 12], [0.76, 30], [0.92, 22]], kn: [[0.2, 74], [0.48, 134], [0.74, 100], [0.9, 40]], an: [[0.2, 22], [0.5, 16], [0.8, 0], [0.92, 4]] };
    MOVES.brisk_walk = function () {
      return runner(WALK, {
        cues: [
          { t: "Walk tall and look ahead", v: "tq", pins: ["head"] },
          { t: "Heel touches first, then roll over to the toes", v: "feet", pins: ["footL", "footR"] },
          { t: "Bend your elbows and swing your arms", v: "elbow", pins: ["elbowL"] },
          { t: "Push off with the back foot", v: "side", pins: ["footL"] },
          { t: "Quick steps, about 130 a minute", v: "tq", pins: [] }],
        acts: ["130 steps a minute", "One foot is always on the ground"]
      });
    };
    MOVES.easy_run = function () {
      return runner(EASY, {
        cues: [
          { t: "Run tall, look ahead, relax your face", v: "tq", pins: ["head"] },
          { t: "Lean a little forward from the ankles, not from the waist", v: "side", pins: ["chest", "hips"] },
          { t: "Land softly, with the foot close to under your body", v: "feet", pins: ["footL", "footR"] },
          { t: "Elbows bent about 90°, swing them back", v: "elbow", pins: ["elbowL"] },
          { t: "Loose hands, low shoulders, hands stay out of the middle", v: "front", pins: ["gripL", "gripR"] },
          { t: "Short, light steps, about 170 a minute", v: "tq", pins: [] }],
        acts: ["170 steps a minute", "Knees soften to about 40° on landing"]
      });
    };
    MOVES.tempo_run = function () {
      return runner(TEMPO, {
        cues: [
          { t: "Strong but in control: a few words are possible, a chat is not", v: "tq", pins: ["head"] },
          { t: "Hips tall, lean from the ankles", v: "side", pins: ["chest", "hips"] },
          { t: "Quick feet, about 175 steps a minute", v: "feet", pins: ["footL", "footR"] },
          { t: "Drive the elbows back, keep the hands loose", v: "elbow", pins: ["elbowL"] },
          { t: "Low shoulders, deep and steady breaths", v: "front", pins: ["shoulderL", "shoulderR"] },
          { t: "Hold the same pace from the first minute to the last", v: "tq", pins: [] }],
        acts: ["175 steps a minute", "Knees lift higher than on an easy run"]
      });
    };
    MOVES.fast_run = function () {
      return runner(FAST, {
        cues: [
          { t: "Fast and smooth, not an all-out sprint", v: "tq", pins: ["head"] },
          { t: "Lift the knees and push the ground away behind you", v: "side", pins: ["kneeL", "kneeR"] },
          { t: "Land under your body, not far out in front", v: "feet", pins: ["footL", "footR"] },
          { t: "Arms drive straight forward and back", v: "elbow", pins: ["elbowL"] },
          { t: "Jaw, neck and hands stay loose", v: "front", pins: ["head", "gripL", "gripR"] },
          { t: "Run the last one as fast as the first", v: "tq", pins: [] }],
        acts: ["180 steps a minute", "Heels come up toward the hips"]
      });
    };
    MOVES.stride_run = function () {
      return runner(STRIDE, {
        cues: [
          { t: "Speed up smoothly over the first 5 seconds", v: "tq", pins: [] },
          { t: "Stay tall, chest up, hips high", v: "side", pins: ["chest", "hips"] },
          { t: "Knees up, land light on the front of the foot", v: "feet", pins: ["footL", "footR"] },
          { t: "Big arm swing, front to back, hands loose", v: "elbow", pins: ["elbowL"] },
          { t: "Ease off for the last 5 seconds, then walk until you breathe calmly", v: "tq", pins: [] }],
        acts: ["190 steps a minute", "Long, fast steps"]
      });
    };
    MOVES.hill_run = function () {
      return runner(HILL, {
        cues: [
          { t: "Look up the hill, a few metres ahead", v: "tq", pins: ["head"] },
          { t: "Lean into the hill with your whole body, don't fold at the waist", v: "side", pins: ["chest", "hips"] },
          { t: "Shorter steps, knees up", v: "side", pins: ["kneeL", "kneeR"] },
          { t: "Push off from the balls of your feet", v: "feet", pins: ["footL", "footR"] },
          { t: "Pump your arms", v: "elbow", pins: ["elbowL"] },
          { t: "Walk back down slowly, that is your rest", v: "tq", pins: [] }],
        acts: ["Shorter steps than on flat ground", "Knees lift higher"]
      });
    };
    MOVES.drill_march = function () {
      return runner(MARCH, {
        cues: [
          { t: "March forward on the balls of your feet", v: "tq", pins: ["footL", "footR"] },
          { t: "Lift one knee to hip height, toes pulled up", v: "side", pins: ["kneeL", "kneeR"] },
          { t: "Standing leg straight, hips tall", v: "spine", pins: ["hips"] },
          { t: "The opposite arm comes forward with the knee", v: "front", pins: ["elbowL", "elbowR"] },
          { t: "Put the foot down under your body", v: "feet", pins: ["footL", "footR"] }],
        heat: { p: ["quads", "glutes", "calves"], s: [], h: ["abs"] }, acts: ["Knee to hip height", "Slow and exact"]
      });
    };
    MOVES.drill_knees = function () {
      return runner(KNEES, {
        cues: [
          { t: "Small, quick steps, moving forward slowly", v: "tq", pins: [] },
          { t: "Knees up to hip height", v: "side", pins: ["kneeL", "kneeR"] },
          { t: "Stay upright, don't lean back", v: "spine", pins: ["chest", "hips"] },
          { t: "Light and springy on the balls of your feet", v: "feet", pins: ["footL", "footR"] },
          { t: "Arms at 90°, moving with the legs", v: "front", pins: ["elbowL", "elbowR"] }],
        heat: { p: ["quads", "glutes", "calves"], s: [], h: ["abs"] }, acts: ["Knees to hip height", "About 210 steps a minute"]
      });
    };
    MOVES.drill_heels = function () {
      return runner(HEELS, {
        cues: [
          { t: "Jog forward slowly with small steps", v: "tq", pins: [] },
          { t: "Pull the heel up toward your glutes", v: "side", pins: ["ankleL", "ankleR"] },
          { t: "Knees point down, just in front of your body", v: "spine", pins: ["kneeL", "kneeR"] },
          { t: "Light and springy on the balls of your feet", v: "feet", pins: ["footL", "footR"] },
          { t: "Stay tall, arms at 90°", v: "front", pins: ["elbowL", "elbowR"] }],
        heat: { p: ["hams", "calves"], s: ["glutes"], h: ["abs"] }, acts: ["Heel toward the glutes", "About 205 steps a minute"]
      });
    };
    var BELT = { tq: [48, 12, 1.05], front: [26, 12, 1.08], back: [180, 12, 1.05], grip: [60, 14, 0.55, "chest"] };
    MOVES.treadmill_run = function () {
      return runner(extend(EASY, { belt: 1, y: 0.2 }), {
        cues: [
          { t: "Clip the safety cord to your shirt, start with a slow belt", v: "tq", pins: ["belly"] },
          { t: "Run in the middle of the belt, not right at the front", v: "side", pins: ["hips"] },
          { t: "Look ahead, not down at your feet", v: "front", pins: ["head"] },
          { t: "Let go of the rails and swing your arms", v: "elbow", pins: ["elbowL"] },
          { t: "Short, light steps, about 170 a minute", v: "feet", pins: ["footL", "footR"] },
          { t: "Slow the belt to a walk before you step off", v: "tq", pins: [] }],
        views: BELT, acts: ["170 steps a minute", "Same form as outside"]
      });
    };
    MOVES.incline_walk = function () {
      return runner(extend(WALK, { belt: 1, y: 0.22, slope: 3.4, v: 1.45, T: 0.94, H: 0.914, z: 0.345, lean: 8, th: [[0.35, 20], [0.7, 36]], kn: [[0.25, 64], [0.5, 60], [0.8, 26]], an: [[0.3, 3], [0.6, -5], [0.85, -4]] }), {
        cues: [
          { t: "Set the belt to a brisk walk, then add 4–8% incline", v: "tq", pins: [] },
          { t: "Lean a little into the slope, back straight", v: "side", pins: ["chest", "hips"] },
          { t: "Heel touches first, then push through the ball of the foot", v: "feet", pins: ["footL", "footR"] },
          { t: "Don't hang on to the rails, swing your arms", v: "elbow", pins: ["elbowL"] },
          { t: "Breathe faster, but keep talking possible", v: "front", pins: ["head"] }],
        views: BELT, acts: ["128 steps a minute", "Incline 6%"]
      });
    };
    /* an exercise bike: both feet follow the pedals around */
    MOVES.bike_ride = function () {
      var C = [0, 0.32, 0.10], R = 0.17, TT = 0.70, X = 0.125, SAD = 1.005;
      function foot(q) { var p = q * TAU, deg = 13 - 10 * Math.sin(p) - 2 * Math.cos(p), c = Math.cos(deg * DEG), s = Math.sin(deg * DEG), P = [X, C[1] + R * Math.cos(p), C[2] + R * Math.sin(p)]; return { p: P, a: [X, P[1] + 0.022 + 0.08 * c + 0.105 * s, P[2] + 0.08 * s - 0.105 * c], deg: deg, c: c, s: s }; }
      function leg(q, s) { var f = foot(q); return { a: [s * f.a[0], f.a[1], f.a[2]], fdir: [0, -f.s, f.c], up: [0, f.c, f.s], pole: [0.02 * s, 0.6, 1], toe: 0 }; }
      function at(u) {
        return { root: { p: [0, SAD + 0.095, -0.12], r: [16, 0, 1.2 * Math.sin(TAU * u)] }, lumbar: [7, -0.8 * Math.sin(TAU * u), 0], thorax: [5, -0.4 * Math.sin(TAU * u), 0], neck: [-8, 0, 0], head: [-10, 0, 0], sh: [0.01, 0],
          arms: { g: [0.215, 1.27, 0.49], fwd: [0, 0.25, 1], pn: [-1, 0, 0], pole: [0.5, -0.8, -0.5], grip: GRIP }, legL: leg(u + 0.25, 1), legR: leg(u + 0.75, -1) };
      }
      return cycle(at, TT, {
        end: 0.5, frame: { c: [0, 0.89, 0.10], r: 1.16 }, views: { tq: [58, 10, 1], front: [14, 8, 1], back: [180, 12, 1], grip: [50, 18, 0.5, "gripL"], elbow: [80, 8, 0.7, "chest"], spine: [90, 4, 0.85, "belly"], feet: [80, 6, 0.62, "hub"] },
        cues: [
          { t: "Set the saddle so your knee stays a little bent at the bottom", v: "side", pins: ["kneeL", "kneeR"] },
          { t: "The ball of the foot sits on the pedal", v: "feet", pins: ["footL", "footR"] },
          { t: "Light grip, soft elbows, low shoulders", v: "grip", pins: ["gripL", "gripR"] },
          { t: "Turn the pedals 80 to 90 times a minute", v: "side", pins: ["footL"] },
          { t: "Hips stay still on the saddle", v: "back", pins: ["hips"] },
          { t: "Easy resistance: you can still talk", v: "tq", pins: ["head"] }],
        heat: { p: ["quads", "glutes"], s: ["hams", "calves"], h: ["abs"] }, acts: ["85 turns a minute", "No impact on knees and shins"],
        words: { key: 'The dashed line is the path of one foot · <u style="color:#30d158">green arrow</u> where it is going' },
        build: function (scene, M) {
          var g = new T.Group(), cr = [], pd = [], i; scene.add(g);
          mesh(g, gPad(0.17, 0.06, 0.29, 0.028), M.pad, [0, SAD - 0.03, -0.13]); aim(stick(g, 0.024, M.steel), [0, SAD - 0.06, -0.14], [0, 0.55, -0.07]); aim(stick(g, 0.038, M.frame), [0, 0.60, -0.08], [0, 0.30, -0.03]);
          mesh(g, gBox(0.09, 0.13, 0.62), M.frame, [0, 0.29, 0.20]); aim(stick(g, 0.036, M.frame), [0, 0.30, 0.44], [0, 1.13, 0.48]);
          mesh(g, gCyl(0.235, 0.235, 0.06, 36), M.plate, [0, 0.31, 0.50], null, [0, 0, Math.PI / 2]); mesh(g, gCyl(0.06, 0.06, 0.07, 24), M.steel, [0, 0.31, 0.50], null, [0, 0, Math.PI / 2]);
          [[0.52, 0.62], [0.46, -0.42]].forEach(function (q) { mesh(g, gBox(q[0], 0.05, 0.08), M.stack, [0, 0.025, q[1]]); aim(stick(g, 0.03, M.frame), [0, 0.04, q[1]], [0, 0.27, q[1] > 0 ? 0.46 : -0.05]); });
          aim(stick(g, 0.016, M.steel), [-0.215, 1.17, 0.46], [0.215, 1.17, 0.46]); mesh(g, gPad(0.20, 0.03, 0.14, 0.012), M.plate, [0, 1.24, 0.52], null, [-0.7, 0, 0]);
          [1, -1].forEach(function (s) { aim(stick(g, 0.016, M.pad), [s * 0.215, 1.16, 0.46], [s * 0.215, 1.36, 0.515]); cr.push(stick(g, 0.013, M.steel)); pd.push(mesh(g, gBox(0.095, 0.02, 0.09), M.rubber)); });
          mesh(g, gCyl(0.05, 0.05, 0.17, 20), M.steel, C, null, [0, 0, Math.PI / 2]);
          return function (K, u) {
            K.J.hub = C;
            for (i = 0; i < 2; i++) { var s = i ? -1 : 1, f = foot(u + (i ? 0.75 : 0.25)); aim(cr[i], [s * 0.075, C[1], C[2]], [s * 0.075, f.p[1], f.p[2]]); pd[i].position.set(s * X, f.p[1] + 0.012, f.p[2]); pd[i].rotation.x = f.deg * DEG; }
          };
        }
      });
    };
  })();

  /* ───────── renderer shared by every stage: one WebGL context, copied into each stage's canvas ───────── */
  var STAT = { src: "", n: 0, sum: 0, slow: 0, gl: "" };
  var GLR = null, STAGES = [], raf = 0, last = 0, PAUSED = false, io = null, QUAL = { dpr: Math.min(window.devicePixelRatio || 1, 2), shadows: true, slow: 0, ss: 1.5, cap: 640 };
  function glr() {
    if (GLR) return GLR;
    var c = document.createElement("canvas");
    var r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: "high-performance" });
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.setClearColor(0x000000, 0);
    GLR = { r: r, c: c, w: 0, h: 0, lost: false };
    try { var gl0 = r.getContext(), dbg = gl0.getExtension("WEBGL_debug_renderer_info"); STAT.gl = String(dbg ? gl0.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl0.getParameter(gl0.RENDERER)).slice(0, 80); } catch (e) { /* not told */ }
    c.addEventListener("webglcontextlost", function (e) { e.preventDefault(); GLR.lost = true; });
    c.addEventListener("webglcontextrestored", function () { GLR.lost = false; STAGES.forEach(function (s) { s.dirty = true; }); kick(); });
    return GLR;
  }
  function goSoft() { if (SOFT) return; SOFT = true; QUAL.dpr = 1; STAGES.forEach(function (s) { s.resize(); s.dirty = true; }); }
  function paint(st) {
    if (SOFT) { swRender(st); return; }
    var g;
    try { g = glr(); } catch (err) { STAT.err = String(err && err.message || err).slice(0, 80); goSoft(); swRender(st); return; }
    var w = st.pw, h = st.ph;
    if (g.lost || w < 2 || h < 2) return;
    if (g.w < w || g.h < h) { g.w = Math.max(g.w, w); g.h = Math.max(g.h, h); g.r.setSize(g.w, g.h, false); }
    g.r.shadowMap.enabled = QUAL.shadows;
    g.r.setViewport(0, 0, w, h); g.r.setScissor(0, 0, w, h); g.r.setScissorTest(true);
    g.r.clear(); g.r.render(st.scene, st.cam3);
    st.ctx.clearRect(0, 0, w, h);
    st.ctx.drawImage(g.c, 0, g.h - h, w, h, 0, 0, w, h);
  }
  function tick(now) {
    raf = 0;
    var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), any = false, drew = 0;
    last = now;
    if (QUAL.slow > 40) degrade();      // before drawing, because resizing empties the canvases
    for (var i = 0; i < STAGES.length; i++) {
      var st = STAGES[i];
      if (!st.visible) continue;
      if (st.step(dt)) { paint(st); st.overlay(); drew++; }
      if (st.busy()) any = true;
    }
    if (drew && dt > 0) { STAT.n++; STAT.sum += dt; if (dt > 0.05) STAT.slow++; }
    if (drew && dt > 0.05) QUAL.slow++; else if (QUAL.slow > 0) QUAL.slow--;
    if (any && !raf) raf = requestAnimationFrame(tick);
  }
  function degrade() {
    QUAL.slow = 0;
    if (SOFT) { if (QUAL.ss > 1) QUAL.ss = 1; else if (QUAL.cap > 400) QUAL.cap -= 120; else return; STAGES.forEach(function (s) { s.dirty = true; }); return; }
    if (QUAL.shadows && QUAL.dpr <= 1.5) QUAL.shadows = false; else if (QUAL.dpr > 1) QUAL.dpr = Math.max(1, QUAL.dpr - 0.5); else return;
    STAGES.forEach(function (s) { s.resize(); });
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  var IC = {
    play: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>',
    exp: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
    shrink: '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var VIEWS = [["tour", "Tour"], ["grip", "Grip"], ["elbow", "Elbows"], ["spine", "Back"], ["feet", "Feet"], ["front", "Front"], ["side", "Side"], ["back", "Rear"], ["top", "Top"]];
  var DEFV = { tq: [35, 14, 1], front: [0, 10, 1], side: [90, 6, 1], back: [180, 14, 1], top: [0, 80, 1], grip: [50, 16, 0.32, "gripL"], elbow: [25, 28, 0.45, "elbowL"], spine: [95, 6, 0.62, "back"], feet: [30, 12, 0.48, "feet"] };
  var uid = 0;

  /* ───────── muscle roles, direction trails and joint actions ───────── */
  var HOLD = {
    incline_press: ["back", "forearms", "abs"], wide_pulldown: ["abs", "forearms", "quads"], db_row: ["lowback", "abs", "glutes", "forearms"],
    cable_side_raise: ["abs", "forearms", "glutes"], incline_db_curl: ["delts", "back", "forearms"], cable_pushdown: ["abs", "lats", "delts"],
    cable_reverse_curl: ["delts", "abs", "glutes"], overhead_ext: ["abs", "traps", "delts"], db_overhead_press: ["abs", "glutes", "forearms"],
    db_side_raise: ["abs", "forearms", "glutes"], machine_reverse_fly: ["abs", "forearms", "glutes"], cable_crunch: ["glutes", "quads", "forearms"],
    barbell_row: ["abs", "lowback", "glutes", "hams", "forearms"], close_pulldown: ["abs", "forearms", "quads"], seated_row: ["abs", "lowback", "forearms"],
    barbell_shrug: ["forearms", "abs", "lowback", "glutes"], push_up: ["abs", "glutes", "quads", "lowback"], machine_fly: ["abs", "back"],
    hammer_curl: ["delts", "abs", "glutes"], skullcrusher: ["delts", "lats", "abs"], cable_curl: ["delts", "abs", "glutes"],
    leg_press: ["abs", "lowback"], db_rdl: ["lowback", "forearms", "abs", "lats"], hip_thrust: ["abs", "back"],
    leg_extension: ["abs", "glutes"], leg_curl: ["abs", "lowback"], calf_raise: ["quads", "glutes", "abs"]
  };
  var MNAME = { chest: "Chest", delts: "Shoulders", biceps: "Biceps", triceps: "Triceps", forearms: "Forearms", abs: "Core", lats: "Lats", traps: "Traps", back: "Upper back", lowback: "Lower back", glutes: "Glutes", quads: "Quads", hams: "Hamstrings", calves: "Calves" };
  var COL = { mv: "#ff7a14", as: "#e0892c", hd: "#1f8fff", up: "#30d158", dn: "#ff9f0a" };
  function roleOf(id, def) {
    var heat = def.heat || {}, p = (heat.p || []).slice(), s = (heat.s || []).slice(), base = id.split("~")[0], ai = id.indexOf("~") > 0 ? +id.split("~")[1] : -1;
    var h = (heat.h || HOLD[base] || []).slice(), kind = "";
    try { kind = ai >= 0 ? window.GYM.X[base].alt[ai][0] : ""; } catch (e) { kind = ""; }
    if ((kind === "db" || kind === "bb" || kind === "cable" || kind === "band") && h.indexOf("forearms") < 0) h.push("forearms");
    h = h.filter(function (k) { return p.indexOf(k) < 0; });
    s = s.filter(function (k) { return p.indexOf(k) < 0 && h.indexOf(k) < 0; });
    return { p: p, s: s, h: h };
  }
  function a3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function ang3(a, b) { var l = Math.sqrt(dot3(a, a) * dot3(b, b)) || 1; return Math.acos(clamp(dot3(a, b) / l, -1, 1)) / DEG; }
  /* J.chest lies on the front of the ribs: seen from the hips it is this many degrees forward in an upright body */
  var UPRIGHT = Math.atan2(B.lumZ + 0.13, B.lumY + B.abd + 0.17) / DEG;
  /* what the joints actually do between the start and the end pose, measured from the solver */
  function jointActs(def) {
    var KA = solve(def.k0), KB = solve(def.k1), A = KA.J, B = KB.J, out = [];
    function mid(J) { return [(J.hipL[0] + J.hipR[0]) / 2, (J.hipL[1] + J.hipR[1]) / 2, (J.hipL[2] + J.hipR[2]) / 2]; }
    function both(name, f, up, dn, one) {
      var d = ["L", "R"].map(function (n) { return [f(A, n), f(B, n)]; }), m = d[0], c = 0;
      d.forEach(function (x) { if (Math.abs(x[1] - x[0]) > 20) c++; if (Math.abs(x[1] - x[0]) > Math.abs(m[1] - m[0])) m = x; });
      var ch = m[1] - m[0], a = deg(m[0]), b = deg(m[1]), t; if (Math.abs(ch) < 20) return;
      if (m[0] > 0 && m[1] < 0) t = a + " in front → " + b + " behind the body";
      else if (m[0] < 0 && m[1] > 0) t = a + " behind → " + b + " in front of the body";
      else t = a + " → " + b + " · " + (m[0] < 0 ? "move the arm " + (ch > 0 ? "forward" : "back") : ch > 0 ? up : dn);
      out.push({ w: Math.abs(ch), t: (c === 1 ? name : name + "s") + " " + t });
    }
    function deg(a) { return a > 182 ? Math.round(a - 180) + "° past straight" : Math.round(Math.min(180, Math.abs(a))) + "°"; }
    /* direction of a bone as the pelvis or the rib cage sees it: [sideways, up, forward] */
    function seen(J, part, a, b) { var q = (J === A ? KA : KB)[part].q, v = norm(sub(J[b], J[a])); return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(function (e) { return dot(v, qrot(q, e)); }); }
    both("Elbow", function (J, n) { return ang3(a3(J["shoulder" + n], J["elbow" + n]), a3(J["wrist" + n], J["elbow" + n])); }, "straighten", "bend");
    both("Knee", function (J, n) { return ang3(a3(J["hip" + n], J["knee" + n]), a3(J["ankle" + n], J["knee" + n])); }, "straighten", "bend");
    /* elbow behind the body: below shoulder height, more than 9° back and not mainly out to the side. Arm overhead: more up than forward */
    function behind(v) { return v[1] < 0 && v[2] < -0.15 && -2 * v[2] > Math.abs(v[0]); }
    function overhead(v) { return v[1] > 0 && v[1] > v[2]; }
    /* hips against the pelvis: 180 = thigh in line with the body, more = past it. Shoulders against the rib cage: 0 = arm along the body, 180 = overhead, minus = on the back side */
    both("Hip", function (J, n) { var v = seen(J, "pelvis", "hip" + n, "knee" + n); return 180 - Math.atan2(v[2], -v[1]) / DEG; }, "open (extend)", "close (flex)");
    both("Shoulder", function (J, n) {
      var v = seen(J, "thorax", "shoulder" + n, "elbow" + n), o = seen(J === A ? B : A, "thorax", "shoulder" + n, "elbow" + n), a = Math.acos(clamp(-v[1], -1, 1)) / DEG;
      if (overhead(v) || overhead(o)) return a;
      return behind(v) || (behind(o) && v[2] < 0.15) ? -a : a;      // beside the body counts to the side where the other end of the rep is
    }, "raise the arm", "lower the arm");
    var la = Math.atan2(A.chest[2] - mid(A)[2], A.chest[1] - mid(A)[1]) / DEG - UPRIGHT, lb = Math.atan2(B.chest[2] - mid(B)[2], B.chest[1] - mid(B)[1]) / DEG - UPRIGHT;
    function lean(a, w) { return Math.round(Math.abs(a)) + "°" + (w ? (a > 0 ? " forward" : " back") : ""); }
    if (Math.abs(lb - la) > 14) out.push({ w: Math.abs(lb - la), t: la * lb < 0 && Math.min(Math.abs(la), Math.abs(lb)) > 1.5 ? "Torso " + lean(la, 1) + " → " + lean(lb, 1) + " from upright" : "Torso " + lean(la) + " → " + lean(lb) + " from upright · " + (lb > la ? "leans forward" : "leans back") });
    var rise = Math.max(B.ankleL[1] - A.ankleL[1], B.ankleR[1] - A.ankleR[1]), whole = Math.max(B.footL[1] - A.footL[1], B.footR[1] - A.footR[1]);      // whole: the balls of the feet go up too, as in a pull-up
    if (rise > 0.03 && whole < rise * 0.6 && out.every(function (o) { return !/^Knee/.test(o.t); })) out.push({ w: 20, t: "Heels rise " + Math.round(rise * 100) + " cm · ankles point the toes" });
    out.sort(function (a, b) { return b.w - a.w; });
    return out.slice(0, 4).map(function (o) { return o.t; });
  }
  function dirWord(v, sx) {
    var ax = Math.abs(v[0]), ay = Math.abs(v[1]), az = Math.abs(v[2]), m = Math.max(ax, ay, az) || 1, w = [];
    if (ay > 0.55 * m) w.push(v[1] > 0 ? "up" : "down");
    if (az > 0.55 * m) w.push(v[2] > 0 ? "forward" : "back");
    if (ax > 0.55 * m) w.push((v[0] * (sx >= 0 ? 1 : -1)) > 0 ? "out" : "in");
    return w.slice(0, 2).join(" & ");
  }
  var TRAIL = [["gripL", "gripR"], ["footL", "footR"], ["hips"], ["chest"], ["kneeL", "kneeR"]];
  var MAXP = 0.13;
  function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  var ROLECSS = ".g3-roles{margin-top:10px;display:grid;gap:7px;font-size:13px;line-height:1.35;color:var(--ink2,#555)}" +
    ".g3-roles .r{display:flex;gap:8px;align-items:baseline}.g3-roles .r i{flex:none;width:10px;height:10px;border-radius:50%;transform:translateY(1px)}" +
    ".g3-roles .r b{flex:none;font-weight:700;color:var(--ink,#111);min-width:84px}.g3-roles .r span{color:var(--ink2,#555)}" +
    ".g3-roles .a{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}.g3-roles .a em{font-style:normal;font-size:12px;font-weight:600;padding:5px 10px;border-radius:99px;background:var(--fill,rgba(120,120,128,.14));color:var(--ink,#111)}" +
    ".g3-roles .k{font-size:12px;color:var(--ink3,#888)}.g3-roles .k u{text-decoration:none;font-weight:700}" +
    ".g3-views .g3-mot{margin-left:auto}.g3-views .g3-mot+.g3-heat{margin-left:0}.g3-views .g3-mot.on{background:color-mix(in srgb,var(--accent,#0071e3) 20%,transparent);color:var(--ink,#111)}";
  (function () { if (document.getElementById("g3-roles-css")) return; var st = document.createElement("style"); st.id = "g3-roles-css"; st.textContent = ROLECSS; document.head.appendChild(st); })();

  /* A stretch or a breathing exercise can bring its own words (def.words), its own phases instead of move / hold / return (def.beats:
     [kind, seconds, u from, u to, label]), its own points to follow (def.trail) and air in the lungs (def.air). Everything else uses these. */
  var WORDS = { p: "Moving", s: "Helping", h: "Holding still", mv: " · moves", as: " · helps", hd: " · holds", move: "Move", hold: "Hold", ret: "Return", stay: "HOLD · SQUEEZE", names: {}, views: {},
    key: '<u style="color:' + COL.up + '">Green arrow</u> Move phase · <u style="color:' + COL.dn + '">amber arrow</u> Return phase · <u style="color:' + COL.hd + '">blue HOLD</u> pause at the end · dashed line = path' };
  function rolesHTML(R, acts, W) {
    var row = function (c, t, a) { return a.length ? '<div class="r"><i style="background:' + c + '"></i><b>' + t + "</b><span>" + a.map(function (k) { return W.names[k] || MNAME[k]; }).join(" · ") + "</span></div>" : ""; };
    return row(COL.mv, W.p, R.p) + row(COL.as, W.s, R.s) + row(COL.hd, W.h, R.h) +
      (acts.length ? '<div class="a">' + acts.map(function (t) { return "<em>" + t + "</em>"; }).join("") + "</div>" : "") +
      '<div class="k">' + W.key + "</div>";
  }
  function Stage(el, id, o) {
    var self = this, def = MOVES[id]();
    this.el = el; this.id = id; this.o = o = o || {}; this.def = def;
    this.tempo = o.tempo || def.tempo; this.fps = 30; this.len = def.len || 30; this.nf = Math.round(this.len * this.fps); var W = this.words = extend(WORDS, def.words || {});
    var t3 = this.tempo[0] + this.tempo[1] + this.tempo[2];
    this.reps = Math.max(1, Math.floor(this.len / t3 + 1e-6)); this.rep = this.len / this.reps; this.p0 = this.rep - t3;
    this.beats = def.beats; if (this.beats) { this.rep = this.beats.reduce(function (a, b) { return a + b[1]; }, 0); this.reps = Math.round(this.len / this.rep); this.p0 = 0; }
    this.t = o.time || 0; this.playing = !o.paused; this.speed = 1; this.visible = !!o.force; this.dirty = true; this.manual = false; this.view = o.view || "tour";
    this.heatOn = o.heat !== false; this.motionOn = o.motion !== false; this.role = roleOf(id, def); this.acts = def.acts || jointActs(def);
    if (!this.acts.length) { var pt = this.paths().sel[0]; if (pt) { var a0 = pt.pts[0], a1 = pt.pts[pt.pts.length - 1], dv = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]; this.acts.push((/grip/.test(pt.n) ? "Hands" : /foot/.test(pt.n) ? "Feet" : /hips/.test(pt.n) ? "Hips" : /knee/.test(pt.n) ? "Knees" : "Chest") + " travel " + Math.max(1, Math.round(pt.len * 100)) + " cm · " + (dirWord(dv, pt.sx) || "short range")); } }
    this.cueIx = -1; this.expanded = false;
    this.views = extend(DEFV, def.views || {});
    this.cam = { az: 35, el: 14, d: 1, tx: def.frame.c[0], ty: def.frame.c[1], tz: def.frame.c[2] };
    this.goal = extend(this.cam, {});

    /* dom */
    var n = ++uid, mini = !!o.mini;
    el.classList.add("g3"); if (mini) el.classList.add("g3-mini");
    el.innerHTML = '<div class="g3-stage"><canvas class="g3-c" role="img" aria-label="' + (o.label || "3D demo") + '. Drag to rotate."></canvas>' +
      '<div class="g3-cue' + (this.nf > 999 ? " s" : "") + '" aria-hidden="true"><i></i><span></span></div>' +
      '<div class="g3-info" aria-hidden="true"><b>3D</b><span class="g3-frame">1 / ' + this.nf + "</span></div>" +
      '<div class="g3-pos" aria-hidden="true"></div>' +
      (mini ? "" : '<button class="g3-exp" type="button" aria-label="Expand the 3D view">' + IC.exp + "</button>") + "</div>" +
      (mini ? "" : '<div class="g3-ctl"><button class="g3-b g3-play" type="button"></button><button class="g3-b g3-prev" type="button" aria-label="Previous frame">' + IC.prev + '</button>' +
        '<input class="g3-scrub" id="g3s' + n + '" type="range" min="0" max="' + (this.nf - 1) + '" step="1" value="0" aria-label="Frame, 1 to ' + this.nf + '">' +
        '<button class="g3-b g3-next" type="button" aria-label="Next frame">' + IC.next + '</button><button class="g3-b g3-speed" type="button" aria-label="Playback speed">1×</button></div>' +
        '<div class="g3-views" role="group" aria-label="Camera view">' + VIEWS.map(function (v) { return W.views[v[0]] === "" ? "" : '<button type="button" data-v="' + v[0] + '">' + (W.views[v[0]] || v[1]) + "</button>"; }).join("") +
        '<button type="button" class="g3-mot" aria-pressed="true">Arrows</button><button type="button" class="g3-heat" aria-pressed="true">Muscles</button></div>' +
        '<div class="g3-roles">' + rolesHTML(this.role, this.acts, W) + "</div>" +
        '<div class="tl" aria-hidden="true"><div class="tl-bar">' + (this.beats ? this.beats.map(function (b) { return '<i class="' + (b[0] === "hold" || b[0] === "rest" ? "h" : "m") + '" style="flex:' + b[1] + '"><em class="w">' + b[4] + " <s>" + b[1] + " s</s></em></i>"; }).join("") + '<b class="ph"></b></div></div>' : (this.p0 > 0.01 ? '<i class="p" style="flex:' + this.p0 + '"></i>' : "") +
        '<i class="m" style="flex:' + this.tempo[0] + '"><em>' + W.move + " " + this.tempo[0] + ' s</em></i><i class="h" style="flex:' + this.tempo[1] + '"><em>' + W.hold + " " + this.tempo[1] + ' s</em></i><i class="m" style="flex:' + this.tempo[2] + '"><em>' + W.ret + " " + this.tempo[2] + ' s</em></i><b class="ph"></b></div></div>'));
    function q(s) { return el.querySelector(s); }
    this.stage = q(".g3-stage"); this.canvas = q(".g3-c"); this.ctx = this.canvas.getContext("2d");
    this.$cue = q(".g3-cue"); this.$frame = q(".g3-frame"); this.$pos = q(".g3-pos"); this.$scrub = q(".g3-scrub"); this.$play = q(".g3-play"); this.$ph = q(".ph");

    /* scene */
    var M = mats(), sc = this.scene = new T.Scene();
    sc.add(new T.HemisphereLight(0xffffff, 0x9a9aa6, 1.35));
    var key = new T.DirectionalLight(0xfff4e8, 2.5); key.position.set(def.frame.c[0] + 2.2, def.frame.c[1] + 4.2, def.frame.c[2] + 3.2); key.target.position.set(def.frame.c[0], 0.5, def.frame.c[2]);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0012; key.shadow.normalBias = 0.03;
    var sc2 = key.shadow.camera; sc2.left = -2; sc2.right = 2; sc2.top = 2.2; sc2.bottom = -2.2; sc2.near = 0.5; sc2.far = 12;
    sc.add(key); sc.add(key.target);
    var rim = new T.DirectionalLight(0xdfe8ff, 1.3); rim.position.set(-2.5, 2.6, -3.2); sc.add(rim);
    var fill = new T.DirectionalLight(0xffffff, 0.5); fill.position.set(-3, 1.5, 2.5); sc.add(fill);
    var fl = new T.Mesh(geo("floor", function () { return new T.CircleGeometry(4, 48); }), new T.ShadowMaterial({ opacity: 0.26 }));
    fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
    var disc = new T.Mesh(geo("disc", function () { return new T.CircleGeometry(1.9, 64); }), new T.MeshBasicMaterial({ map: discTex(), transparent: true, depthWrite: false, opacity: o.dark ? 0.1 : 0.55 }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = -0.002; disc.position.x = def.frame.c[0]; disc.position.z = def.frame.c[2]; sc.add(disc);
    this.fig = new Figure(); sc.add(this.fig.root); if (def.side) this.fig.U.uSide.value = def.side;
    this.equip = def.build(sc, M) || function () {};
    this.cam3 = new T.PerspectiveCamera(30, 1, 0.05, 40);
    this.accent = o.accent || "#ff9500";
    this.fig.heat(this.role.p, this.role.s, this.accent, this.heatOn, this.role.h);

    /* controls */
    if (!mini) this.bind();
    if (window.ResizeObserver) { this.ro = new ResizeObserver(function () { self.resize(); }); this.ro.observe(this.stage); }
    this.resize();
    if (!o.manualView && this.view !== "tour") this.setView(this.view, true); else this.aim(true);
    if (io && !o.force) io.observe(el);
    this.ui();
  }
  function discTex() {
    return geo("disctex", function () {
      var c = document.createElement("canvas"); c.width = c.height = 256;
      var x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.55, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    });
  }
  var SP = Stage.prototype;
  /* the beat being played at time t: [its row, seconds into it] */
  SP.beatAt = function (t) { var x = t % this.rep, i = 0; while (i < this.beats.length - 1 && x >= this.beats[i][1]) x -= this.beats[i++][1]; return [i, x]; };
  SP.phase = function (t) {
    if (this.beats) { var q = this.beatAt(t), r = this.beats[q[0]], k = q[1] / r[1]; return mixn(r[2], r[3], r[0] === "roll" ? k : ease(k)); }
    var x = t % this.rep, a = this.tempo[0], b = this.tempo[1], c = this.tempo[2];
    if (x < this.p0) return 0;
    x -= this.p0; if (x < a) return ease(x / a);
    x -= a; if (x < b) return 1;
    x -= b; return 1 - ease(x / c);
  };
  SP.segOf = function (t) {
    if (this.beats) return this.beats[this.beatAt(t)[0]][0];
    var x = t % this.rep, a = this.tempo[0], b = this.tempo[1];
    if (x < this.p0) return "rest"; x -= this.p0; if (x < a) return "move"; x -= a; if (x < b) return "hold"; return "return";
  };
  /* where the hands, feet, hips... travel over one rep: sampled from the solver once */
  SP.paths = function () {
    if (this.pathData) return this.pathData;
    var N = 40, i, js = {}, out = { sel: [], g: 0 }, self = this;
    for (i = 0; i <= N; i++) { var J = solve(poseAt(this.def, i / N)).J; for (var k in J) { if (!js[k]) js[k] = []; js[k].push(J[k].slice(0, 3)); } }
    function len(a) { var L = 0; for (var q = 1; q < a.length; q++) L += Math.hypot(a[q][0] - a[q - 1][0], a[q][1] - a[q - 1][1], a[q][2] - a[q - 1][2]); return L; }
    [0.12, 0.03].forEach(function (th) { if (out.sel.length) return; (self.def.trail || TRAIL).forEach(function (grp) {
      if (out.g >= 2) return;
      var add = grp.filter(function (n) { return js[n] && len(js[n]) > th; });
      if (!add.length) return;
      var dup = add.every(function (n) { var m = js[n][N / 2]; return out.sel.some(function (t) { var o = t.pts[N / 2]; return Math.hypot(m[0] - o[0], m[1] - o[1], m[2] - o[2]) < 0.09; }); });
      if (dup) return;
      out.g = (out.g || 0) + 1; add.forEach(function (n) { out.sel.push({ n: n, g: out.g, pts: js[n], sx: js[n][0][0], len: len(js[n]) }); });
    }); });
    this.pathData = out; return out;
  };
  SP.proj = function (p, v) { v.set(p[0], p[1], p[2]).project(this.cam3); return [(v.x * 0.5 + 0.5) * this.pw, (-v.y * 0.5 + 0.5) * this.ph, v.z]; };
  SP.drawMotion = function (x, d) {
    this._tg = [];
    var P = this.paths(), self = this, v = new T.Vector3(), seg = this.seg, N = 40, fi = (this.def.loop ? this.u % 1 : clamp(this.u, 0, 1)) * N, col = seg === "return" ? COL.dn : COL.up;
    var cpos = this.cam3.position, best = {};
    P.sel.forEach(function (tr) { var m = tr.pts[N / 2], dd = Math.hypot(m[0] - cpos.x, m[1] - cpos.y, m[2] - cpos.z); if (!best[tr.g] || dd < best[tr.g][0]) best[tr.g] = [dd, tr]; });
    P.sel.forEach(function (tr) {
      if (best[tr.g][1] !== tr) return;
      var pts = tr.pts, sp = pts.map(function (p) { return self.proj(p, v); }), i, ip = Math.floor(fi), fr = fi - ip;
      x.save(); x.lineCap = "round"; x.lineJoin = "round";
      function line(a, b) { x.beginPath(); for (var q = a; q <= b; q++) { q === a ? x.moveTo(sp[q][0], sp[q][1]) : x.lineTo(sp[q][0], sp[q][1]); } }
      x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 5 * d; line(0, N); x.stroke();
      x.strokeStyle = "rgba(255,255,255,.92)"; x.lineWidth = 2.2 * d; x.setLineDash([2 * d, 5.5 * d]); line(0, N); x.stroke(); x.setLineDash([]);
      /* start and end markers */
      x.fillStyle = "#fff"; x.strokeStyle = "rgba(0,0,0,.45)"; x.lineWidth = 1.4 * d;
      x.beginPath(); x.arc(sp[0][0], sp[0][1], 4.4 * d, 0, 6.2832); x.fill(); x.stroke();
      x.beginPath(); x.arc(sp[N][0], sp[N][1], 4.4 * d, 0, 6.2832); x.fillStyle = "rgba(255,255,255,.35)"; x.fill(); x.setLineDash([2 * d, 2 * d]); x.stroke(); x.setLineDash([]);
      /* the part already travelled */
      if (fi > 0.2) { x.strokeStyle = col; x.lineWidth = 3.4 * d; x.globalAlpha = 0.95; line(0, ip); x.lineTo(sp[ip][0] + (sp[Math.min(N, ip + 1)][0] - sp[ip][0]) * fr, sp[ip][1] + (sp[Math.min(N, ip + 1)][1] - sp[ip][1]) * fr); x.stroke(); x.globalAlpha = 1; }
      var q0 = Math.min(N, ip + 1), cx = sp[ip][0] + (sp[q0][0] - sp[ip][0]) * fr, cy = sp[ip][1] + (sp[q0][1] - sp[ip][1]) * fr;
      var c3 = [pts[ip][0] + (pts[q0][0] - pts[ip][0]) * fr, pts[ip][1] + (pts[q0][1] - pts[ip][1]) * fr, pts[ip][2] + (pts[q0][2] - pts[ip][2]) * fr];
      if (seg === "move" || seg === "return" || seg === "roll") {
        var ia = Math.max(0, Math.round(fi) - 2), ib = Math.min(N, Math.round(fi) + 2), sgn = seg === "return" ? -1 : 1, v3 = [(pts[ib][0] - pts[ia][0]) * sgn, (pts[ib][1] - pts[ia][1]) * sgn, (pts[ib][2] - pts[ia][2]) * sgn], l3 = Math.hypot(v3[0], v3[1], v3[2]) || 1;
        v3 = [v3[0] / l3, v3[1] / l3, v3[2] / l3];
        var tip = self.proj([c3[0] + v3[0] * 0.14, c3[1] + v3[1] * 0.14, c3[2] + v3[2] * 0.14], v), dx = tip[0] - cx, dy = tip[1] - cy, dl = Math.hypot(dx, dy), go = self.words.go, word = go ? go[seg === "return" ? 1 : 0] : dirWord(v3, tr.sx);
        if (dl > 7 * d) {
          var L = clamp(dl * 2.2, 30 * d, 54 * d), ux = dx / dl, uy = dy / dl, ex = cx + ux * L, ey = cy + uy * L;
          x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 7 * d; x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();
          x.strokeStyle = col; x.lineWidth = 4 * d; x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();
          var hx = 9 * d, hw = 6.5 * d; x.beginPath(); x.moveTo(ex + ux * hx, ey + uy * hx); x.lineTo(ex - uy * hw, ey + ux * hw); x.lineTo(ex + uy * hw, ey - ux * hw); x.closePath();
          x.fillStyle = col; x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 1.4 * d; x.stroke(); x.fill();
          x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, cy, 4.6 * d, 0, 6.2832); x.fill(); x.strokeStyle = col; x.lineWidth = 2 * d; x.stroke();
          self.tag(x, d, word.toUpperCase(), ex + ux * 14 * d, ey + uy * 14 * d, col);
        } else {
          /* moving along the line of sight: a dot (toward you) or a cross (away) */
          var toward = (self.cam3.position.x - c3[0]) * v3[0] + (self.cam3.position.y - c3[1]) * v3[1] + (self.cam3.position.z - c3[2]) * v3[2] > 0;
          x.fillStyle = "#fff"; x.strokeStyle = col; x.lineWidth = 3 * d; x.beginPath(); x.arc(cx, cy, 10 * d, 0, 6.2832); x.fill(); x.stroke();
          x.fillStyle = col; x.strokeStyle = col; x.lineWidth = 2.4 * d;
          if (toward) { x.beginPath(); x.arc(cx, cy, 3.6 * d, 0, 6.2832); x.fill(); } else { x.beginPath(); x.moveTo(cx - 4 * d, cy - 4 * d); x.lineTo(cx + 4 * d, cy + 4 * d); x.moveTo(cx + 4 * d, cy - 4 * d); x.lineTo(cx - 4 * d, cy + 4 * d); x.stroke(); }
          self.tag(x, d, (word || "").toUpperCase() + (go ? "" : toward ? " · TOWARD YOU" : " · AWAY"), cx, cy + 22 * d, col);
        }
      } else if (seg === "hold") {
        var pl = 0.5 + 0.5 * Math.sin(performance.now() / 300);
        x.strokeStyle = COL.hd; x.globalAlpha = 0.9 - 0.4 * pl; x.lineWidth = 3 * d; x.beginPath(); x.arc(cx, cy, (10 + 6 * pl) * d, 0, 6.2832); x.stroke(); x.globalAlpha = 1;
        x.fillStyle = "#fff"; x.strokeStyle = COL.hd; x.lineWidth = 2.4 * d; x.beginPath(); x.arc(cx, cy, 5 * d, 0, 6.2832); x.fill(); x.stroke();
        self.tag(x, d, self.words.stay, cx, cy + 25 * d, COL.hd);
      }
      x.restore();
    });
  };
  /* breathing: an arrow into the nose, out of the nose or mouth, and the seconds left */
  SP.drawAir = function (x, d) {
    this._tg = [];
    var q = this.beatAt(this.t), b = this.beats[q[0]], H = this.K.head, v = new T.Vector3(), self = this, left = Math.max(1, Math.ceil(b[1] - q[1] - 0.02)), out = b[0] === "return", still = b[0] === "hold" || b[0] === "rest";
    function at(p) { return self.proj(add(H.p, qrot(H.q, p)), v); }
    var y = out && b[5] !== "nose" ? 0.045 : 0.078, a = at([0, y, 0.15]), z = at([0, y - 0.05, 0.30]), col = still ? COL.hd : out ? COL.dn : COL.up;
    if (!still) {
      var k = 0.5 + 0.5 * Math.sin(performance.now() / 260), f = out ? a : z, t = out ? z : a, dx = t[0] - f[0], dy = t[1] - f[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hx = 9 * d, hw = 6.5 * d;
      if (L > 14 * d) {
        x.save(); x.lineCap = "round"; x.lineJoin = "round"; x.globalAlpha = 0.72 + 0.28 * k;
        x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 7 * d; x.beginPath(); x.moveTo(f[0], f[1]); x.lineTo(t[0] - ux * hx, t[1] - uy * hx); x.stroke();
        x.strokeStyle = col; x.lineWidth = 4 * d; x.beginPath(); x.moveTo(f[0], f[1]); x.lineTo(t[0] - ux * hx, t[1] - uy * hx); x.stroke();
        x.beginPath(); x.moveTo(t[0], t[1]); x.lineTo(t[0] - ux * hx - uy * hw, t[1] - uy * hx + ux * hw); x.lineTo(t[0] - ux * hx + uy * hw, t[1] - uy * hx - ux * hw); x.closePath();
        x.fillStyle = col; x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 1.4 * d; x.stroke(); x.fill(); x.restore();
      }
    }
    var lying = z[1] < a[1] - 10 * d, o = still && !lying ? a : z;      // someone lying down breathes upward: the words go above the arrow, clear of the face
    this.tag(x, d, (still ? b[4] : b[4] + " · " + b[5]).toUpperCase() + " " + left, o[0], o[1] + (lying ? -12 : 18) * d, col);
  };
  SP.tag = function (x, d, text, cx, cy, col) {
    if (!text) return;
    var tg = this._tg || (this._tg = []); if (tg.some(function (r) { return Math.abs(r[0] - cx) < 60 * d && Math.abs(r[1] - cy) < 26 * d; })) return; tg.push([cx, cy]);
    x.save(); x.font = "700 " + 11 * d + "px -apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,system-ui,sans-serif"; x.textBaseline = "middle";
    var w = x.measureText(text).width + 16 * d, h = 20 * d, a = clamp(cx - w / 2, 4 * d, this.pw - w - 4 * d), b = clamp(cy - h / 2, 4 * d, this.ph - h - 4 * d);
    rrect(x, a, b, w, h, h / 2); x.fillStyle = col; x.fill(); x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText(text, a + 8 * d, b + h / 2 + 0.5 * d); x.restore();
  };
  /* muscle names on the body, joined to the muscle by a leader line */
  SP.drawLabels = function (x, d) {
    var K = this.K, J = K.J, self = this, cp = this.cam3.position, v = new T.Vector3(), R = this.role, list = [];
    function mid(a, b, t) { t = t == null ? 0.5 : t; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function near(a, b) { return Math.hypot(a[0] - cp.x, a[1] - cp.y, a[2] - cp.z) <= Math.hypot(b[0] - cp.x, b[1] - cp.y, b[2] - cp.z) ? "L" : "R"; }
    var sd = near(J.shoulderL, J.shoulderR), hp = near(J.hipL, J.hipR);
    if (this.def.side) sd = hp = this.def.side > 0 ? "L" : "R";
    var AN = {
      chest: function () { return J.chest; }, delts: function () { return J["shoulder" + sd]; }, biceps: function () { return mid(J["shoulder" + sd], J["elbow" + sd], 0.5); },
      triceps: function () { return mid(J["shoulder" + sd], J["elbow" + sd], 0.5); }, forearms: function () { return mid(J["elbow" + sd], J["wrist" + sd], 0.5); },
      abs: function () { return J.belly; }, lats: function () { return mid(J.back, J["shoulder" + sd], 0.45); }, traps: function () { var m = mid(J.back, J.head, 0.35); return self.def.side ? mid(m, J["shoulder" + sd], 0.45) : m; },
      back: function () { return J.back; }, lowback: function () { return J.lowback; }, glutes: function () { return self.def.side ? J["hip" + hp] : J.hips; },
      quads: function () { return mid(J["hip" + hp], J["knee" + hp], 0.5); }, hams: function () { return mid(J["hip" + hp], J["knee" + hp], 0.5); }, calves: function () { return mid(J["knee" + hp], J["ankle" + hp], 0.5); }
    };
    function push(k, r) { if (AN[k] && AN[k]()) list.push({ k: k, r: r }); }
    R.p.forEach(function (k) { push(k, "mv"); }); R.h.slice(0, 3).forEach(function (k) { push(k, "hd"); }); R.s.slice(0, 2).forEach(function (k) { push(k, "as"); });
    list = list.slice(0, this.pw / d > 520 ? 7 : 5);
    if (this.pw / d < 420 && list.length > 4) { var hdN = list.filter(function (i) { return i.r === "hd"; }); list = list.filter(function (i) { return i.r !== "hd"; }).concat(hdN).slice(0, 4); }
    list.forEach(function (it) {
      var a = AN[it.k](), dx = cp.x - a[0], dy = cp.y - a[1], dz = cp.z - a[2], dl = Math.hypot(dx, dy, dz) || 1, o = [a[0] + dx / dl * 0.075, a[1] + dy / dl * 0.075, a[2] + dz / dl * 0.075];
      var s = self.proj(o, v); it.x = s[0]; it.y = s[1]; it.z = s[2]; it.t = (self.words.names[it.k] || MNAME[it.k]) + self.words[it.r];
    });
    list = list.filter(function (it) { return it.z > -1 && it.z < 1 && it.x > 6 * d && it.x < this.pw - 6 * d && it.y > 6 * d && it.y < this.ph - 6 * d; }, this);
    if (!list.length) return;
    x.save(); x.font = "700 " + 10.5 * d + "px -apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,system-ui,sans-serif"; x.textBaseline = "middle";
    var cx0 = list.reduce(function (s, i) { return s + i.x; }, 0) / list.length, h = 18 * d, gap = 3 * d;
    var hx = this.def.air ? this.proj(J.head, v)[0] - cx0 : 0, one = Math.abs(hx) > 50 * d ? +(hx < 0) : -1;      // breathing while lying down: all names on the side of the feet, so that the face stays clear
    [0, 1].forEach(function (side) {
      var col = list.filter(function (i) { return one < 0 ? (i.x <= cx0) === (side === 0) : side === one; }).sort(function (a, b) { return a.y - b.y; }), y = -1e9;
      col.forEach(function (it) {
        it.ly = Math.max(it.y, y + h + gap, 6 * d + h / 2); y = it.ly;
      });
      var over = y - (self.ph - 6 * d - h / 2); if (over > 0) { y = self.ph - 6 * d - h / 2; for (var q = col.length - 1; q >= 0; q--) { col[q].ly = Math.min(col[q].ly, y); y = col[q].ly - h - gap; } }
      col.forEach(function (it) {
        var w = x.measureText(it.t).width + 16 * d, a = side === 0 ? 6 * d : self.pw - w - 6 * d, c = COL[it.r], ex = side === 0 ? a + w : a;
        x.strokeStyle = "rgba(0,0,0,.35)"; x.lineWidth = 3.4 * d; x.beginPath(); x.moveTo(ex, it.ly); x.lineTo(it.x, it.y); x.stroke();
        x.strokeStyle = c; x.lineWidth = 1.7 * d; x.beginPath(); x.moveTo(ex, it.ly); x.lineTo(it.x, it.y); x.stroke();
        x.fillStyle = "#fff"; x.beginPath(); x.arc(it.x, it.y, 3.6 * d, 0, 6.2832); x.fill(); x.strokeStyle = c; x.lineWidth = 2 * d; x.stroke();
        rrect(x, a, it.ly - h / 2, w, h, h / 2); x.fillStyle = c; x.fill(); x.fillStyle = "#fff"; x.textAlign = "left"; x.fillText(it.t, a + 8 * d, it.ly + 0.5 * d);
      });
    });
    x.restore();
  };
  SP.resize = function () {
    var r = this.stage.getBoundingClientRect(), w = Math.max(2, Math.round(r.width * QUAL.dpr)), h = Math.max(2, Math.round(r.height * QUAL.dpr));
    if (w === this.pw && h === this.ph) return;
    this.pw = w; this.ph = h; this.cw = r.width; this.chh = r.height; this.canvas.width = w; this.canvas.height = h;
    this.cam3.aspect = w / h; this.cam3.updateProjectionMatrix();
    var vh = 15 * DEG, hh = Math.atan(Math.tan(vh) * this.cam3.aspect);
    this.fit = this.def.frame.r / Math.sin(Math.min(vh, hh)) * 1.02;
    this.dirty = true; kick();
  };
  /* point the camera goal at the current view (tour: the view of the cue being shown) */
  SP.aim = function (snap) {
    var name = this.view === "tour" ? (this.def.cues[this.cueOf(this.t)] || {}).v || "tq" : this.view;
    var v = this.views[name] || this.views.tq, g = this.goal, c = this.def.frame.c;
    g.az = v[0]; g.el = v[1]; g.d = v[2]; this.at = v[3] || null;
    if (!this.at) { g.tx = c[0]; g.ty = c[1]; g.tz = c[2]; }
    if (snap) { this.snap = true; }
    this.dirty = true;
  };
  SP.cueOf = function (t) {
    var cues = this.def.cues, i;
    if (this.def.lines) return this.beatAt(t)[0] % cues.length;        // breathing and massage: one line per beat
    if (this.view !== "tour") for (i = 0; i < cues.length; i++) if (cues[i].v === this.view) return i;
    return Math.floor(t / this.rep + 1e-6) % cues.length;
  };
  SP.setView = function (name, snap) {
    this.view = name; this.manual = false; this.cueIx = -1; this.aim(snap); this.ui(); kick();
  };
  SP.step = function (dt) {
    var moved = false, g = this.goal, c = this.cam;
    if (this.playing && !PAUSED && !this.hold) { this.t = (this.t + dt * this.speed) % this.len; moved = true; }
    if (!moved && !this.dirty && !this.camBusy) return false;
    var ci = this.cueOf(this.t);
    if (ci !== this.cueIx) { this.cueIx = ci; if (this.view === "tour" && !this.manual) this.aim(false); this.cueDirty = true; }
    /* pose */
    var u = this.phase(this.t), K = solve(poseAt(this.def, u));
    this.K = K; this.u = u; this.fig.apply(K); this.equip(K, u);
    var sg = this.segOf(this.t); this.seg = sg;
    var act = sg === "move" ? 0.55 + 0.45 * u : sg === "hold" ? 1 : sg === "return" ? 0.45 + 0.4 * u : sg === "roll" ? 0.75 : 0.3;
    this.fig.live(this.t, act); if (this.def.air) this.fig.air(u, this.def.air); if (this.heatOn) this.fig.pulse(act, 1);
    /* camera */
    if (this.at && !this.manual) { var p = K.J[this.at]; if (p) { g.tx = p[0]; g.ty = p[1]; g.tz = p[2]; } }
    var k = this.snap ? 1 : 1 - Math.exp(-dt * 4.2), da = ((g.az - c.az + 540) % 360) - 180;
    if (this.manual) { k = 1; da = 0; }
    c.az += da * k; c.el += (g.el - c.el) * k; c.d += (g.d - c.d) * k; c.tx += (g.tx - c.tx) * k; c.ty += (g.ty - c.ty) * k; c.tz += (g.tz - c.tz) * k;
    this.camBusy = !this.snap && !this.manual && (Math.abs(da) > 0.05 || Math.abs(g.el - c.el) > 0.05 || Math.abs(g.d - c.d) > 0.002 || Math.abs(g.tx - c.tx) + Math.abs(g.ty - c.ty) + Math.abs(g.tz - c.tz) > 0.003);
    this.snap = false;
    var az = c.az * DEG, el = c.el * DEG, dist = this.fit * c.d;
    this.cam3.position.set(c.tx + dist * Math.sin(az) * Math.cos(el), c.ty + dist * Math.sin(el), c.tz + dist * Math.cos(az) * Math.cos(el));
    this.cam3.lookAt(c.tx, c.ty, c.tz);
    this.dirty = false;
    return true;
  };
  SP.busy = function () { return (this.playing && !PAUSED && !this.hold) || this.camBusy || this.dirty; };
  SP.overlay = function () {
    var f = Math.min(this.nf - 1, Math.floor(this.t * this.fps)), cue = this.def.cues[this.cueIx] || {}, x = this.ctx, self = this;
    if (this.$frame) this.$frame.textContent = (f + 1) + " / " + this.nf;
    if (this.$scrub && !this.hold) this.$scrub.value = f;
    if (this.$ph) this.$ph.style.left = ((this.t % this.rep) / this.rep * 100).toFixed(2) + "%";
    var pos = this.beats ? this.beats[this.beatAt(this.t)[0]][4].toUpperCase() : this.u > 0.5 ? "END" : "START";
    if (this.$pos.textContent !== pos) this.$pos.textContent = pos;
    if (this.cueDirty) {
      this.cueDirty = false;
      this.$cue.querySelector("span").textContent = cue.t || "";
      this.$cue.style.display = cue.t ? "" : "none";
    }
    if (!this.o.mini && this.K) {
      var dd = QUAL.dpr;
      if (this.heatOn && this.cw >= 280) this.drawLabels(x, dd);
      if (this.motionOn) { if (this.def.air) this.drawAir(x, dd); else this.drawMotion(x, dd); }
    }
    /* pins on the body parts the cue is about */
    if (cue.pins && this.K && !this.o.nopins) {
      var v = new T.Vector3(), pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260), d = QUAL.dpr;
      cue.pins.forEach(function (name) {
        var p = self.K.J[name]; if (!p) return;
        v.set(p[0], p[1], p[2]).project(self.cam3);
        if (v.z > 1 || v.z < -1) return;
        var px = (v.x * 0.5 + 0.5) * self.pw, py = (-v.y * 0.5 + 0.5) * self.ph;
        x.beginPath(); x.arc(px, py, (9 + pulse * 5) * d, 0, 6.2832); x.strokeStyle = self.accent; x.globalAlpha = 0.85 - pulse * 0.45; x.lineWidth = 2 * d; x.stroke();
        x.globalAlpha = 1; x.beginPath(); x.arc(px, py, 4.2 * d, 0, 6.2832); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 2.2 * d; x.strokeStyle = self.accent; x.stroke();
      });
    }
  };
  SP.ui = function () {
    if (this.o.mini) return;
    var self = this, on = this.playing && !PAUSED;
    this.$play.innerHTML = on ? IC.pause : IC.play; this.$play.setAttribute("aria-label", on ? "Pause the demo" : "Play the demo");
    [].forEach.call(this.el.querySelectorAll(".g3-views button[data-v]"), function (b) { var a = !self.manual && b.getAttribute("data-v") === self.view; b.classList.toggle("on", a); b.setAttribute("aria-pressed", String(a)); });
    var hb = this.el.querySelector(".g3-heat"); hb.classList.toggle("on", this.heatOn); hb.setAttribute("aria-pressed", String(this.heatOn));
    var mb = this.el.querySelector(".g3-mot"); mb.classList.toggle("on", this.motionOn); mb.setAttribute("aria-pressed", String(this.motionOn));
    this.el.querySelector(".g3-speed").textContent = this.speed === 1 ? "1×" : this.speed === 0.5 ? "½×" : "¼×";
  };
  SP.seek = function (f) { this.t = clamp(f, 0, this.nf - 1) / this.fps + 1e-4; this.dirty = true; kick(); };
  SP.bind = function () {
    var self = this, el = this.el, cv = this.canvas, pts = {}, np = 0, pinch = 0;
    cv.style.touchAction = "pan-y";
    function grab() { if (!self.manual) { self.manual = true; self.goal = extend(self.cam, {}); self.at = null; self.ui(); } }
    cv.addEventListener("pointerdown", function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; np = Object.keys(pts).length; pinch = 0;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.classList.add("g3-touched");
    });
    cv.addEventListener("pointermove", function (e) {
      var p = pts[e.pointerId]; if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (np >= 2) {
        var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]], dd = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) { grab(); self.cam.d = self.goal.d = clamp(self.cam.d * pinch / dd, 0.18, 1.6); }
        pinch = dd;
      } else {
        if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
        grab();
        self.cam.az = self.goal.az = self.cam.az - dx * 0.45;
        self.cam.el = self.goal.el = clamp(self.cam.el + dy * 0.32, -8, 88);
      }
      self.dirty = true; kick();
    });
    function up(e) { delete pts[e.pointerId]; np = Object.keys(pts).length; pinch = 0; }
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("lostpointercapture", up);
    cv.addEventListener("wheel", function (e) {
      if (!e.ctrlKey && !self.expanded) return;
      e.preventDefault(); grab();
      self.cam.d = self.goal.d = clamp(self.cam.d * Math.exp(e.deltaY * 0.0022), 0.18, 1.6); self.dirty = true; kick();
    }, { passive: false });
    cv.addEventListener("dblclick", function () { self.setView("tour"); });
    this.$play.addEventListener("click", function () { self.playing = !(self.playing && !PAUSED); if (PAUSED && self.playing) setPaused(false); self.ui(); kick(); });
    el.querySelector(".g3-prev").addEventListener("click", function () { self.playing = false; self.seek(Math.floor(self.t * self.fps) - 1); self.ui(); });
    el.querySelector(".g3-next").addEventListener("click", function () { self.playing = false; self.seek((Math.floor(self.t * self.fps) + 1) % self.nf); self.ui(); });
    el.querySelector(".g3-speed").addEventListener("click", function () { self.speed = self.speed === 1 ? 0.5 : self.speed === 0.5 ? 0.25 : 1; self.ui(); });
    this.$scrub.addEventListener("input", function () { self.hold = true; self.seek(+self.$scrub.value); });
    function rel2() { self.hold = false; kick(); }
    this.$scrub.addEventListener("change", rel2); this.$scrub.addEventListener("pointerup", rel2); this.$scrub.addEventListener("blur", rel2);
    el.querySelector(".g3-views").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("g3-heat")) { self.heatOn = !self.heatOn; self.fig.heat(self.role.p, self.role.s, self.accent, self.heatOn, self.role.h); self.dirty = true; self.ui(); kick(); return; }
      if (b.classList.contains("g3-mot")) { self.motionOn = !self.motionOn; self.dirty = true; self.ui(); kick(); return; }
      self.setView(b.getAttribute("data-v"));
    });
    el.querySelector(".g3-exp").addEventListener("click", function () { self.expand(!self.expanded); });
    this.onKey = function (e) { if (e.key === "Escape" && self.expanded) self.expand(false); };
    document.addEventListener("keydown", this.onKey);
  };
  SP.expand = function (on) {
    this.expanded = on; this.el.classList.toggle("g3-full", on); document.documentElement.classList.toggle("g3-lock", on);
    this.canvas.style.touchAction = on ? "none" : "pan-y";
    var b = this.el.querySelector(".g3-exp"); b.innerHTML = on ? IC.shrink : IC.exp; b.setAttribute("aria-label", on ? "Close the expanded 3D view" : "Expand the 3D view");
    this.resize(); this.dirty = true; kick();
  };
  SP.destroy = function () {
    if (this.ro) this.ro.disconnect();
    if (io) io.unobserve(this.el);
    if (this.onKey) document.removeEventListener("keydown", this.onKey);
    if (this.expanded) document.documentElement.classList.remove("g3-lock");
    this.fig.dispose();
  };

  function setPaused(p) { PAUSED = !!p; STAGES.forEach(function (s) { s.ui(); }); if (!PAUSED) kick(); }
  function prune() {
    STAGES = STAGES.filter(function (s) { if (s.el.isConnected) return true; s.destroy(); return false; });
  }
  /* mount a demo into `el`. Resolves to the stage, or rejects when 3D cannot run here. */
  function mount(el, id, o) {
    if (!MOVES[id]) return Promise.reject(new Error("no 3D demo for " + id));
    if (!webglOK()) { SOFT = true; QUAL.dpr = 1; }
    return load().then(function () {
      if (!el.isConnected) throw new Error("gone");
      if (!io && window.IntersectionObserver) {
        io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { for (var i = 0; i < STAGES.length; i++) if (STAGES[i].el === e.target) { STAGES[i].visible = e.isIntersecting; if (e.isIntersecting) { STAGES[i].dirty = true; kick(); } } });
        }, { rootMargin: "120px" });
      }
      prune();
      var st = new Stage(el, id, o);
      if (!io) st.visible = true;
      STAGES.push(st); kick();
      return st;
    });
  }

  /* what the renderer managed on this device: frames drawn, mean frame time, quality it settled on */
  function stats() {
    return { ok: 1, soft: SOFT ? 1 : 0, ss: QUAL.ss, cap: QUAL.cap, err: STAT.err || "", src: STAT.src, gl: STAT.gl, n: STAT.n, ms: STAT.n ? Math.round(STAT.sum / STAT.n * 1000) : 0, slow: STAT.slow, q: QUAL.dpr, sh: QUAL.shadows ? 1 : 0, st: STAGES.length };
  }
  window.Gym3D = { has: function (id) { return !!MOVES[id] && id !== "stand"; }, mount: mount, prune: prune, setPaused: setPaused, load: load, stats: stats,
    _: { sw: function () { return SW; }, swRender: swRender, solve: solve, mixPose: mixPose, poseAt: poseAt, MOVES: MOVES, B: B, hug: hug, stages: function () { return STAGES; }, qrot: qrot, sub: sub, len: len } };
})();
