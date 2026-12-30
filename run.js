/* Gym Tracker — the Running plan: from the first minutes to 10 km without stopping, then 10 km faster.
   Six workouts and one rest day a week. The three levels are three stages: 16, 12 and 12 weeks.

   CARDS   the cards of the running days, with the fields explained in data.js and plans.js. They need no weights:
           what to do on the day comes from the week tables below, as `ses` (see "one workout")
   STAGES  one table per level. A row of `sat` (the long run) may be at most 10% longer than the longest one of the four weeks
           before it, in time and in distance, for every beginner pace from 6:30 to 8:00 per km. Keep that when you change a number.
           Ways to write a workout:
             [8, 1.5, 2]          8 times 1½ minutes, 2 minutes between them (walking for beginners, jogging later)
             [1, 30]              30 minutes without a break
             [20, 3, "quick"]     20 minutes easy, with 3 quicker minutes in it
             ["hill", 8, 0.75]    8 times 45 seconds uphill, back down as the break
             5.5                  kilometres (for walks: minutes)
   G.paces turns a 5 km or 10 km time into training speeds (Daniels and Gilbert's formulas, the ones behind "VDOT") */
(function () {
  "use strict";
  var G = window.GYM, X = G.X;

  /* ───────────────────────── the cards ───────────────────────── */
  var INDOOR = ["machine", "Treadmill Run", "Treadmill", "Rain, heat or ice outside? Same minutes, same effort. An incline of about 1% feels closest to the road.", "treadmill_run"];
  var INCLINE = ["machine", "Incline Walk", "Treadmill", "Much less impact than running. Walk briskly at 4–8% incline for the same minutes.", "incline_walk"];
  var BIKE = ["machine", "Exercise Bike", "Stationary Bike", "No impact at all, good for sore legs. Ride for the same minutes at the same effort.", "bike_ride"];
  var CARDS = {
    brisk_walk: {
      n: "Brisk Walk", eq: "Outdoors or treadmill",
      st: ["Walk at your normal speed for 2 minutes.", "Speed up until you breathe faster but can still talk.", "Land on your heel, roll over the foot, push off with the toes.", "Bend your elbows and swing your arms.", "Slow down for the last 2 minutes."],
      ok: ["Tall, eyes ahead", "Quick steps, not extra-long ones", "Low, relaxed shoulders", "Breathing faster, talking still possible"],
      no: ["Strolling with your hands in your pockets", "Reaching too far with each step", "Looking down at your phone", "Turning it into a run: today your legs recover"],
      alt: [INCLINE, BIKE]
    },
    run_walk: {
      n: "Run / Walk", eq: "Outdoors or treadmill · flat", mv: "easy_run",
      st: ["Start the timer. It begins with a 5-minute brisk walk.", "Then follow it: run, walk, repeat.", "Run slowly enough to talk in full sentences.", "Keep walking in the breaks, don’t stand still.", "Walk for 5 minutes at the end."],
      ok: ["Slow, relaxed running", "Short, light steps", "The foot lands close to under your body", "A walk break before you feel tired"],
      no: ["Running the first minutes too fast", "Skipping walk breaks because you feel good", "Long, heavy steps", "Running through sharp pain"],
      alt: [INDOOR, INCLINE, BIKE]
    },
    steady_run: {
      n: "Steady Run", eq: "Outdoors or treadmill · flat", mv: "easy_run",
      st: ["Start the timer and walk briskly for 5 minutes.", "Run the whole time at a speed where you can still talk.", "Getting out of breath? Slow down before you stop.", "Walk for 5 minutes at the end."],
      ok: ["A slow start and an even pace", "Talking is possible", "Short, light steps", "Deep, steady breaths"],
      no: ["Starting too fast", "Stopping as soon as it gets hard: slow down first", "Holding your breath", "Tight fists and raised shoulders"],
      alt: [INDOOR, INCLINE, BIKE]
    },
    quick_run: {
      n: "Run with Quick Minutes", eq: "Outdoors or treadmill · flat", mv: "easy_run",
      st: ["Start the timer and walk briskly for 5 minutes.", "Do the drills below for 4 minutes.", "Run easily until the timer says “Quicker”.", "Run a little faster for 1 minute, then slow down again. It is not a sprint.", "Walk for 5 minutes at the end."],
      ok: ["A little faster, but still smooth", "Quicker steps, not longer ones", "Every quick minute at the same speed", "Easy running in between"],
      no: ["Sprinting", "Stopping after a quick minute: slow down instead", "Skipping the warm-up walk", "Quick minutes on sore legs: just run easily today"],
      alt: [INDOOR, INCLINE, BIKE]
    },
    easy_run: {
      n: "Easy Run", eq: "Outdoors or treadmill",
      st: ["Start slower than you think. Jog the first 5 minutes.", "Settle into a pace where you can chat in full sentences.", "Keep your steps short and light.", "Slow down uphill, so that the effort stays the same.", "Walk for 3–5 minutes at the end."],
      ok: ["You could chat the whole way", "Relaxed face, hands and shoulders", "Short, light steps", "You finish feeling you could do more"],
      no: ["Racing your last time", "Getting faster and faster", "Long steps that land far out in front", "Running easy days too hard: it spoils the hard days"],
      alt: [INDOOR, BIKE]
    },
    recovery_run: {
      n: "Recovery Run", eq: "Soft or flat ground", mv: "easy_run",
      st: ["Go by feel and forget the watch.", "Run slower than on your easy days.", "Walk any time you like.", "Legs still heavy after 10 minutes? Switch to a walk or the bike."],
      ok: ["The slowest run of the week", "You could sing", "Short steps, soft landings", "You feel fresher afterwards"],
      no: ["Chasing a pace", "Hills and sprints", "Running with pain", "Doing more than planned"],
      alt: [BIKE, INCLINE]
    },
    long_run: {
      n: "Long Run", eq: "Flat or gently rolling route", mv: "easy_run",
      st: ["Eat something light 1–2 hours before.", "Start very easy for the first 10 minutes.", "Hold a pace where you can chat in full sentences.", "Out for more than an hour, or in the heat? Bring water.", "Walk for 5 minutes at the end, then stretch."],
      ok: ["Easy from the first minute to the last", "The same light steps at the end as at the start", "A pace you could keep for longer", "Slow enough to finish strong"],
      no: ["Running it at your 10 km speed", "Adding extra because you feel good", "Trying new shoes or new food today", "Going straight to the sofa: walk and stretch first"],
      alt: [INDOOR, BIKE]
    },
    first_10k: {
      n: "10 km Without Stopping", eq: "A flat route you know", mv: "easy_run",
      st: ["Eat what you always eat, 2–3 hours before.", "Walk briskly for 5 minutes. Then start the timer.", "Run the first 2 km slower than you want to.", "Then hold an easy, even pace. Out of breath? Slow down, don’t stop.", "Walk for 10 minutes at the end, then eat and drink."],
      ok: ["Slow and even from start to finish", "Talking is possible", "Short, light steps", "Relaxed shoulders and hands"],
      no: ["Starting too fast", "New shoes or new food today", "Hard training in the two days before", "Running through sharp pain"],
      alt: [INDOOR]
    },
    tempo_run: {
      n: "Tempo Run", eq: "Flat route or treadmill",
      st: ["Start the timer and jog easily for 10 minutes.", "Speed up to strong but in control: a few words at a time.", "Hold that speed for the whole block.", "Jog slowly for 2 minutes between the blocks.", "Jog easily at the end until the timer is done."],
      ok: ["The same speed from start to finish", "You finish tired, not empty", "Quick, light feet", "Deep, steady breaths"],
      no: ["Starting too fast and fading", "Turning it into a race", "Tight fists and raised shoulders", "Skipping the easy warm-up"],
      alt: [INDOOR, BIKE]
    },
    fast_run: {
      n: "Intervals", eq: "Flat path, track or treadmill",
      st: ["Start the timer and jog easily for 10 minutes. Then do the drills below.", "Run fast but smooth until the timer changes.", "Jog slowly in the breaks until you can talk again.", "Run every repeat at the same speed.", "Jog easily at the end until the timer is done."],
      ok: ["The last repeat is as fast as the first", "Tall, even when you get tired", "Arms drive straight forward and back", "You could do one more at the end"],
      no: ["Sprinting the first one", "Standing still in the breaks", "Reaching forward with your feet", "Fast running on sore or tired legs"],
      alt: [INDOOR, BIKE]
    },
    hill_run: {
      n: "Hill Repeats", eq: "Hill of 4–8%, or a treadmill incline",
      st: ["Start the timer and jog easily to a hill for 10 minutes. Then do the drills below.", "Run up strong, with short steps and high knees.", "Lean into the hill with your whole body.", "Walk or jog back down slowly. That is your break.", "Jog easily at the end until the timer is done."],
      ok: ["Even effort from bottom to top", "Eyes a few metres ahead", "Push off from the balls of your feet", "Arms help you up"],
      no: ["Racing the first one", "Folding at the waist", "Long steps", "Running fast downhill"],
      alt: [INDOOR, INCLINE, BIKE]
    },
    stride_run: {
      n: "Strides", eq: "80–100 m of flat, even path",
      st: ["Do them right after your easy run.", "Speed up smoothly for 5 seconds.", "Stay fast but relaxed for 10 seconds.", "Ease off over the last 5 seconds.", "Walk until you breathe calmly, then go again."],
      ok: ["Fast, but never all-out", "Tall, hips high", "Light, on the front of the foot", "A full break between them"],
      no: ["Sprinting at 100%", "Starting cold", "Cutting the breaks short", "Tight neck and fists"],
      alt: []
    },
    race_run: {
      n: "10 km Time Trial", eq: "A flat route you know, or a race", mv: "tempo_run",
      st: ["Warm up with 10 minutes easy and 3 short strides. Then start the timer.", "Run the first 2 km a little slower than you want to.", "Find your speed and hold it from km 3 to 7.", "From km 8 on, use what is left.", "Walk for 10 minutes, then eat and drink."],
      ok: ["Even pace, or a little faster at the end", "Clothes and shoes you know", "Relaxed shoulders and hands", "Log your time: it updates your speeds"],
      no: ["Starting with the fastest runners", "New shoes or new food today", "Hard training in the two days before", "Racing when you are ill or in pain"],
      alt: [INDOOR]
    },
    drill_march: {
      n: "Knee March", eq: "20 m, flat", mv: "drill_march",
      st: ["Stand tall on the balls of your feet.", "Lift one knee to hip height, toes pulled up.", "Bring the opposite arm forward.", "Put the foot down under your body and lift the other knee.", "March for 20 m, walk back, repeat."],
      ok: ["The standing leg is straight", "Hips stay high and level", "Toes point up", "Slow and exact"],
      no: ["Leaning back", "Kicking the foot forward", "Rushing", "Same arm and same leg together"], alt: []
    },
    drill_knees: {
      n: "High Knees", eq: "20 m, flat", mv: "drill_knees",
      st: ["Jog with very small, quick steps.", "Bring each knee up to hip height.", "Land light on the balls of your feet.", "Move forward slowly for 20 m.", "Walk back, repeat."],
      ok: ["Upright, core tight", "Quick, quiet feet", "Arms at 90°, in time with the legs", "Knees up in front, not to the sides"],
      no: ["Leaning back", "Heavy landings", "Racing forward", "Dropping the knees when you get tired"], alt: []
    },
    drill_heels: {
      n: "Butt Kicks", eq: "20 m, flat", mv: "drill_heels",
      st: ["Jog forward slowly with small steps.", "Pull each heel up toward your glutes.", "Keep the knees pointing down, just in front of you.", "Land light on the balls of your feet.", "Go 20 m, walk back, repeat."],
      ok: ["Tall, a slight lean forward", "The heel travels up, not back", "Quick rhythm", "Relaxed arms at 90°"],
      no: ["Bending at the waist", "Swinging the whole leg back", "Heavy landings", "Long steps"], alt: []
    }
  };
  Object.keys(CARDS).forEach(function (id) {
    var e = CARDS[id]; e.img = e.mv || id; e.ar = 0.94; e.still = 1; e.t = [1, 1, 1]; e.ends = /^drill/.test(id) ? ["Left", "Right"] : ["Land", "Push off"]; e.r = 30; X[id] = e;
    e.km = /run|10k/.test(id) && id !== "stride_run" ? 1 : 0;      // counts for the kilometres you ran
  });

  /* ───────────────────────── the weeks ───────────────────────── */
  var STAGES = [
    {
      goal: "10 km without stopping", easy: [6, 12],
      about: "From your first running minutes to 10 km without stopping, in 16 weeks. Start here if you can walk briskly for 40 minutes.",
      mon: [25, 25, 30, 30, 30, 25, 35, 35, 35, 40, 40, 30, 40, 40, 35, 25],
      tue: [[8, 1, 2], [8, 1.5, 1.5], [7, 2, 1.5], [6, 3, 1.5], [5, 4, 1.5], [4, 4, 1.5], [4, 5, 2], [3, 7, 2], [18, 2, "quick"], [22, 4, "quick"], [24, 5, "quick"], [20, 3, "quick"], [28, 6, "quick"], [30, 6, "quick"], [26, 5, "quick"], [20, 3, "quick"]],
      thu: [[8, 1, 2], [8, 1.5, 1.5], [7, 2, 1.5], [5, 4, 1.5], [4, 5, 2], [3, 5, 2], [2, 10, 2], [1, 15], [1, 20], [1, 25], [1, 30], [1, 20], [1, 35], [1, 40], [1, 30], [1, 20]],
      fri: [20, 20, 20, 25, 25, 20, 25, 25, 30, 30, 30, 25, 30, 30, 20, 15],
      sat: [[11, 1, 2], [11, 1.5, 1.5], [10, 2, 1.5], [8, 3, 1.5], [7, 4, 1.5], [5, 4, 1.5], [6, 5, 2], [5, 7, 2], [4, 10, 2], [4, 11, 2], [3, 17, 1.5], [1, 30], [2, 29, 1], [2, 32, 1.5], [1, 72], 10]
    },
    {
      goal: "a faster 10 km", easy: [4, 8],
      about: "Run 10 km faster in 12 weeks, on about 25–40 km a week. Start here if you can already run 8 km without stopping.",
      mon: [5, 5, 5.5, 4, 6, 6, 6.5, 5, 6.5, 7, 5.5, 4], strides: [4, 4, 5, 4, 5, 6, 6, 4, 6, 6, 5, 3],
      tue: [[8, 1, 1], [5, 2, 2], ["hill", 8, 0.75], [6, 1, 1.5], [6, 2, 1.5], [5, 3, 2], ["hill", 10, 0.75], [4, 2, 2], [5, 3, 2], [4, 4, 2.5], [6, 2, 2], [5, 1, 2]],
      thu: [[2, 8], [2, 10], [1, 20], [1, 15], [2, 12], [1, 25], [2, 15], [1, 15], [1, 30], [2, 16], [1, 20], [1, 10]],
      fri: [3, 3, 3.5, 3, 4, 4, 4, 3, 4.5, 4.5, 3.5, 3],
      sat: [8, 8.5, 9, 7, 9.5, 10, 11, 8, 12, 13, 9, 10]
    },
    {
      goal: "your best 10 km", easy: [4, 8],
      about: "Your best 10 km in 12 weeks, on about 40–60 km a week. Start here if you run 40 km a week or more, and 13 km in one go.",
      mon: [8, 8, 9, 7, 9, 9, 10, 7, 10, 10, 8, 6], strides: [6, 6, 6, 5, 8, 8, 8, 5, 8, 8, 6, 4],
      tue: [[10, 1, 1], [6, 3, 2], ["hill", 10, 1], [6, 2, 2], [5, 4, 2.5], [12, 1, 1], ["hill", 12, 1], [5, 3, 2], [5, 4, 2.5], [4, 5, 3], [6, 2, 1.5], [5, 1, 2]],
      thu: [[1, 20], [1, 25], [2, 15], [1, 20], [1, 30], [2, 18], [2, 20], [1, 20], [1, 40], [2, 20], [1, 25], [1, 10]],
      fri: [6, 6, 6, 5, 7, 7, 7, 5, 8, 8, 6, 4],
      sat: [14, 15, 16, 12, 16, 17, 18, 13, 18, 19, 13, 10]
    }
  ];

  /* ───────────────────────── one workout ─────────────────────────
     ses: { dose, sub    the workout in words, big and small
            min, km      about how long and how far in all
            eff          effort of 10 and what it feels like
            when         where a short card fits in
            z            which of your speeds applies: "easy", "tempo" or "fast"
            blocks       the steps of the timer: [kind, seconds, word]. Without blocks the timer counts up
            log          "km" = kilometres and minutes, "tick" = only a check mark per set } */
  var SPEED = [{ walk: 10.7, drill: 20, run: 7.25, quick: 6.4 }, { walk: 10.7, drill: 20, easy: 6.5, tempo: 5.4, fast: 4.95 }, { walk: 10.7, drill: 20, easy: 5.5, tempo: 4.6, fast: 4.2 }];      // minutes per km, only for the "about … km" and "about … min"
  var FEEL = {
    walk: [3, "You breathe faster but can talk"], stroll: [2, "Relaxed, a bit faster than strolling"], run: [4, "Slow enough to talk in full sentences"], easy: [4, "You can chat in full sentences"], recovery: [2, "Very easy, you could sing"],
    tempo: [7, "Strong, a few words at a time"], fast: [8, "Hard, one or two words at a time"], stride: [8, "Fast but relaxed"], race: [9, "The hardest pace you can hold evenly"], drill: [4, "Light and exact"]
  };
  function mins(m) { return m < 1 ? Math.round(m * 60) + " s" : Math.floor(m) + (m % 1 ? "½" : "") + " min"; }
  function near(x) { return Math.round(x * 2) / 2; }
  function sets(n, a, b) { var out = [], i; for (i = 0; i < n; i++) { out.push(a); if (b && i < n - 1) out.push(b); } return out; }
  /* blocks → minutes and kilometres */
  function timed(lv, s) {
    var sec = 0, km = 0; s.blocks.forEach(function (b) { sec += b[1]; km += b[1] / 60 / (SPEED[lv][b[0]] || SPEED[lv].easy || SPEED[lv].run); });
    s.min = Math.round(sec / 60); s.km = near(km); s.log = "km"; return s;
  }
  function byKm(lv, km, eff, z) { return { dose: km + " km", sub: "", km: km, min: Math.round(km * (SPEED[lv].easy || SPEED[lv].run) * (eff === "recovery" ? 1.1 : 1) / 5) * 5, eff: FEEL[eff], z: z, log: "km" }; }
  function walk(m, easy) { return timed(0, { dose: m + " min", sub: easy ? "Easy pace" : "Brisk pace", eff: easy ? FEEL.stroll : FEEL.walk, blocks: [["walk", m * 60, "Walk"]] }); }
  var DRILLS = ["drill", 240, "Drills"];
  function runWalk(r, drills) {
    var W = [["walk", 300, "Warm-up walk"]].concat(drills ? [DRILLS] : []), E = ["walk", 300, "Cool-down walk"], q, i;
    if (r[2] === "quick") {
      for (q = [["run", (r[0] - 3 * r[1]) * 60, "Run easy"]], i = 0; i < r[1]; i++) q.push(["quick", 60, "Quicker"], ["run", 120, "Run easy"]);
      return timed(0, { dose: r[0] + " min run", sub: "with " + r[1] + " × 1 min a little quicker", eff: [5, "Easy, and a bit harder in the quick minutes"], blocks: W.concat(q, [E]) });
    }
    if (r[0] === 1) return timed(0, { dose: r[1] + " min run", sub: "without stopping", eff: FEEL.run, blocks: W.concat([["run", r[1] * 60, "Run"], E]) });
    return timed(0, { dose: r[0] + " × " + mins(r[1]) + " run", sub: mins(r[2]) + " walk in between", eff: FEEL.run, blocks: W.concat(sets(r[0], ["run", r[1] * 60, "Run"], ["walk", r[2] * 60, "Walk"]), [E]) });
  }
  function intervals(lv, r) {
    var up = [["easy", 600, "Warm-up jog"], DRILLS], down = ["easy", lv === 2 ? 600 : 300, "Cool-down jog"];
    if (r[0] === "hill") return timed(lv, { dose: r[1] + " × " + mins(r[2]) + " uphill", sub: "walk or jog back down as your break", eff: FEEL.fast, blocks: up.concat(sets(r[1], ["fast", r[2] * 60, "Uphill"], ["walk", r[2] * 120, "Back down"]), [down]) });
    return timed(lv, { dose: r[0] + " × " + mins(r[1]) + " fast", sub: mins(r[2]) + " slow jog in between", eff: FEEL.fast, z: "fast", blocks: up.concat(sets(r[0], ["fast", r[1] * 60, "Fast"], ["easy", r[2] * 60, "Slow jog"]), [down]) });
  }
  function tempo(lv, r) {
    return timed(lv, { dose: (r[0] > 1 ? r[0] + " × " : "") + r[1] + " min tempo", sub: r[0] > 1 ? "2 min slow jog in between" : "in one piece", eff: FEEL.tempo, z: "tempo", blocks: [["easy", 600, "Warm-up jog"]].concat(sets(r[0], ["tempo", r[1] * 60, "Tempo"], ["easy", 120, "Slow jog"]), [["easy", lv === 2 ? 600 : 300, "Cool-down jog"]]) });
  }
  function strides(n) { return { dose: n + " × 20 s", sub: "1 min walk in between", min: Math.round(n * 80 / 60), eff: FEEL.stride, when: "After the easy run", log: "tick", rows: ["All " + n + " strides"], blocks: [["walk", 5, "Get ready"]].concat(sets(n, ["fast", 20, "Go"], ["walk", 60, "Walk"])) }; }
  /* the time for the drills is part of the run's own timer */
  function drill(when) { return { dose: "2 × 20 m", sub: "walk back in between", min: 0, eff: FEEL.drill, when: when, log: "tick", rows: ["First 20 m", "Second 20 m"] }; }

  /* ───────────────────────── the days ───────────────────────── */
  var LEGS = ["calves", "hamstrings", "quads", "glutes"];
  function card(id, ses, over) { var n = ses.rows ? ses.rows.length : 1; return [id, Object.assign({ ses: ses, lv: [[n], [n], [n]] }, over || {})]; }
  function lift(id, lv, less, over) { return [id, Object.assign({ lv: lv.map(function (q) { return [q[0] - less, q[1], q[2]]; }) }, over || {})]; }
  function drills(when) { return ["drill_march", "drill_knees", "drill_heels"].map(function (id) { return card(id, drill(when)); }); }
  var DAY = {
    1: function (T, lv, w) {
      if (!lv) return { title: "Brisk Walk", muscles: "Active recovery between two running days", ex: [card("brisk_walk", walk(T.mon[w]))],
        tips: [["Effort", "Walk fast enough to breathe harder. You should still be able to talk."], ["Focus", "Walking days train your heart without the impact of running, so your legs are fresh for tomorrow."], ["Tip", "Legs still heavy from Saturday? Walk slower or take the bike."]] };
      return { title: "Easy Run", muscles: "Endurance · Quick legs", ex: [card("easy_run", byKm(lv, T.mon[w], "easy", "easy")), card("stride_run", strides(T.strides[w]))],
        tips: [["Effort", "Full sentences. If you can’t chat, slow down."], ["Focus", "Easy running builds the engine. The strides keep your legs quick without tiring you."], ["Tip", "Most of your week should feel this easy. Save the hard work for Tuesday and Thursday."]] };
    },
    2: function (T, lv, w) {
      if (!lv) return { title: "Short Run", muscles: w < 4 ? "First running minutes" : "Running form · Quick legs", ex: [card(T.tue[w][2] === "quick" ? "quick_run" : "run_walk", runWalk(T.tue[w], w > 3), w > 3 && w < 8 ? { st: ["Start the timer and walk briskly for 5 minutes.", "Do the drills below for 4 minutes.", "Then follow the timer: run, walk, repeat.", "Run slowly enough to talk in full sentences.", "Walk for 5 minutes at the end."] } : {})].concat(w > 3 ? drills("After the warm-up walk") : []),
        tips: [["Effort", "Slow enough to talk. The walk breaks are part of the training."], ["Focus", "Short, quick steps and quiet landings."], ["Tip", "Side stitch? Slow down, breathe out fully and press your hand on the spot."]] };
      var hill = T.tue[w][0] === "hill";
      return { title: hill ? "Hills" : "Speed", muscles: hill ? "Leg power · Form" : "Speed · Form", ex: [card(hill ? "hill_run" : "fast_run", intervals(lv, T.tue[w]))].concat(drills("After the warm-up jog")),
        tips: [["Effort", "About 8 of 10. Hard, but you could do one more at the end."], ["Focus", "The same speed on every repeat. If you slow down, the first ones were too fast."], ["Tip", "A muscle or joint hurts? Skip this one and take the bike or a walk instead."]] };
    },
    3: function (T, lv, w) {
      var less = T.easy.indexOf(w + 1) >= 0 || w + 1 === T.sat.length ? 1 : 0;
      return { title: "Strength", muscles: "Glutes · Quads · Hamstrings · Calves · Core", work: "Each demo plays at the exercise’s own tempo. The first number is the move, the second the hold and the third the return. Pick a weight that leaves 2 good reps in the tank, and log every set.", ex: [
        lift("goblet_squat", [[3, "10", "8–14"], [3, "8–10", "16–26"], [3, "8", "26–36"]], less),
        lift("db_rdl", [[3, "10", "6–10"], [3, "8–10", "14–20"], [3, "8", "22–32"]], less, { each: 1, alt: ["db_glute_bridge", "sumo_squat", "leg_curl~2"].map(G.altRow) }),
        lift("split_squat", [[3, "8", "0–6"], [3, "8–10", "8–14"], [3, "8", "16–24"]], less),
        lift("db_calf_raise", [[3, "12–15", "0–8"], [3, "12–15", "12–20"], [4, "12", "22–32"]], less),
        lift("plank", [[3, "20–30", "Bodyweight"], [3, "40–60", "Bodyweight"], [3, "60", "Bodyweight"]], less)],
        tips: [["Weights", "Pick a weight that leaves 2 good reps in the tank. Hit every rep twice in a row? Add a little."], ["Focus", "Strong hips and calves make every step easier."], ["Tip", "No running today. Your legs get a break between two running days."]] };
    },
    4: function (T, lv, w) {
      if (!lv) return { title: "Steady Run", muscles: T.thu[w][0] === 1 ? "Running without a break" : "Longer running blocks", ex: [T.thu[w][0] === 1 ? card("steady_run", runWalk(T.thu[w])) : card("run_walk", runWalk(T.thu[w]))],
        tips: [["Effort", "You can talk, but you’d rather not sing."], ["Focus", "Keep going, however slowly. Running without a break matters more than speed."], ["Tip", "Out of breath? Slow down before you stop."]] };
      return { title: "Tempo", muscles: "The speed you can hold", ex: [card("tempo_run", tempo(lv, T.thu[w]), T.thu[w][0] === 1 ? { st: X.tempo_run.st.filter(function (t) { return !/between the blocks/.test(t); }) } : {})],
        tips: [["Effort", "About 7 of 10. A few words at a time."], ["Focus", "Learn the speed you can hold for a long time. This is what makes your 10 km faster."], ["Tip", "The start always feels too easy. Check your speed after 5 minutes, not after one."]] };
    },
    5: function (T, lv, w) {
      if (!lv) return { title: "Easy Walk", muscles: "Loosen up for tomorrow", ex: [card("brisk_walk", walk(T.fri[w], true), { n: "Easy Walk",
        st: ["Walk at a relaxed, steady pace.", "Land on your heel, roll over the foot, push off with the toes.", "Let your arms swing.", "Finish fresher than you started."],
        ok: ["Tall, eyes ahead", "Calm breathing", "Low, relaxed shoulders", "Flat, even ground"], no: ["Walking hard: save it for tomorrow", "Reaching too far with each step", "Looking down at your phone", "Long hills or stairs"] })],
        tips: [["Effort", "Easy. Just a bit faster than strolling."], ["Focus", "Loosen your legs. Tomorrow is the long one."], ["Tip", "Lay out your shoes and clothes tonight."]] };
      return { title: "Recovery Run", muscles: "Loosen up for tomorrow", ex: [card("recovery_run", byKm(lv, T.fri[w], "recovery", "slow"))],
        tips: [["Effort", "The slowest run of your week."], ["Focus", "Blood flow, not training. Tomorrow is the long one."], ["Tip", "Tired? Take the bike or go for a walk. You lose nothing."]] };
    },
    6: function (T, lv, w) {
      var last = w + 1 === T.sat.length, ex;
      if (last) ex = lv ? card("race_run", Object.assign(byKm(lv, 10, "race", "race"), { sub: "as fast as you can hold evenly", min: Math.round(10 * SPEED[lv].tempo / 5) * 5 }))
        : card("first_10k", { dose: "10 km", sub: "without stopping", km: 10, min: 75, eff: FEEL.run, log: "km" });
      else if (lv) ex = card("long_run", byKm(lv, T.sat[w], "easy", "easy"));
      else {
        ex = card("long_run", runWalk(T.sat[w]), T.sat[w][0] === 1
          ? { st: ["Eat something light 1–2 hours before.", "Start the timer and walk briskly for 5 minutes.", "Run the whole time, slowly enough to chat in full sentences.", "Getting out of breath? Slow down before you stop.", "Walk for 5 minutes at the end, then stretch."] }
          : { n: "Long Run / Walk", st: ["Eat something light 1–2 hours before.", "Start the timer. It begins with a 5-minute brisk walk.", "Run slowly enough to chat in full sentences.", "Keep walking in the breaks, don’t stand still.", "Walk for 5 minutes at the end, then stretch."] });
        ex[1].no = ["Running the first minutes too fast"].concat(X.long_run.no.slice(1));
        if (T.sat[w][1] === 72) ex[1].ses.sub = "without stopping. At 10 km before that? Stop, you made it";
      }
      return { title: last ? "10 km" : "Long Run", muscles: last ? "The day you trained for" : "Endurance", ex: [ex],
        tips: last ? [["Pace", "Hold back for the first 2 km. It should feel too easy."], ["Focus", "Count kilometres, not minutes. Relax your shoulders at each one."], ["Next", lv ? "Take 3–4 easy days, then start again with your new speeds." : "Take 3–4 easy days. Then switch to Intermediate and get faster."]]
          : [["Effort", "Easy from start to finish. Slower than you think."], ["Focus", "Time on your feet. This is the run that carries you to 10 km."], ["Tip", "Pick a loop near home, so that you can cut it short if something hurts."]] };
    },
    0: function () {
      return { title: "Rest", word: "Rest Day", muscles: "Recover · Stretch · Walk", ex: [], rest: 1,
        tips: [["Rest", "Your legs get stronger today, not during the runs."], ["Move", "An easy walk is fine. No running, no heavy lifting."], ["Plan", "Look at the week ahead and pick times for your runs."]] };
    }
  };
  var DAYS = [["mon", 1, "Mon", "Monday"], ["tue", 2, "Tue", "Tuesday"], ["wed", 3, "Wed", "Wednesday"], ["thu", 4, "Thu", "Thursday"], ["fri", 5, "Fri", "Friday"], ["sat", 6, "Sat", "Saturday"], ["sun", 0, "Sun", "Sunday"]]
    .map(function (d) { return { id: d[0], dow: d[1], short: d[2], name: d[3], rest: d[1] ? 0 : 1 }; });
  var MADE = {};
  /* the day of a level (0–2) and week (from 1), shaped like the days in data.js */
  function day(dow, lv, week) {
    var k = dow + "|" + lv + "|" + week, d = MADE[k];
    if (!d) { d = MADE[k] = Object.assign({ stretch: dow ? LEGS : LEGS.concat(["back"]) }, DAYS.filter(function (x) { return x.dow === dow; })[0], DAY[dow](STAGES[lv], lv, week - 1)); d.word = d.word || d.title; }
    return d;
  }
  /* the long run of a week: its size for the chart, and in words */
  function long(lv, week) {
    var r = STAGES[lv].sat[week - 1], s = day(6, lv, week).ex[0][1].ses;
    return { v: typeof r === "number" ? (lv ? r : 75) : r[0] * r[1], km: typeof r === "number", text: s.dose + (s.sub && !(s.sub.length > 40) ? ", " + s.sub : ""), easy: STAGES[lv].easy.indexOf(week) >= 0 };
  }

  /* a week in short, for the table: the three main days and all kilometres you run */
  function week(lv, w) {
    function dose(dow) { return day(dow, lv, w).ex[0][1].ses.dose.replace(/ (run|fast|tempo)$/, "").replace("uphill", "hills"); }
    var km = 0; [1, 2, 4, 5, 6].forEach(function (dow) { day(dow, lv, w).ex.forEach(function (e) { if (X[e[0]].km) km += e[1].ses.km; }); });
    return [dose(2), dose(4), dose(6), Math.round(km)];
  }

  /* ───────────────────────── your speeds ───────────────────────── */
  function cost(v) { return -4.6 + 0.182258 * v + 0.000104 * v * v; }                                        // oxygen used at v metres per minute
  function share(t) { return 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); }      // share of the maximum a runner can hold for t minutes
  function speed(o) { return (-0.182258 + Math.sqrt(0.033218 + 0.000416 * (o + 4.6))) / 0.000208; }           // the reverse of cost
  /* km and seconds of a recent run at full effort → seconds per km for each kind of run, and the 10 km time to expect */
  G.paces = function (km, sec) {
    var t = sec / 60, max = cost(km * 1000 / t) / share(t), a = 20, b = 240, i, m;
    function per(f) { return Math.round(60000 / speed(max * f) / 5) * 5; }
    for (i = 0; i < 40; i++) { m = (a + b) / 2; if (cost(10000 / m) / share(m) > max) a = m; else b = m; }
    return { easy: [per(0.73), per(0.63)], slow: [per(0.63), per(0.58)], tempo: [per(0.88), per(0.86)], fast: [per(0.98), per(0.95)], race: [Math.round(a * 6)], ten: Math.round(a * 60) };
  };

  /* ───────────────────────── the page ───────────────────────── */
  function mv(id) { var out; G.WARM.forEach(function (b) { b.moves.forEach(function (m) { if (m.id === id) out = m; }); }); return out; }
  var WARM = [{ id: "loosen", title: "Loosen up", time: "4 moves", sub: "Keep moving, without holding. The walk or jog at the start of your run does the rest.", moves: ["leg_swings", "hip_circles", "walking_lunges", "glute_bridge"].map(mv) }];
  var HABITS = [["warm", "Warm-up", "about 5 min"], ["sets", "Today’s workout", "everything ticked off"], ["cool", "Cool-down", "5–10 min"], ["stretch", "Stretching", "hold 30 s each"], ["water", "Hydration", "2 L+, more in the heat"], ["protein", "Protein", "1.2–2 g/kg"], ["sleep", "Sleep", "7–9 hours"]]
    .map(function (h) { return { id: h[0], n: h[1], d: h[2] }; });
  /* the handbook: [title, parts]. A part is a paragraph, ["list", items], ["bad", items] or ["pairs", [name, text] …] */
  var BOOK = [
    ["How the weeks build", [
      "Each level is a number of weeks. A week counts once you finish 4 of its 6 workouts. If not, the same week comes again, and that is fine.",
      ["list", ["No long run is more than about 10% longer than your longest one of the last four weeks", "Every few weeks there is an easier one, so your body can catch up", "Hard days never follow each other", "Beginners never run two days in a row"]],
      "Missed a week? Go back one. Missed two or more? Go back two or three. The − and + buttons change the week.",
      "A new level brings more running days. Legs heavy in the first weeks? Walk on Mondays and Fridays instead."]],
    ["How hard to run", [
      ["pairs", [["Recovery · 2 of 10", "You could sing."], ["Easy and long · 3–4 of 10", "You can chat in full sentences. Most of your running is this slow."], ["Tempo · 7 of 10", "Strong but steady. A few words at a time."], ["Intervals and hills · 8 of 10", "Hard. One or two words at a time."], ["Strides · 20 seconds", "Fast but relaxed, never all-out."]]],
      "Running the easy days too fast is the most common mistake. It makes you tired, not faster."]],
    ["Good running form", [
      ["list", ["Head up, eyes far ahead", "Low shoulders, loose hands", "A slight lean from the ankles", "Elbows at about 90°, swing them back", "The foot lands close to under your body", "Short, quick, quiet steps"]],
      "Don’t change everything at once. Taking about 5% more steps a minute is the simplest way to take load off your knees and shins."]],
    ["Food, sleep and shoes", [
      ["pairs", [["Before a run", "Something light with carbohydrates 1–2 hours before, like a banana or toast."], ["After a run", "A meal with carbohydrates and 20–40 g of protein within about 2 hours."], ["Water", "Drink when you are thirsty. Bring water when you run for more than an hour, or in the heat."], ["Sleep", "7–9 hours. This is when your legs get stronger."], ["Shoes", "Running shoes that feel comfortable from the first step. Most pairs last 500–800 km."], ["Heat and dark", "On hot days run early, slower and shorter. In the dark, wear something bright."]]]]],
    ["When to stop", [
      "Stop and get medical help right away if you have:",
      ["bad", ["Chest pain, pressure or tightness", "Fainting, or feeling that you might", "Much less breath than the pace explains", "A racing or uneven heartbeat that doesn’t settle"]],
      "Stop the run and rest for a few days if you have:",
      ["bad", ["Sharp pain, or pain on one side only", "Pain that changes how you run", "Pain in one spot on a bone", "A swollen joint"]],
      "Not better after a week? See a doctor or physiotherapist. Talk to a doctor before you start if you have a heart, lung or kidney condition, diabetes, are pregnant, or get chest pain or dizziness when you exercise."]],
    ["The day of your 10 km", [
      ["pairs", [["The day before", "Rest or walk. Eat what you always eat and go to bed early."], ["First 2 km", "Hold back. It should feel too easy."], ["Km 3 to 7", "Settle in, breathe deep, relax your shoulders."], ["Last 3 km", "Still good? Now you may speed up a little."], ["Afterwards", "Walk for 10 minutes, then eat and drink."]]]]]
  ];
  G.PLANS.push({
    id: "running", key: "gymrun.v1", name: "Running", accent: "tue", cover: "easy_run", cam: [58, 8, 0.86], days: DAYS, warm: WARM, demo: G.PLANS[1].demo,
    run: { stages: STAGES, day: day, long: long, week: week, weeks: function (lv) { return STAGES[lv].sat.length; } }, book: BOOK, habits: HABITS,
    tag: "6 workouts a week · 3 levels", head: "Run 10 km, then run it faster", about: "Build up from your first running minutes to 10 km without stopping. Then get faster with easy runs, intervals, hills and tempo. One strength day, and Sunday off.",
    work: "Start the timer when you go. Then log your kilometres and minutes.",
    hand: "How the weeks build, how hard to run, and when to stop.",
    before: "Before you start · 5 min", warmSub: "Loosen your hips, knees and ankles, so that the first minutes feel easier. Every demo loops on its own, so you can follow along.",
    after: "After your workout · 5–10 min", coolSub: "Stretches for the muscles that worked hardest.",
    swap: "Bad weather, or sore legs? Swap in one of these and keep the same minutes and effort.",
    load: "This plan is general advice for healthy adults, not medical advice. Slow down, repeat a week or take a rest day whenever you need to. Stop if anything hurts.",
    foot: "A running plan written for this site. Form videos stream from YouTube and belong to their creators."
  });
})();
