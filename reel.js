/* Gym Tracker — the form-video reel: YouTube clips in a full-screen, swipeable player that stays inside the page.
   Reel.open({ title, clips, query, onopen, onclose })
     clips    [[YouTube id, 1 = vertical or 0 = wide, creator]…] (videos.js)
     query    what the "Search on YouTube" link looks for when YouTube can't be reached
   Only the clip on screen has a player; the others show their picture. The player is YouTube's own, with nothing laid over it. */
(function () {
  "use strict";
  var API = "https://www.youtube.com/iframe_api", HOST = "https://www.youtube-nocookie.com", PIC = "https://i.ytimg.com/vi/";
  var $ = function (s) { return document.querySelector(s); };
  var IC = function (p) { return '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' + p + "</svg>"; };
  var ON = IC('<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'), OFF = IC('<path d="M16 9.5l5 5M21 9.5l-5 5"/>');
  var o = null, slides = [], cur = -1, aim = 0, player = null, ready = false, sound = false, since = 0, run = 0, opener = null, pushed = false, api = null, moveT = null;

  /* ───────────── YouTube's player script, fetched the first time a video is wanted ───────────── */
  function load() {
    if (api) return api;
    api = new Promise(function (yes, no) {
      if (window.YT && window.YT.Player) { yes(window.YT); return; }
      var s = document.createElement("script"), t = setTimeout(fail, 12000);
      function fail() { clearTimeout(t); s.remove(); api = null; no(new Error("YouTube did not load")); }
      window.onYouTubeIframeAPIReady = function () { clearTimeout(t); yes(window.YT); };
      s.src = API; s.onerror = fail; document.head.appendChild(s);
    });
    return api;
  }

  /* ───────────── the clip on screen ───────────── */
  function stop() {
    run++;
    if (player) { try { if (ready && Date.now() - since > 1500) sound = !player.isMuted(); player.destroy(); } catch (e) { /* already gone */ } player = null; }      // a speaker tapped on the video itself carries over to the next clip
    ready = false; slides.forEach(function (s) { s.hold.innerHTML = ""; });
  }
  function play(i) {
    if (i === cur || !slides[i]) return;
    stop(); cur = aim = i; draw();
    var s = slides[i], my = run, box = document.createElement("div"), late = setTimeout(function () { if (my === run && !ready) failed(s, true); }, 14000);
    s.note.hidden = true; s.hold.appendChild(box);
    load().then(function (YT) {
      if (my !== run) return;
      player = new YT.Player(box, {
        host: HOST, videoId: s.id, width: "100%", height: "100%",
        playerVars: { autoplay: 1, mute: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: function () { if (my !== run) return; ready = true; since = Date.now(); clearTimeout(late); player.getIframe().title = o.title + ", video by " + s.by; player.playVideo(); if (sound) setSound(true); draw(); },
          onStateChange: function (e) { if (my === run && e.data === 0) { player.seekTo(0); player.playVideo(); } },      // like any reel, it starts over when it ends
          onError: function () { if (my === run) { clearTimeout(late); failed(s, false); } }
        }
      });
    }, function () { if (my === run) { clearTimeout(late); failed(s, true); } });
  }
  /* one clip that can't be played: say so and move on. No YouTube at all: say so and offer a way out */
  function failed(s, all) {
    var i = cur, my; stop(); my = run; s.bad = true;
    s.note.innerHTML = all ? "<b>YouTube isn’t loading.</b><span>Check your connection, then try again.</span>" +
      '<button class="btn primary" data-reel="retry">Try again</button><a href="https://www.youtube.com/results?search_query=' + encodeURIComponent(o.query) + '" target="_blank" rel="noopener noreferrer">Search on YouTube instead</a>'
      : "<b>This video can’t be played here.</b><span>" + (i < slides.length - 1 ? "Moving on to the next one." : "Go back for the others.") + "</span>";
    s.note.hidden = false;
    if (!all && i < slides.length - 1) setTimeout(function () { if (my === run) go(i + 1); }, 1300);
  }
  function setSound(on) {
    sound = on; draw();
    if (!player || !ready) return;
    if (!on) { player.mute(); return; }
    var my = run; player.unMute(); player.playVideo();
    /* some phones only allow sound after a tap on the video itself: keep it playing silently and say so */
    setTimeout(function () {
      if (my !== run || !player || !player.getPlayerState || player.getPlayerState() === 1 || player.getPlayerState() === 3) return;
      player.mute(); player.playVideo(); sound = false; draw();
      $("#reelN").textContent = "For sound, tap the speaker on the video";
    }, 900);
  }

  /* ───────────── moving between clips ───────────── */
  function go(i) {
    if (!slides[i]) return;
    aim = i;      // quick taps count from where the reel is heading, not from the clip still on screen
    var l = $("#reelL"); l.scrollTo({ top: i * l.clientHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function settle() { var l = $("#reelL"); aim = Math.round(l.scrollTop / Math.max(1, l.clientHeight)); play(aim); }
  function draw() {
    var n = slides.length, b = $('[data-reel="sound"]');
    $("#reelN").textContent = "Video " + (cur + 1) + " of " + n + (cur < n - 1 ? (matchMedia("(pointer: coarse)").matches ? " · swipe" : " · scroll") + " for the next" : "");
    $("#reelBy").innerHTML = "Video by <b></b>"; $("#reelBy b").textContent = slides[cur] ? slides[cur].by : "";
    b.innerHTML = sound ? ON : OFF; b.setAttribute("aria-pressed", String(sound)); b.title = sound ? "Turn sound off" : "Turn sound on"; b.setAttribute("aria-label", b.title);
    $('[data-reel="prev"]').disabled = cur <= 0; $('[data-reel="next"]').disabled = cur >= n - 1;
  }

  /* ───────────── opening and closing ───────────── */
  function open(opts) {
    if (o || !opts.clips.length) return;
    o = opts; opener = document.activeElement; cur = -1;
    var l = $("#reelL"); l.innerHTML = "";
    slides = o.clips.map(function (c) {
      var el = document.createElement("section");
      el.className = "reel-s"; el.innerHTML = '<div class="reel-v' + (c[1] ? " tall" : "") + '"><img src="' + PIC + c[0] + '/hqdefault.jpg" alt=""><div class="reel-p"></div><div class="reel-x" hidden></div></div>';
      el.querySelector("img").onerror = function () { this.remove(); };
      l.appendChild(el);
      return { id: c[0], by: c[2], hold: el.querySelector(".reel-p"), note: el.querySelector(".reel-x") };
    });
    $("#reelT").textContent = o.title;
    $("#reel").hidden = false; document.documentElement.classList.add("g3-lock"); others(true);
    l.scrollTop = 0; play(0);
    try { history.pushState({ reel: 1 }, ""); pushed = true; } catch (e) { pushed = false; }      // so that Back closes the reel instead of leaving the plan
    $('[data-reel="close"]').focus({ preventScroll: true });
    if (o.onopen) o.onopen();
  }
  function close() { if (pushed) { pushed = false; history.back(); } else shut(); }
  function shut() {
    if (!o) return;
    var done = o.onclose; pushed = false; clearTimeout(moveT);
    stop(); o = null; slides = []; $("#reelL").innerHTML = "";
    $("#reel").hidden = true; document.documentElement.classList.remove("g3-lock"); others(false);
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    if (done) done();
  }
  /* everything behind the reel is out of reach while it is open */
  function others(off) { Array.prototype.forEach.call(document.body.children, function (c) { if (c.id !== "reel" && c.tagName !== "SCRIPT") c.inert = off; }); }

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-reel]"); if (!b || !o) return;
    var a = b.getAttribute("data-reel");
    if (a === "close") close();
    else if (a === "prev") go(aim - 1);
    else if (a === "next") go(aim + 1);
    else if (a === "sound") setSound(!sound);
    else if (a === "retry") { var i = cur; cur = -1; play(i); }
  });
  document.addEventListener("keydown", function (ev) {
    if (!o) return;
    if (ev.key === "Escape") close();
    else if (ev.key === "ArrowDown" || ev.key === "PageDown") { ev.preventDefault(); go(aim + 1); }
    else if (ev.key === "ArrowUp" || ev.key === "PageUp") { ev.preventDefault(); go(aim - 1); }
  });
  window.addEventListener("popstate", shut);
  window.addEventListener("resize", function () { var l = $("#reelL"); if (o && slides[cur]) l.scrollTo({ top: cur * l.clientHeight, behavior: "auto" }); });
  document.addEventListener("visibilitychange", function () { if (document.hidden && player && ready) player.pauseVideo(); });
  $("#reelL").addEventListener("scroll", function () { if (!o) return; clearTimeout(moveT); moveT = setTimeout(settle, 140); }, { passive: true });
  /* fetch the player script as the finger goes down, so the first video starts sooner */
  document.addEventListener("pointerdown", function (ev) { if (ev.target.closest('[data-act="reel"]')) load().then(null, function () { /* reported when the reel opens */ }); }, { passive: true });

  window.Reel = { open: open };
})();
