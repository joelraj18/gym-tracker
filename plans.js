/* Gym Tracker — the three gym plans. Running is in run.js.
   7-Day Gym is the plan in data.js, used exactly as it is there. 6-Day Gym (the classic split) and Dumbbells Only were added
   later: their extra exercises, days and tips are in this file. Each plan keeps its own log, saved under its `key`.

   An exercise has the fields explained in data.js, plus:
     mv     the 3D demo to show, when it isn't the one named like the exercise
     map    the muscle picture to borrow: img/<map>-m.jpg
     each   1 = the weight is for one dumbbell, or for one side
     per    what the reps count for, when it isn't the whole set: "leg", "arm" or "side"
     timed  1 = held for seconds instead of counted in reps
     still  1 = its two pictures are stills of the 3D demo, not photos
     k, tip the icon and the one-line cue for when it is offered as an alternative
     alt    ids: an exercise, or "<exercise>~<n>" for alternative n (from 0) of an exercise in data.js

   A plan (G.PLANS, at the end) has:
     id, key            its address (#id) and where its log is saved. Never change a key: the log saved under it would be left behind
     accent, cover, cam its home card: colour, 3D demo and camera [turn, height, distance]
     tag, about         texts on the home card
     days, warm         the seven days, shaped as in data.js, and the warm-up blocks. A day with rest: 1 is a planned rest day
     demo               corrected demos to use in place of the originals
     home               1 = made for home, so the treadmill guide is left out
     synced             1 = also synced when the page runs as a Claude artifact (only the 7-Day Gym ever did)
     work, hand, foot   texts on the plan's page */
(function () {
  "use strict";
  var G = window.GYM, X = G.X;

  /* ───────────────────────── extra exercises ───────────────────────── */
  var NEW = {
    /* ── chest ── */
    bench_press: {
      n: "Barbell Bench Press", eq: "Barbell · Flat Bench", p1: ["Chest"], p2: ["Front Delts", "Triceps"], map: "incline_press",
      t: [2, 1, 2], r: 120, grip: "A little wider than shoulder width, thumbs wrapped",
      st: ["Lie with your eyes under the bar, feet flat on the floor.", "Squeeze your shoulder blades together and down.", "Unrack and hold the bar over your shoulders.", "Lower it to your lower chest, elbows 45–70° from your sides.", "Touch lightly, then press up and slightly back.", "Inhale down, exhale up."],
      lv: [[3, "10", "20–40"], [4, "8–10", "40–70"], [4, "6–8", "70–110"]],
      ok: ["Shoulder blades stay pinned", "Wrists stacked over elbows", "Feet planted", "Soft touch on the chest"],
      no: ["Bouncing the bar off your chest", "Flaring elbows out to 90°", "Lifting hips off the bench", "Going heavy without a spotter or safety arms"],
      alt: ["push_up~1", "push_up~2", "push_up"]
    },
    incline_db_press: {
      n: "Incline Dumbbell Press", eq: "Dumbbells · Incline Bench", p1: ["Upper Chest", "Front Delts"], p2: ["Triceps"], map: "incline_press", mv: "incline_press~0",
      t: [2, 1, 2], r: 90, grip: "Palms forward, wrists straight", each: 1,
      st: ["Set the bench to 30–45°.", "Hold the dumbbells over your upper chest with straight arms.", "Lower them to the sides of your upper chest.", "Press up and slightly in, without clanking them.", "Inhale down, exhale up."],
      lv: [[3, "10", "8–14"], [4, "10", "16–26"], [4, "8–10", "28–40"]],
      ok: ["Elbows 45–60° from your sides", "Full stretch at the bottom", "Shoulder blades back and down", "Both sides move together"],
      no: ["Setting the bench too steep", "Clanking the dumbbells at the top", "Arching your back off the pad", "Half reps"],
      alt: ["incline_press", "incline_press~1", "incline_press~2"]
    },
    cable_crossover: {
      n: "Cable Crossover", eq: "Cable Machine · Two High Pulleys", p1: ["Chest"], p2: ["Front Delts"], map: "machine_fly",
      t: [2, 1, 3], r: 60, grip: "Neutral grip, palms facing each other", each: 1,
      st: ["Set both pulleys at about head height.", "Step forward with one foot in front and lean in slightly.", "With soft elbows, sweep the handles down and together.", "Squeeze your chest for a second.", "Open slowly until you feel a stretch.", "Inhale open, exhale squeeze."],
      lv: [[3, "12", "5–10"], [3, "15", "10–15"], [4, "15", "15–25"]],
      ok: ["Elbow angle never changes", "Chest up, shoulders down", "Hands meet in front of your lower chest", "Slow on the way back"],
      no: ["Turning it into a press", "Letting the weight yank your shoulders back", "Swinging your torso", "Shrugging"],
      alt: ["machine_fly~1", "machine_fly", "machine_fly~2"]
    },
    chest_dip: {
      n: "Chest Dip", eq: "Dip Bars or Assisted Dip Machine", p1: ["Lower Chest"], p2: ["Triceps", "Front Delts"], map: "push_up",
      t: [2, 1, 2], r: 90, grip: "Neutral grip on parallel bars",
      st: ["Hold yourself up on straight arms, feet crossed behind you.", "Lean your torso forward about 30°.", "Lower until your upper arms are about parallel to the floor.", "Press up without losing the lean.", "Inhale down, exhale up."],
      lv: [[3, "6–10", "Assisted"], [3, "8–12", "Bodyweight"], [4, "8–12", "+5–20 kg"]],
      ok: ["Torso leans forward", "Elbows go back and slightly out", "Shoulders stay down", "Controlled lowering"],
      no: ["Dropping too deep", "Shrugging at the bottom", "Swinging your legs", "Bouncing out of the bottom"],
      alt: ["push_up~0", "push_up~2", "push_up~1"]
    },
    db_floor_press: {
      n: "Dumbbell Floor Press", eq: "Dumbbells · Floor", p1: ["Chest"], p2: ["Triceps", "Front Delts"], map: "incline_press", k: "db",
      t: [2, 1, 2], r: 90, grip: "Palms facing your feet, thumbs wrapped", each: 1,
      st: ["Lie on the floor, knees bent, feet flat.", "Hold the dumbbells over your chest with straight arms.", "Lower until your upper arms rest softly on the floor.", "Pause for a second, forearms vertical.", "Press up until your arms are straight.", "Inhale down, exhale up."],
      lv: [[3, "10", "8–12"], [4, "10", "14–22"], [4, "10–12", "24–36"]],
      ok: ["Elbows about 45° from your sides", "Forearms stay vertical", "Shoulder blades pinched", "Soft pause on the floor"],
      no: ["Bouncing your elbows off the floor", "Flaring elbows out to 90°", "Lifting your hips", "Bending the wrists back"],
      tip: "Lie on the floor and press from a soft pause. The floor stops your elbows, so it is easy on the shoulders.",
      alt: ["push_up", "db_squeeze_press", "push_up~1"]
    },
    db_squeeze_press: {
      n: "Dumbbell Squeeze Press", eq: "Dumbbells · Floor", p1: ["Chest"], p2: ["Triceps", "Front Delts"], map: "machine_fly", k: "db",
      t: [3, 1, 2], r: 60, grip: "Palms facing each other, dumbbells pressed together", each: 1,
      st: ["Lie on the floor and press the two dumbbells together over your chest.", "Keep squeezing them hard the whole time.", "Lower the pair to the middle of your chest.", "Press up slowly without losing the squeeze.", "Inhale down, exhale up."],
      lv: [[3, "12", "6–10"], [3, "12", "10–16"], [4, "12–15", "16–24"]],
      ok: ["Constant squeeze", "Elbows close to your sides", "Slow on the way down", "Shoulders stay on the floor"],
      no: ["Letting the dumbbells drift apart", "Bouncing them on your chest", "Rushing the reps", "Shrugging"],
      tip: "Push the two dumbbells together as you press. Light weight feels heavy when you never let go of the squeeze.",
      alt: ["db_floor_press", "cable_pushdown~2", "db_floor_fly"]
    },
    db_floor_fly: {
      n: "Dumbbell Floor Fly", eq: "Dumbbells · Floor", p1: ["Chest"], p2: ["Front Delts"], map: "machine_fly", k: "db",
      t: [3, 1, 2], r: 60, grip: "Neutral grip, palms facing each other", each: 1,
      st: ["Lie on the floor with the dumbbells over your chest.", "Bend your elbows a little and keep that angle.", "Open your arms wide until your upper arms touch the floor.", "Sweep back up in the same arc and squeeze.", "Inhale open, exhale squeeze."],
      lv: [[3, "12", "4–6"], [3, "12", "8–12"], [4, "12–15", "12–18"]],
      ok: ["Elbow angle never changes", "Slow, wide arc", "Soft touch on the floor", "Squeeze at the top"],
      no: ["Turning it into a press", "Going too heavy", "Dropping your arms to the floor", "Straightening the elbows fully"],
      tip: "Open your arms wide with soft elbows until they touch the floor, then hug the weights back up.",
      alt: ["db_squeeze_press", "machine_fly~1", "push_up"]
    },
    db_push_up: {
      n: "Dumbbell Push-Up", eq: "Dumbbells · Floor", p1: ["Chest"], p2: ["Triceps", "Front Delts", "Core"], map: "push_up", k: "db",
      t: [2, 1, 2], r: 60, grip: "Neutral grip on flat-sided dumbbells",
      st: ["Set two flat-sided dumbbells a little wider than your shoulders.", "Hold the handles, body straight from head to heels.", "Lower your chest between the dumbbells.", "Push up until your arms are straight.", "Inhale down, exhale up."],
      lv: [[3, "6–10", "Bodyweight"], [3, "10–15", "Bodyweight"], [4, "15–20", "Bodyweight"]],
      ok: ["Straight body line", "Wrists straight", "Elbows about 45° back", "Deeper stretch than on the floor"],
      no: ["Hips sagging", "Using round dumbbells that roll", "Craning your neck", "Half reps"],
      tip: "Hold two flat-sided dumbbells like handles. Your wrists stay straight and your chest can sink a little deeper.",
      alt: ["push_up", "chair_push_up", "cable_pushdown~2"]
    },

    /* ── back ── */
    deadlift: {
      n: "Deadlift", eq: "Barbell", p1: ["Glutes", "Hamstrings", "Lower Back"], p2: ["Quads", "Traps", "Lats", "Forearms"], map: "db_rdl",
      t: [2, 1, 2], r: 150, rl: "2–3 min", grip: "Overhand, just outside your legs",
      st: ["Stand with the bar over the middle of your feet.", "Push your hips back and grip the bar just outside your legs.", "Chest up, back flat, arms straight. Breathe in and brace.", "Push the floor away and keep the bar against your legs.", "Stand tall and squeeze your glutes.", "Lower it hips first, then bend your knees."],
      lv: [[3, "8", "40–60"], [4, "6–8", "70–110"], [4, "5", "120–180"]],
      ok: ["Back flat from start to finish", "Bar close to your legs", "Hips and shoulders rise together", "New brace before every rep"],
      no: ["Rounding the lower back", "Hips shooting up first", "Bar drifting forward", "Leaning back at the top"],
      alt: ["barbell_rdl", "db_rdl", "db_rdl~1"]
    },
    pull_up: {
      n: "Pull-Up", eq: "Pull-Up Bar · Assist Machine or Band", p1: ["Lats"], p2: ["Biceps", "Rear Delts", "Lower Traps"], map: "wide_pulldown", mv: "wide_pulldown~0", k: "body",
      t: [2, 1, 2], r: 90, grip: "Overhand, wider than your shoulders",
      st: ["Hang with straight arms, hands wider than your shoulders.", "Pull your shoulder blades down first.", "Drive your elbows to your ribs until your chin clears the bar.", "Pause, then lower all the way.", "Exhale up, inhale down."],
      lv: [[3, "5–8", "Assisted"], [4, "6–10", "Bodyweight"], [4, "8–12", "+5–20 kg"]],
      ok: ["Chest up to the bar", "Shoulders away from your ears", "Full hang at the bottom", "Body stays still"],
      no: ["Swinging or kicking", "Half reps", "Craning your neck over the bar", "Dropping down fast"],
      tip: "If you have a bar: pull your chest toward it and lower all the way. A band under your knees makes it easier.",
      alt: ["wide_pulldown", "close_pulldown~0", "wide_pulldown~2"]
    },
    seated_cable_row: {
      n: "Seated Cable Row", eq: "Cable Machine · V Handle", p1: ["Lats", "Rhomboids"], p2: ["Biceps", "Rear Delts"], map: "barbell_row", mv: "two_hand_cable_row",
      t: [2, 1, 2], r: 75, grip: "Neutral grip on a V handle",
      st: ["Sit tall, feet on the plate, knees softly bent.", "Start with straight arms and a slight stretch.", "Pull the handle to your waist, elbows close.", "Squeeze your shoulder blades together.", "Return slowly without rounding your back.", "Exhale in, inhale out."],
      lv: [[3, "10–12", "20–30"], [3, "10–12", "35–55"], [4, "10–12", "55–80"]],
      ok: ["Chest up", "Elbows brush your ribs", "Pause at your waist", "Full stretch in front"],
      no: ["Rocking back and forth", "Shrugging", "Rounding your back", "Pulling with the arms only"],
      alt: ["db_row", "barbell_row~1", "seated_row~2"]
    },
    straight_arm_pulldown: {
      n: "Straight Arm Pulldown", eq: "Cable Machine · Straight Bar or Rope", p1: ["Lats"], p2: ["Triceps (long head)", "Core"], map: "wide_pulldown",
      t: [2, 1, 2], r: 60, grip: "Overhand, shoulder width",
      st: ["Stand a step back from a high pulley, hips slightly hinged.", "Hold the bar just above eye level, arms almost straight.", "Sweep it down to your thighs.", "Squeeze your lats for a second.", "Let it rise slowly to the start.", "Exhale down, inhale up."],
      lv: [[3, "12", "10–15"], [3, "12–15", "15–25"], [4, "12–15", "25–35"]],
      ok: ["Elbow angle never changes", "Shoulders stay down", "Torso stays still", "Slow return"],
      no: ["Bending the elbows to push it down", "Rocking your body", "Shrugging at the top", "Too much weight"],
      alt: ["db_pullover", "close_pulldown", "wide_pulldown~2"]
    },
    bent_db_row: {
      n: "Bent Over Dumbbell Row", eq: "Dumbbells", p1: ["Lats", "Rhomboids"], p2: ["Biceps", "Rear Delts", "Lower Back"], map: "barbell_row", k: "db",
      t: [2, 1, 2], r: 90, grip: "Neutral grip, palms facing each other", each: 1,
      st: ["Hinge at the hips until your torso is about 45°.", "Let the dumbbells hang from straight arms.", "Pull them to your hips, elbows close.", "Squeeze your shoulder blades for a second.", "Lower until your arms are straight.", "Inhale down, exhale up."],
      lv: [[3, "10", "8–12"], [4, "10", "14–22"], [4, "10–12", "24–36"]],
      ok: ["Flat back", "Pull to the hips", "Neck long", "Torso stays still"],
      no: ["Rounding your lower back", "Jerking the weight up", "Standing up as you pull", "Shrugging"],
      tip: "Hinge with a flat back and row both dumbbells to your hips. Lower until your arms are straight.",
      alt: ["one_arm_row", "reverse_fly", "db_pullover"]
    },
    one_arm_row: {
      n: "One Arm Dumbbell Row", eq: "One Dumbbell", p1: ["Lats"], p2: ["Rhomboids", "Biceps", "Rear Delts"], map: "db_row", k: "db",
      t: [2, 1, 2], r: 60, grip: "Neutral grip. Free hand on your front thigh", per: "arm",
      st: ["Take a long split stance and hinge forward.", "Press your free hand into your front thigh.", "Let the dumbbell hang from a straight arm.", "Pull it to your hip and pause.", "Lower for a full stretch. Finish one arm, then swap.", "Inhale down, exhale up."],
      lv: [[3, "10", "8–14"], [4, "10", "16–26"], [4, "10–12", "28–40"]],
      ok: ["Flat back", "Shoulders square to the floor", "Elbow close to your ribs", "Full stretch at the bottom"],
      no: ["Twisting your torso", "Pulling to your chest", "Yanking the weight", "Rounding your back"],
      tip: "One arm at a time, free hand on your front thigh. Pull to your hip and keep your shoulders square.",
      alt: ["bent_db_row", "db_row", "db_pullover"]
    },
    db_pullover: {
      n: "Dumbbell Pullover", eq: "One Dumbbell · Floor", p1: ["Lats"], p2: ["Chest", "Triceps (long head)"], map: "wide_pulldown", k: "db",
      t: [3, 1, 2], r: 75, grip: "Both palms under the top plate, thumbs round the handle",
      st: ["Lie on the floor, knees bent, dumbbell over your chest.", "Bend your elbows a little and lock that angle.", "Lower the dumbbell in an arc behind your head.", "Stop when you feel a stretch or your ribs lift.", "Pull it back over your chest with your lats.", "Inhale back, exhale up."],
      lv: [[3, "12", "6–10"], [3, "12", "12–18"], [4, "12", "20–28"]],
      ok: ["Ribs down", "Elbow angle never changes", "Slow arc", "Firm hold on the plate"],
      no: ["Arching your lower back", "Bending and straightening the elbows", "Going too deep too soon", "Loose dumbbell collars"],
      tip: "Lie on the floor and lower one dumbbell in an arc behind your head. Ribs down, elbows locked in a soft bend.",
      alt: ["one_arm_row", "bent_db_row", "pull_up"]
    },
    db_shrug: {
      n: "Dumbbell Shrug", eq: "Dumbbells", p1: ["Upper Traps"], p2: ["Forearms"], map: "barbell_shrug", mv: "barbell_shrug~0", k: "db",
      t: [2, 1, 2], r: 60, grip: "Neutral grip, arms at your sides", each: 1,
      st: ["Stand tall with a dumbbell in each hand.", "Keep your arms straight.", "Shrug straight up toward your ears.", "Hold for a second.", "Lower slowly to a full stretch."],
      lv: [[3, "12", "10–16"], [3, "15", "18–28"], [4, "15", "30–44"]],
      ok: ["Straight up and down", "Arms stay long", "Pause at the top", "Neck relaxed"],
      no: ["Rolling your shoulders", "Bending the elbows", "Bouncing the weight", "Poking your head forward"],
      tip: "Arms at your sides. Shrug straight up toward your ears and hold for a second.",
      alt: ["reverse_fly", "bent_db_row"]
    },

    /* ── legs ── */
    back_squat: {
      n: "Barbell Squat", eq: "Barbell · Squat Rack", p1: ["Quadriceps", "Glutes"], p2: ["Hamstrings", "Lower Back", "Core"], map: "leg_press", mv: "leg_press~1",
      t: [2, 1, 2], r: 150, rl: "2–3 min", grip: "Hands just outside your shoulders, feet shoulder width",
      st: ["Rest the bar on your upper back, not on your neck.", "Feet shoulder width, toes slightly out.", "Breathe in and brace your belly.", "Sit down between your hips, knees over your toes.", "Go to parallel, or as low as your back stays flat.", "Drive up through your whole foot and exhale."],
      lv: [[3, "8–10", "20–40"], [4, "8–10", "50–80"], [4, "6–8", "90–140"]],
      ok: ["Heels stay down", "Knees follow your toes", "Chest up", "Brace on every rep"],
      no: ["Knees caving in", "Rounding your lower back", "Rising onto your toes", "Squatting heavy without safety bars"],
      alt: ["leg_press~0", "goblet_squat", "leg_extension~1"]
    },
    db_lunge: {
      n: "Dumbbell Reverse Lunge", eq: "Dumbbells", p1: ["Quadriceps", "Glutes"], p2: ["Hamstrings", "Calves"], map: "leg_press", k: "db",
      t: [2, 1, 2], r: 75, grip: "Neutral grip, arms at your sides. Feet hip width", each: 1, per: "leg",
      st: ["Stand tall with a dumbbell in each hand.", "Step straight back onto the ball of your foot.", "Sink until both knees are about 90°.", "Push through your front foot to stand up.", "Finish one leg, then swap.", "Inhale down, exhale up."],
      lv: [[3, "10", "6–10"], [3, "10–12", "12–18"], [4, "10–12", "20–30"]],
      ok: ["Front heel stays down", "Knee follows your toes", "Chest up", "Feet hip width, not on one line"],
      no: ["Front knee caving in", "Banging the back knee on the floor", "Pushing off the back foot", "Steps too short"],
      tip: "Step straight back, sink until both knees are about 90° and push through your front foot to stand.",
      alt: ["split_squat", "leg_extension~1", "goblet_squat"]
    },
    barbell_rdl: {
      n: "Romanian Deadlift", eq: "Barbell", p1: ["Hamstrings", "Glutes"], p2: ["Lower Back"], map: "db_rdl", k: "bb",
      t: [3, 1, 2], r: 120, grip: "Overhand, just outside your legs",
      st: ["Stand tall with the bar against your thighs.", "Soften your knees and keep that angle.", "Push your hips back and slide the bar down your legs.", "Stop around mid shin, when your hamstrings are stretched.", "Drive your hips forward to stand tall.", "Inhale down, exhale up."],
      lv: [[3, "10", "20–40"], [4, "8–10", "50–80"], [4, "8–10", "90–130"]],
      ok: ["Bar stays on your legs", "Flat back", "Hips move, knees stay", "Arms hang straight"],
      no: ["Rounding your lower back", "Turning it into a squat", "Bar drifting forward", "Leaning back at the top"],
      tip: "Start from standing, push your hips back and slide the bar to mid shin with a flat back.",
      alt: ["db_rdl", "db_rdl~1", "db_rdl~2"]
    },
    seated_calf: {
      n: "Seated Calf Raise", eq: "Seated Calf Raise Machine", p1: ["Soleus"], p2: ["Gastrocnemius"], map: "calf_raise", mv: "calf_raise~2",
      t: [2, 1, 3], r: 60, rl: "45–60 s", grip: "Balls of your feet on the plate, pad on your thighs",
      st: ["Sit with the pad snug on your lower thighs.", "Balls of your feet on the plate, heels free.", "Sink your heels for a full stretch.", "Rise as high as you can and pause.", "Lower for 3 seconds."],
      lv: [[3, "15–20", "10–20"], [4, "15–20", "25–45"], [4, "15–20", "50–80"]],
      ok: ["Full stretch at the bottom", "Pause at the top", "Slow lowering", "Weight on the big toe"],
      no: ["Bouncing", "Half reps", "Rolling your ankles out", "Pulling with your hands"],
      alt: ["calf_raise", "calf_raise~1", "db_calf_raise"]
    },
    goblet_squat: {
      n: "Goblet Squat", eq: "One Dumbbell", p1: ["Quadriceps", "Glutes"], p2: ["Core", "Upper Back"], map: "leg_press", mv: "leg_press~2", k: "db",
      t: [2, 1, 2], r: 90, grip: "Both palms under the top plate, held at your chest",
      st: ["Hold one dumbbell upright against your chest.", "Feet shoulder width, toes slightly out.", "Sit down between your hips with a tall chest.", "Let your elbows come inside your knees.", "Drive up through your whole foot.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "8–14"], [4, "12", "16–26"], [4, "12–15", "28–40"]],
      ok: ["Dumbbell stays close", "Heels stay down", "Knees follow your toes", "Chest up"],
      no: ["Rounding forward", "Knees caving in", "Rising onto your toes", "Stopping too high"],
      tip: "Hold one dumbbell against your chest and sit down between your hips. The weight in front keeps you upright.",
      alt: ["sumo_squat", "split_squat", "leg_extension~0"]
    },
    db_glute_bridge: {
      n: "Dumbbell Glute Bridge", eq: "One Dumbbell · Floor", p1: ["Glutes"], p2: ["Hamstrings"], map: "hip_thrust", mv: "hip_thrust~1", k: "db",
      t: [2, 2, 2], r: 60, grip: "Hands hold the dumbbell on your hips",
      st: ["Lie on your back, knees bent, dumbbell on your hips.", "Tuck your chin and keep your ribs down.", "Drive through your heels and lift your hips.", "Squeeze your glutes for 2 seconds.", "Lower slowly.", "Exhale up, inhale down."],
      lv: [[3, "12–15", "10–20"], [4, "15", "22–34"], [4, "15–20", "36–50"]],
      ok: ["Shins vertical at the top", "Hips fully open", "Hard squeeze at the top", "Ribs down"],
      no: ["Arching your lower back", "Pushing through your toes", "Letting your knees fall in", "Rushing"],
      tip: "Lie on the floor with a dumbbell on your hips. Drive through your heels and hold the top.",
      alt: ["sofa_hip_thrust", "db_rdl", "sumo_squat"]
    },
    db_calf_raise: {
      n: "Dumbbell Calf Raise", eq: "Dumbbells", p1: ["Gastrocnemius"], p2: ["Soleus"], map: "calf_raise", k: "db",
      t: [2, 1, 3], r: 60, rl: "45–60 s", grip: "Dumbbells at your sides, feet hip width", each: 1,
      st: ["Stand tall with a dumbbell in each hand.", "Keep your knees straight but not locked.", "Rise as high as you can onto your toes.", "Squeeze for a second.", "Lower for 3 seconds. Use a step for a deeper stretch."],
      lv: [[3, "15–20", "6–12"], [4, "15–20", "14–24"], [4, "20–25", "26–40"]],
      ok: ["Up on the big toe", "Pause at the top", "Slow lowering", "Knees stay still"],
      no: ["Bouncing", "Half reps", "Rocking your body", "Rolling your ankles out"],
      tip: "A dumbbell in each hand. Rise high, pause and lower for 3 seconds. A step gives you a deeper stretch.",
      alt: ["calf_raise~1"]
    },
    sumo_squat: {
      n: "Dumbbell Sumo Squat", eq: "One Dumbbell", p1: ["Glutes", "Inner Thighs"], p2: ["Quadriceps", "Hamstrings"], map: "hip_thrust", k: "db",
      t: [3, 1, 2], r: 90, grip: "Both hands under the top plate. Wide stance, toes out",
      st: ["Stand much wider than your shoulders, toes turned out.", "Let one dumbbell hang between your legs.", "Sit straight down and push your knees out.", "Stop when your thighs are about parallel.", "Drive up through your heels and squeeze your glutes.", "Inhale down, exhale up."],
      lv: [[3, "12", "12–20"], [4, "12–15", "22–34"], [4, "15", "36–50"]],
      ok: ["Knees follow your toes", "Chest tall", "Heels stay down", "Arms just hang"],
      no: ["Knees caving in", "Leaning forward", "Lifting with your arms", "Bouncing at the bottom"],
      tip: "Wide stance, toes out, one dumbbell hanging between your legs. Push your knees out as you sit down.",
      alt: ["goblet_squat", "db_rdl", "db_glute_bridge"]
    },
    split_squat: {
      n: "Dumbbell Split Squat", eq: "Dumbbells", p1: ["Quadriceps", "Glutes"], p2: ["Hamstrings", "Calves"], map: "leg_press", k: "db",
      t: [2, 1, 2], r: 75, grip: "Neutral grip, arms at your sides. Long split stance", each: 1, per: "leg",
      st: ["Take a long split stance, back heel up.", "Hold the dumbbells at your sides.", "Drop straight down until your back knee nearly touches the floor.", "Push up through your front foot.", "Finish one leg, then swap.", "Inhale down, exhale up."],
      lv: [[3, "8–10", "5–8"], [3, "10", "10–16"], [4, "10–12", "18–28"]],
      ok: ["Feet never move", "Front heel stays down", "Hips square", "Straight up and down"],
      no: ["Stance too short", "Front knee caving in", "Pushing off the back foot", "Leaning to one side"],
      tip: "Feet stay planted in a long stance. Drop straight down and drive up through your front foot.",
      alt: ["db_lunge", "chair_bulgarian", "goblet_squat"]
    },

    /* ── shoulders ── */
    barbell_ohp: {
      n: "Overhead Press", eq: "Barbell · Rack", p1: ["Front Delts", "Lateral Delts"], p2: ["Triceps", "Upper Chest", "Traps"], map: "db_overhead_press",
      t: [2, 1, 2], r: 120, grip: "Overhand, just outside your shoulders",
      st: ["Rest the bar on your upper chest, elbows slightly in front.", "Squeeze your glutes and brace.", "Press up close to your face, chin back out of the way.", "Move your head through once the bar has passed it.", "Finish with straight arms over your shoulders.", "Exhale up, inhale down."],
      lv: [[3, "10", "15–25"], [4, "8–10", "30–45"], [4, "6–8", "50–75"]],
      ok: ["Ribs down", "Straight bar path", "Wrists over elbows", "Full lock-out"],
      no: ["Leaning back", "Pushing with your legs", "Pressing the bar forward", "Stopping halfway"],
      alt: ["db_overhead_press", "db_overhead_press~0", "db_overhead_press~2"]
    },
    arnold_press: {
      n: "Arnold Press", eq: "Dumbbells · Bench (optional)", p1: ["Front Delts", "Lateral Delts"], p2: ["Triceps"], map: "db_overhead_press", k: "db",
      t: [2, 1, 2], r: 90, grip: "Palms face you at the start and forward at the top", each: 1,
      st: ["Hold the dumbbells in front of your chin, palms facing you.", "Open your elbows out to the sides as you press.", "Turn your palms forward on the way up.", "Finish with straight arms overhead.", "Reverse the turn slowly on the way down.", "Exhale up, inhale down."],
      lv: [[3, "10", "6–10"], [3, "10", "12–18"], [4, "10", "18–28"]],
      ok: ["Smooth, even turn", "Ribs down", "Full lock-out", "Same path both ways"],
      no: ["Rushing the turn", "Arching your back", "Half reps", "Going too heavy"],
      tip: "Start with your palms facing you and turn them forward as you press. It works the front and side delts together.",
      alt: ["db_overhead_press", "front_raise", "db_overhead_press~2"]
    },
    face_pull: {
      n: "Face Pull", eq: "Cable Machine · Rope", p1: ["Rear Delts"], p2: ["Traps", "Rotator Cuff"], map: "machine_reverse_fly", mv: "machine_reverse_fly~2",
      t: [2, 1, 2], r: 60, grip: "Rope, thumbs pointing back at you",
      st: ["Set the pulley at about face height.", "Hold the rope and step back until your arms are straight.", "Pull toward your eyes, elbows high and wide.", "Finish with your hands beside your ears.", "Pause, then return slowly.", "Exhale in, inhale out."],
      lv: [[3, "15", "10–15"], [3, "15", "15–25"], [4, "15–20", "25–35"]],
      ok: ["Elbows at shoulder height", "Hands finish beside your ears", "Pause and squeeze", "Light and strict"],
      no: ["Turning it into a row", "Leaning back", "Going too heavy", "Poking your head forward"],
      alt: ["machine_reverse_fly~0", "machine_reverse_fly~1", "reverse_pec_deck"]
    },
    front_raise: {
      n: "Dumbbell Front Raise", eq: "Dumbbells", p1: ["Front Delts"], p2: ["Upper Chest", "Traps"], map: "db_side_raise", k: "db",
      t: [2, 1, 3], r: 60, grip: "Overhand, palms facing your thighs", each: 1,
      st: ["Stand tall, dumbbells in front of your thighs.", "Keep a small bend in your elbows.", "Raise both arms to shoulder height.", "Pause with your palms facing the floor.", "Lower for 3 seconds.", "Exhale up, inhale down."],
      lv: [[3, "12", "4–6"], [3, "12", "7–10"], [4, "12–15", "10–14"]],
      ok: ["Stop at shoulder height", "Torso stays still", "Slow lowering", "Shoulders down"],
      no: ["Swinging the weight", "Leaning back", "Raising above your shoulders", "Shrugging"],
      tip: "Raise both dumbbells in front of you to shoulder height, then take 3 seconds to lower them.",
      alt: ["db_side_raise", "arnold_press", "db_overhead_press~2"]
    },
    reverse_fly: {
      n: "Bent Over Reverse Fly", eq: "Dumbbells", p1: ["Rear Delts"], p2: ["Rhomboids", "Traps"], map: "machine_reverse_fly", mv: "machine_reverse_fly~0", k: "db",
      t: [2, 1, 3], r: 60, grip: "Neutral grip, palms facing each other", each: 1,
      st: ["Hinge until your chest faces the floor.", "Let the dumbbells hang under your shoulders.", "Sweep them out wide with soft elbows.", "Pause when your arms are level with your back.", "Lower for 3 seconds.", "Exhale up, inhale down."],
      lv: [[3, "12", "3–5"], [3, "15", "6–9"], [4, "15", "10–14"]],
      ok: ["Flat back", "Lead with your elbows", "Neck long", "Light and strict"],
      no: ["Swinging your torso", "Turning it into a row", "Shrugging", "Going too heavy"],
      tip: "Hinge until your chest faces the floor and sweep the dumbbells out wide with soft elbows.",
      alt: ["bent_db_row", "one_arm_row", "db_shrug"]
    },

    /* ── arms ── */
    barbell_curl: {
      n: "Barbell Curl", eq: "Barbell or EZ Bar", p1: ["Biceps"], p2: ["Brachialis", "Forearms"], map: "cable_curl", mv: "cable_curl~0",
      t: [2, 1, 2], r: 75, grip: "Underhand, shoulder width",
      st: ["Stand tall with the bar at your thighs.", "Pin your elbows to your sides.", "Curl the bar to your upper chest.", "Squeeze for a second.", "Lower until your arms are straight.", "Exhale up, inhale down."],
      lv: [[3, "10", "10–20"], [4, "10", "20–35"], [4, "8–10", "35–50"]],
      ok: ["Elbows stay still", "Wrists straight", "Full stretch at the bottom", "Body stays still"],
      no: ["Swinging your hips", "Elbows drifting forward", "Leaning back", "Cutting the bottom short"],
      alt: ["incline_db_curl~2", "cable_curl", "db_curl"]
    },
    close_grip_bench: {
      n: "Close Grip Bench Press", eq: "Barbell · Flat Bench", p1: ["Triceps"], p2: ["Chest", "Front Delts"], map: "cable_pushdown",
      t: [2, 1, 2], r: 90, grip: "Overhand, shoulder width. No closer",
      st: ["Lie on the bench, hands shoulder width apart.", "Hold the bar over your shoulders.", "Lower it to the bottom of your chest, elbows close.", "Press up by straightening your elbows.", "Squeeze your triceps at the top.", "Inhale down, exhale up."],
      lv: [[3, "10", "20–30"], [4, "8–10", "35–60"], [4, "8", "60–90"]],
      ok: ["Elbows brush your ribs", "Wrists straight", "Shoulder blades pinned", "Full lock-out"],
      no: ["Hands too close together", "Flaring your elbows", "Bouncing the bar", "Bending the wrists back"],
      alt: ["skullcrusher~2", "cable_pushdown~0", "cable_pushdown~2"]
    },
    flat_skullcrusher: {
      n: "Skullcrusher", eq: "EZ Bar · Flat Bench", p1: ["Triceps (long head)"], p2: ["Forearms"], map: "skullcrusher", mv: "skullcrusher~0",
      t: [2, 1, 2], r: 75, grip: "Overhand on the inner angles of the EZ bar",
      st: ["Lie flat with the bar over your shoulders.", "Point your elbows at the ceiling, shoulder width.", "Bend only your elbows and lower the bar just behind your forehead.", "Straighten your arms and squeeze your triceps.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "10–16"], [3, "10–12", "18–28"], [4, "10–12", "28–40"]],
      ok: ["Upper arms stay still", "Elbows shoulder width", "Slow lowering", "Full lock-out"],
      no: ["Flaring your elbows", "Moving the upper arms", "Lowering too fast", "Arching your back"],
      alt: ["db_floor_skull", "overhead_ext~0", "overhead_ext~2"]
    },
    preacher_curl: {
      n: "Preacher Curl", eq: "EZ Bar · Preacher Bench", p1: ["Biceps"], p2: ["Brachialis"], map: "cable_curl",
      t: [2, 1, 3], r: 60, grip: "Underhand, shoulder width",
      st: ["Set the pad so your armpits rest on its top edge.", "Lay your upper arms flat on the pad.", "Curl the bar until your forearms are almost vertical.", "Squeeze for a second.", "Lower for 3 seconds until your arms are almost straight.", "Exhale up, inhale down."],
      lv: [[3, "10–12", "8–14"], [3, "12", "15–25"], [4, "12", "25–35"]],
      ok: ["Upper arms stay on the pad", "Slow lowering", "Wrists straight", "Almost full stretch"],
      no: ["Dropping the weight", "Lifting your elbows off the pad", "Snapping your elbows straight", "Rocking your body"],
      alt: ["incline_db_curl", "incline_db_curl~0", "cable_curl~2"]
    },
    db_curl: {
      n: "Dumbbell Curl", eq: "Dumbbells", p1: ["Biceps"], p2: ["Brachialis", "Forearms"], map: "cable_curl", mv: "incline_db_curl~1", k: "db",
      t: [2, 1, 2], r: 60, grip: "Underhand, palms up", each: 1,
      st: ["Stand tall, dumbbells at your sides, palms forward.", "Pin your elbows to your ribs.", "Curl both dumbbells to your shoulders.", "Squeeze for a second.", "Lower until your arms are straight.", "Exhale up, inhale down."],
      lv: [[3, "10–12", "5–8"], [3, "12", "9–13"], [4, "12", "14–20"]],
      ok: ["Elbows stay still", "Palms stay up", "Full stretch at the bottom", "Body stays still"],
      no: ["Swinging", "Elbows drifting forward", "Half reps", "Too much weight"],
      tip: "Stand tall, elbows pinned to your ribs, palms up. Curl both dumbbells and lower all the way.",
      alt: ["hammer_curl", "hammer_curl~1", "cable_reverse_curl~1"]
    },
    two_hand_ext: {
      n: "Two Hand Overhead Extension", eq: "One Dumbbell", p1: ["Triceps (long head)"], p2: ["Core"], map: "overhead_ext", mv: "overhead_ext~1", k: "db",
      t: [2, 1, 2], r: 60, grip: "Both palms under the top plate",
      st: ["Hold one dumbbell overhead with both hands.", "Keep your elbows close to your head.", "Lower it behind your head until you feel a stretch.", "Straighten your arms and squeeze.", "Inhale down, exhale up."],
      lv: [[3, "12", "6–10"], [3, "12", "12–18"], [4, "12–15", "20–28"]],
      ok: ["Elbows point forward", "Ribs down", "Full stretch", "Full lock-out"],
      no: ["Flaring your elbows", "Arching your back", "Moving the upper arms", "Loose dumbbell collars"],
      tip: "Hold one dumbbell with both hands and lower it behind your head. Ribs down, elbows in.",
      alt: ["overhead_ext", "db_floor_skull", "cable_pushdown~2"]
    },
    db_floor_skull: {
      n: "Dumbbell Skullcrusher", eq: "Dumbbells · Floor", p1: ["Triceps"], p2: ["Forearms"], map: "skullcrusher", k: "db",
      t: [2, 1, 2], r: 60, grip: "Neutral grip, palms facing each other", each: 1,
      st: ["Lie on the floor, dumbbells over your shoulders.", "Point your elbows at the ceiling, shoulder width.", "Bend only your elbows and lower the weights beside your ears.", "Straighten your arms and squeeze.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "4–6"], [3, "12", "7–11"], [4, "12", "12–16"]],
      ok: ["Upper arms stay still", "Elbows shoulder width", "Slow lowering", "Full lock-out"],
      no: ["Flaring your elbows", "Swinging the upper arms", "Dropping the weights", "Too much weight"],
      tip: "Lie down, elbows pointing at the ceiling. Bend only your elbows and lower the dumbbells beside your ears.",
      alt: ["two_hand_ext", "db_kickback", "cable_pushdown~2"]
    },
    db_kickback: {
      n: "Dumbbell Kickback", eq: "Dumbbells", p1: ["Triceps"], p2: ["Rear Delts"], map: "cable_pushdown", mv: "cable_pushdown~1", k: "db",
      t: [2, 1, 2], r: 45, grip: "Neutral grip, palms facing in", each: 1,
      st: ["Hinge forward with a flat back.", "Lift your elbows to your sides, level with your back.", "Straighten your arms behind you.", "Squeeze for a second.", "Bend slowly without dropping your elbows."],
      lv: [[3, "12–15", "2–4"], [3, "15", "5–7"], [4, "15", "8–11"]],
      ok: ["Upper arms stay still", "Full lock-out", "Pause at the top", "Light and strict"],
      no: ["Swinging the weights", "Dropping your elbows", "Rounding your back", "Too much weight"],
      tip: "Hinge forward, elbows at your sides. Straighten your arms behind you and pause.",
      alt: ["overhead_ext", "db_floor_skull", "cable_pushdown~2"]
    },

    /* ── abs ── */
    hanging_knee_raise: {
      n: "Hanging Knee Raise", eq: "Pull-Up Bar or Captain’s Chair", p1: ["Rectus Abdominis"], p2: ["Hip Flexors", "Obliques"], map: "cable_crunch", mv: "cable_crunch~2",
      t: [2, 1, 2], r: 60, grip: "Overhand, shoulder width",
      st: ["Hang from the bar with your shoulders pulled down.", "Curl your pelvis up and bring your knees above your hips.", "Pause and squeeze your abs.", "Lower slowly without swinging.", "Exhale up, inhale down."],
      lv: [[3, "8–12", "Bodyweight"], [3, "12–15", "Bodyweight"], [4, "15–20", "Bodyweight / weighted"]],
      ok: ["Pelvis curls up", "No swing", "Slow lowering", "Shoulders active"],
      no: ["Swinging your legs", "Only lifting your thighs", "Dropping your legs", "Hanging on loose shoulders"],
      alt: ["cable_crunch~0", "cable_crunch~1", "plank"]
    },
    db_crunch: {
      n: "Weighted Crunch", eq: "One Dumbbell · Floor", p1: ["Rectus Abdominis"], p2: ["Obliques"], map: "cable_crunch", k: "db",
      t: [2, 1, 2], r: 45, grip: "Palms on the ends of the dumbbell, at your upper chest",
      st: ["Lie down, knees bent, dumbbell on your upper chest.", "Press your lower back into the floor.", "Curl your ribs toward your hips.", "Lift your shoulder blades and squeeze.", "Lower slowly.", "Exhale up, inhale down."],
      lv: [[3, "12–15", "Bodyweight"], [3, "15", "4–8"], [4, "15–20", "10–16"]],
      ok: ["Lower back stays down", "A fist of space under your chin", "Slow and small", "Breathe out at the top"],
      no: ["Pulling with your neck", "Sitting all the way up", "Swinging the weight", "Holding your breath"],
      tip: "Dumbbell on your upper chest. Curl your ribs toward your hips and keep your lower back on the floor.",
      alt: ["plank", "russian_twist", "cable_crunch~2"]
    },
    russian_twist: {
      n: "Russian Twist", eq: "One Dumbbell · Floor", p1: ["Obliques"], p2: ["Rectus Abdominis"], map: "cable_crunch", k: "db",
      t: [2, 1, 2], r: 45, grip: "Palms on the ends of the dumbbell", per: "side",
      st: ["Sit with your knees bent and lean back about 45°.", "Hold the dumbbell in front of your chest.", "Turn your ribs to one side.", "Pause, then turn to the other side.", "Breathe out on every turn."],
      lv: [[3, "10", "2–4"], [3, "12", "5–8"], [4, "15", "9–14"]],
      ok: ["Long, straight back", "Ribs turn, not just the arms", "Slow and controlled", "Knees stay still"],
      no: ["Rounding your back", "Swinging your arms", "Rushing", "Holding your breath"],
      tip: "Lean back with a straight back and turn your ribs from side to side. Move slowly.",
      alt: ["db_crunch", "plank"]
    },
    plank: {
      n: "Plank", eq: "Bodyweight · Floor", p1: ["Core"], p2: ["Shoulders", "Glutes"], map: "cable_crunch", k: "body",
      t: [1, 5, 1], r: 45, grip: "Forearms flat, elbows under your shoulders", timed: 1,
      st: ["Rest on your forearms, elbows under your shoulders.", "Lift your knees and make one straight line.", "Squeeze your glutes and pull your ribs down.", "Breathe slowly and hold.", "Stop when your hips start to drop."],
      lv: [[3, "20–30", "Bodyweight"], [3, "40–60", "Bodyweight"], [4, "60–90", "Bodyweight"]],
      ok: ["Head, hips and heels in line", "Glutes tight", "Neck long", "Steady breathing"],
      no: ["Hips sagging", "Hips too high", "Holding your breath", "Looking up"],
      tip: "On your forearms, one straight line from head to heels. Hold 20–60 seconds per set instead of counting reps.",
      alt: ["db_crunch", "russian_twist"]
    }
  };

  /* offered only as alternatives */
  var ONLY_ALT = {
    reverse_pec_deck: { k: "machine", n: "Reverse Pec Deck", eq: "Pec Deck / Rear Delt Machine", tip: "Sit facing the pad, handles at shoulder height. Sweep both arms wide and back with soft elbows." },
    chair_push_up: { k: "body", n: "Incline Push-Up", eq: "Sturdy Chair, Sofa or Step", mv: "incline_push_up", tip: "Hands on a stable edge to make it easier. Use a lower surface as you get stronger." },
    chair_bulgarian: { k: "db", n: "Bulgarian Split Squat", eq: "Dumbbells · Chair or Sofa", mv: "leg_extension~1", tip: "Back foot on a stable chair or sofa. Drop straight down and drive up through your front foot." },
    sofa_hip_thrust: { k: "body", n: "Single Leg Hip Thrust", eq: "Bodyweight · Sofa", mv: "hip_thrust~2", tip: "Shoulders on the edge of a sofa, one foot planted. Lift your hips level and don’t let them tilt." }
  };

  /* icon and cue (and a clearer name) for 7-Day exercises when a new plan offers them as alternatives */
  var AS_ALT = {
    push_up: ["body", "No equipment at all. Keep one straight line from head to heels and touch your chest close to the floor."],
    incline_press: ["bb", "Same bench angle with a barbell. Lower it to your upper chest and press up and slightly back.", "Incline Barbell Press"],
    machine_fly: ["machine", "Back on the pad, one arm at a time. Sweep your arm across with a soft elbow and squeeze your chest."],
    wide_pulldown: ["cable", "The same pull with a weight you choose. Bring the bar to your upper chest and let it rise all the way."],
    close_pulldown: ["cable", "V handle, elbows down to your ribs. Pause for a second at your upper chest."],
    db_row: ["db", "Hand and knee on a bench, back flat. Pull the dumbbell to your hip and keep your shoulders square."],
    db_rdl: ["db", "Dumbbells in front of your thighs. Push your hips back with a flat back until your hamstrings stretch."],
    db_overhead_press: ["db", "Each arm moves freely. Press from shoulder height until your arms are straight, ribs down."],
    db_side_raise: ["db", "Lead with your elbows and stop at shoulder height. Take 3 seconds to lower."],
    cable_curl: ["cable", "Low pulley, straight bar, elbows pinned. The cable keeps tension from bottom to top."],
    incline_db_curl: ["db", "Lie back on a 45° bench with your arms hanging. You get a long stretch at the bottom."],
    hammer_curl: ["db", "Palms facing each other. It trains the biceps, the muscle under it and your forearms."],
    overhead_ext: ["db", "One arm at a time, elbow close to your head. Lower the dumbbell behind your head and straighten."],
    calf_raise: ["machine", "Straight knees shift the work to the big outer calf muscle. Pause at the top and stretch at the bottom."]
  };

  /* ───────────────────────── days ───────────────────────── */
  var FULL_REST = {
    id: "sun", dow: 0, short: "Sun", name: "Sunday", title: "Rest Day", word: "Rest", muscles: "Recover · Walk · Stretch", rest: 1, ex: [],
    stretch: ["back", "chest", "quads", "hamstrings", "glutes"], prio: "",
    tips: [["Recover", "Muscle is built between workouts. Sleep 7–9 hours and eat enough protein today too."], ["Move", "A 20–30 minute easy walk helps sore legs more than the sofa does."], ["Plan", "Look at last week’s log and pick one exercise to add a little weight or a rep to."]]
  };
  var W_BAR = "Weights are starting ranges. Pick one that leaves you 1–2 good reps in reserve, and add a little when every set feels solid.";
  var W_DB = "“Each” means per dumbbell. If your dumbbells are too light, slow the lowering to 4 seconds or add reps. If they are too heavy, use one with both hands.";

  var SIDE = { note: "", each: 1, ph: 1, ar: 0.94, still: 1 };      // the PDF has no photos of this one, so show stills of the 3D demo

  var SIX = [
    {
      id: "mon", dow: 1, short: "Mon", name: "Monday", title: "Chest Day", word: "Chest", muscles: "Chest · Front Delts · Triceps",
      ex: ["bench_press", "incline_db_press", "cable_crossover", "chest_dip", "push_up"],
      stretch: ["chest", "shoulders", "arms"], prio: "shoulder",
      tips: [["Weights", W_BAR], ["Focus", "Bench first, while you are fresh. Do two or three lighter sets of it before your first working set."], ["Safety", "Use safety arms or a spotter for the barbell bench press, and never bench heavy alone without them."]]
    },
    {
      id: "tue", dow: 2, short: "Tue", name: "Tuesday", title: "Back Day", word: "Back", muscles: "Lats · Traps · Lower Back",
      ex: ["deadlift", "pull_up", "barbell_row", "seated_cable_row", "straight_arm_pulldown"],
      stretch: ["back", "hamstrings", "arms"], prio: "hip",
      tips: [["Weights", W_BAR], ["Focus", "Pull with your elbows, not your hands. Think of your hands as hooks."], ["Safety", "New to deadlifts? Learn the hinge with a light bar first and end the set as soon as your back starts to round."]]
    },
    {
      id: "wed", dow: 3, short: "Wed", name: "Wednesday", title: "Leg Day", word: "Legs", muscles: "Quads · Glutes · Calves",
      ex: ["back_squat", ["leg_press", { alt: ["leg_press~0", "goblet_squat", "leg_extension~0"] }], "db_lunge", "leg_extension", ["calf_raise", { alt: ["db_calf_raise", "calf_raise~1", "calf_raise~0"] }]],
      stretch: ["quads", "hamstrings", "glutes", "calves"], prio: "hip",
      tips: [["Weights", W_BAR], ["Focus", "Depth before weight. A lighter squat to parallel beats a heavy half squat."], ["Tip", "Take the full rest between squat sets. Your legs need it more than your lungs do."]]
    },
    {
      id: "thu", dow: 4, short: "Thu", name: "Thursday", title: "Shoulder Day", word: "Shoulders", muscles: "Delts · Traps",
      ex: ["barbell_ohp", "arnold_press", ["db_side_raise", SIDE], "face_pull", "barbell_shrug"],
      stretch: ["shoulders", "chest", "back"], prio: "shoulder",
      tips: [["Weights", W_BAR], ["Focus", "Press heavy, raise light. Side raises and face pulls work best with weights you fully control."], ["Tip", "Don’t skip face pulls: they balance all the pressing and keep your shoulders happy."]]
    },
    {
      id: "fri", dow: 5, short: "Fri", name: "Friday", title: "Arm Day", word: "Arms", muscles: "Biceps · Triceps · Forearms",
      ex: ["barbell_curl", "close_grip_bench", ["hammer_curl", { each: 1 }], "flat_skullcrusher", "preacher_curl", "cable_pushdown"],
      stretch: ["arms", "shoulders"], prio: "shoulder",
      tips: [["Weights", W_BAR], ["Focus", "Biceps and triceps take turns here, so one rests while the other works."], ["Tip", "Keep your upper arms still. If they swing, the weight is too heavy."]]
    },
    {
      id: "sat", dow: 6, short: "Sat", name: "Saturday", title: "Legs & Abs", word: "Legs & Abs", muscles: "Hamstrings · Glutes · Core",
      ex: ["barbell_rdl", "hip_thrust", "leg_curl", "seated_calf", "hanging_knee_raise", ["cable_crunch", { alt: ["cable_crunch~0", "cable_crunch~1", "russian_twist"] }]],
      stretch: ["hamstrings", "glutes", "calves", "back"], prio: "hip",
      tips: [["Weights", W_BAR], ["Focus", "Wednesday was for the front of your legs. Today is for the back: push your hips, squeeze your glutes."], ["Tip", "Last session of the week. Tomorrow is a rest day, so finish strong."]]
    },
    FULL_REST
  ];

  var DUMB = [
    {
      id: "mon", dow: 1, short: "Mon", name: "Monday", title: "Chest", word: "Chest", muscles: "Chest · Front Delts · Triceps",
      ex: ["db_floor_press", "db_squeeze_press", "db_floor_fly", "db_push_up"],
      stretch: ["chest", "shoulders", "arms"], prio: "shoulder",
      tips: [["Weights", W_DB], ["Focus", "Pause on the floor for a full second. No bounce means your chest does all the work."], ["Tip", "To get heavy dumbbells into place, sit with them on your thighs and roll back with them."]]
    },
    {
      id: "tue", dow: 2, short: "Tue", name: "Tuesday", title: "Back", word: "Back", muscles: "Lats · Rhomboids · Traps",
      ex: ["bent_db_row", "one_arm_row", "db_pullover", "db_shrug"],
      stretch: ["back", "shoulders", "arms"], prio: "shoulder",
      tips: [["Weights", W_DB], ["Focus", "Pull with your elbows and squeeze your shoulder blades. Keep your back flat on every rep."], ["Tip", "Check that the dumbbell’s collars are tight before every pullover."]]
    },
    {
      id: "wed", dow: 3, short: "Wed", name: "Wednesday", title: "Legs", word: "Legs", muscles: "Quads · Hamstrings · Glutes · Calves",
      ex: ["goblet_squat", ["db_rdl", { each: 1, alt: ["db_glute_bridge", "sumo_squat", "leg_curl~2"] }], ["db_lunge", { alt: ["split_squat", "chair_bulgarian", "goblet_squat"] }], "db_glute_bridge", "db_calf_raise"],
      stretch: ["quads", "hamstrings", "glutes", "calves"], prio: "hip",
      tips: [["Weights", W_DB], ["Focus", "Go deep and slow. With lighter weights, range and control are what make it hard."], ["Tip", "Put a folded towel between the dumbbell and your hips for the glute bridge."]]
    },
    {
      id: "thu", dow: 4, short: "Thu", name: "Thursday", title: "Shoulders", word: "Shoulders", muscles: "Delts · Traps",
      ex: [
        ["db_overhead_press", { n: "Dumbbell Shoulder Press", eq: "Dumbbells", each: 1, alt: ["arnold_press", "db_overhead_press~2", "front_raise"] }],
        ["db_side_raise", { note: "", each: 1, ph: 1, ar: 0.94, still: 1, alt: ["front_raise", "arnold_press", "reverse_fly"] }], "front_raise", "reverse_fly"
      ],
      stretch: ["shoulders", "chest", "back"], prio: "shoulder",
      tips: [["Weights", W_DB], ["Focus", "Press with your heavier pair, then drop to a light pair for the three raises."], ["Tip", "Only have one pair? Do the raises one arm at a time and slow them down."]]
    },
    {
      id: "fri", dow: 5, short: "Fri", name: "Friday", title: "Arms", word: "Arms", muscles: "Biceps · Triceps · Forearms",
      ex: ["db_curl", "two_hand_ext", ["hammer_curl", { eq: "Dumbbells", each: 1, alt: ["hammer_curl~1", "db_curl", "cable_reverse_curl~1"] }], "db_floor_skull", "db_kickback"],
      stretch: ["arms", "shoulders"], prio: "shoulder",
      tips: [["Weights", W_DB], ["Focus", "Biceps and triceps take turns, so one rests while the other works."], ["Tip", "Keep your upper arms still. If they swing, go lighter."]]
    },
    {
      id: "sat", dow: 6, short: "Sat", name: "Saturday", title: "Legs & Abs", word: "Legs & Abs", muscles: "Glutes · Quads · Core",
      ex: ["sumo_squat", "split_squat", "db_crunch", "russian_twist", "plank"],
      stretch: ["quads", "glutes", "hamstrings", "back"], prio: "hip",
      tips: [["Weights", W_DB], ["Focus", "Breathe out on the hard part of every rep. It switches your abs on."], ["Tip", "Last session of the week. Tomorrow is a rest day, so finish strong."]]
    },
    FULL_REST
  ];

  /* a warm-up that needs no equipment: the same moves as the main one, without the treadmill and the band */
  function pick(block, ids) { var ms = G.WARM.filter(function (b) { return b.id === block; })[0].moves; return ids.map(function (id) { return ms.filter(function (m) { return m.id === id; })[0]; }); }
  var DUMB_WARM = [
    { id: "cardio", title: "Light cardio", time: "3 min", sub: "Raise your heart rate. Alternate the two for 30 seconds each, three times round.", moves: pick("dynamic", ["high_knees", "butt_kicks"]) },
    { id: "dynamic", title: "Dynamic warm-up", time: "3 moves", sub: "Move through full ranges, no holding.", moves: pick("dynamic", ["leg_swings", "arm_circles", "walking_lunges"]) },
    { id: "shoulder", title: "Shoulder mobility", time: "2 moves", sub: "Open the shoulders before pressing and pulling.", moves: pick("shoulder", ["wall_slides"]).concat(pick("activation", ["scap_pushups"])) },
    { id: "hip", title: "Hip mobility", time: "3 moves", sub: "Unlock the hips for squats, hinges and lunges.", moves: pick("hip", ["hip_90_90", "deep_squat_hold", "hip_circles"]) },
    { id: "activation", title: "Light activation", time: "2 moves", sub: "Wake up the muscles you are about to use.", moves: pick("activation", ["glute_bridge", "dead_bug"]) }
  ];

  /* ───────────────────────── put it together ───────────────────────── */
  Object.keys(NEW).forEach(function (id) { var e = NEW[id]; e.img = id; e.ar = 0.94; e.still = 1; X[id] = e; });      // still: the start and end pictures are stills of the 3D demo
  /* turn alternative ids into the [kind, name, equipment, cue] rows of data.js, with the id as a fifth value */
  function row(ref) {
    var m = /^(.+)~(\d)$/.exec(ref), a = m && X[m[1]].alt[+m[2]], e = X[ref] || ONLY_ALT[ref], s = AS_ALT[ref] || [];
    return m ? [a[0], a[1], a[2], a[3], ref] : [e.k || s[0], s[2] || e.n, e.eq, e.tip || s[1], ref];
  }
  Object.keys(NEW).forEach(function (id) { X[id].alt = X[id].alt.map(row); });
  [SIX, DUMB].forEach(function (days) { days.forEach(function (d) { d.ex.forEach(function (x) { if (Array.isArray(x) && x[1].alt) x[1].alt = x[1].alt.map(row); }); }); });

  /* Corrected takes on the original 3D demos: full lock-outs, straight arms at the start, straight wrists, one arm where the exercise says one arm, bodies on the pads instead of in them.
     All plans use them (`demo: BETTER` below). The originals are still in gym3d.js: leave out a line here to get one back. */
  var BETTER = {
    "push_up": "classic_push_up", "push_up~0": "incline_push_up", "cable_pushdown~2": "close_push_up",
    "db_overhead_press": "db_shoulder_press", "db_overhead_press~0": "machine_shoulder_press", "db_overhead_press~1": "barbell_ohp",
    "barbell_row": "bent_barbell_row", "barbell_row~0": "tbar_row", "barbell_row~2": "bent_db_row", "wide_pulldown~1": "straight_arm_pulldown",
    "db_rdl": "db_romanian", "db_rdl~0": "barbell_rdl", "hip_thrust": "barbell_hip_thrust", "calf_raise~0": "leg_press_calf", "skullcrusher~1": "close_grip_bench",
    "cable_curl~1": "preacher_curl", "seated_row": "one_arm_cable_row", "machine_reverse_fly": "one_arm_reverse_fly",
    "push_up~2": "machine_chest_press", "cable_pushdown~0": "triceps_dip_machine", "seated_row~1": "one_arm_machine_row", "cable_crunch~1": "decline_crunch",
    "leg_press": "sled_leg_press", "leg_curl": "lying_leg_curl", "calf_raise~2": "seated_calf_raise",
    "incline_press~2": "machine_incline_press", "barbell_row~1": "chest_supported_row", "cable_crunch~0": "machine_crunch",
    "db_row": "bench_db_row", "seated_row~0": "bench_db_row", "db_rdl~1": "hinge_back_extension", "leg_curl~2": "nordic_curl",
    "leg_press~0": "sled_hack_squat", "hip_thrust~0": "machine_hip_thrust", "leg_extension~1": "bulgarian_split_squat",
    "cable_side_raise": "cable_lateral_raise", "db_side_raise~0": "cable_lateral_raise", "hammer_curl~1": "cross_body_curl",
    "hip_thrust~2": "single_leg_hip_thrust", "db_rdl~2": "cable_pull_through", "leg_curl~1": "ball_leg_curl",
    "hip_thrust~1": "floor_glute_bridge", "db_row~2": "bar_inverted_row", "wide_pulldown~0": "wide_pull_up", "close_pulldown~0": "close_chin_up",
    "cable_curl": "straight_bar_cable_curl", "cable_curl~0": "barbell_curl", "cable_curl~2": "band_curl", "incline_db_curl": "incline_bench_curl",
    "incline_db_curl~0": "bayesian_curl", "incline_db_curl~1": "standing_db_curl", "incline_db_curl~2": "ez_bar_curl",
    "cable_reverse_curl": "cable_overhand_curl", "cable_reverse_curl~0": "ez_reverse_curl", "cable_reverse_curl~1": "db_reverse_curl", "cable_reverse_curl~2": "rope_hammer_curl",
    "hammer_curl": "db_hammer_curl", "hammer_curl~0": "rope_hammer_curl", "hammer_curl~2": "band_hammer_curl",
    "cable_pushdown": "bar_pushdown", "cable_pushdown~1": "db_kickback", "skullcrusher": "incline_skullcrusher", "skullcrusher~0": "ez_skullcrusher", "skullcrusher~2": "parallel_bar_dip",
    "overhead_ext": "one_arm_overhead_ext", "overhead_ext~0": "rope_overhead_ext", "overhead_ext~1": "two_hand_overhead_ext", "overhead_ext~2": "ez_overhead_ext",
    "barbell_shrug": "bar_shrug", "barbell_shrug~0": "db_shrug", "barbell_shrug~1": "smith_shrug", "barbell_shrug~2": "cable_shrug",
    "incline_press": "incline_bench_press", "incline_press~0": "incline_dumbbell_press", "incline_press~1": "smith_incline_press", "push_up~1": "db_bench_press", "db_overhead_press~2": "pike_push_up",
    "machine_fly": "pec_deck_fly", "machine_fly~0": "one_arm_cable_fly", "machine_fly~2": "band_fly", "machine_reverse_fly~1": "cable_rear_fly", "machine_reverse_fly~2": "rope_face_pull",
    "cable_side_raise~1": "lateral_raise_machine", "db_side_raise~1": "lateral_raise_machine", "cable_side_raise~2": "one_arm_band_raise",
    "wide_pulldown": "lat_pulldown", "wide_pulldown~2": "band_lat_pulldown", "close_pulldown": "v_bar_pulldown", "close_pulldown~1": "underhand_pulldown", "close_pulldown~2": "kneeling_single_pulldown",
    "seated_row~2": "band_seated_row", "db_row~0": "incline_db_row", "db_row~1": "two_hand_cable_row", "cable_crunch": "kneeling_cable_crunch", "cable_crunch~2": "hanging_knee_lift",
    "leg_press~1": "barbell_back_squat", "leg_press~2": "db_goblet_squat", "leg_extension": "seated_leg_extension", "leg_extension~0": "heel_goblet_squat", "leg_extension~2": "wall_sit_hold",
    "leg_curl~0": "seated_leg_curl", "calf_raise": "standing_calf_raise", "calf_raise~1": "one_leg_calf_raise"
  };

  G.ONLY_ALT = ONLY_ALT; G.altRow = row;      // run.js uses row() too
  /* lines of page text that differ between the plans */
  var VIDEOS = " Form videos stream from YouTube and belong to their creators.";
  var OWN = { work: "Each demo plays at the exercise’s own tempo. The first number is the move, the second the hold and the third the return. Pick your level and log every set.", hand: "Progressive overload, recovery and form. The same rules fit every plan." };
  G.HOME_NOTE = "Each plan keeps its own log and streak on this device." + VIDEOS;
  G.PLANS = [
    {
      id: "7-day", key: "gym7.v1", name: "7-Day Gym", accent: "mon", cover: "wide_pulldown", cam: [35, 14, 0.9], days: G.DAYS, warm: G.WARM, synced: 1,
      demo: Object.assign({}, BETTER, { "incline_db_curl~1": "one_arm_db_curl" }),      // this plan curls one arm at a time
      tag: "7 workouts · full gym", about: "A different focus every day: upper torso, arms, shoulders and abs, back, chest and legs.",
      work: "Each photo pair plays at your plan’s tempo. The first number is the move, the second the hold and the third the return. Pick your level and log every set.",
      hand: "Progressive overload, recovery and form, taken from your plan.",
      foot: "Plan, photos and tips are from your 7-Day Gym Workout Schedule PDF." + VIDEOS
    },
    {
      id: "6-day", key: "gym6.v1", name: "6-Day Gym", accent: "fri", cover: "deadlift", cam: [56, 11, 0.74], days: SIX, warm: G.WARM, demo: BETTER,
      tag: "6 workouts · full gym", about: "The classic split with the classic lifts: chest, back, legs, shoulders, arms, then legs and abs. Sunday off.",
      work: OWN.work, hand: OWN.hand, foot: "A classic body-part split written for this site. Photos of the exercises it shares with the 7-Day Gym are from your PDF." + VIDEOS
    },
    {
      id: "dumbbells", key: "gymdb.v1", name: "Dumbbells Only", accent: "sat", cover: "db_lunge", cam: [44, 11, 0.7], days: DUMB, warm: DUMB_WARM, demo: BETTER, home: 1,
      tag: "6 workouts · just dumbbells", about: "Train at home or anywhere with a pair of dumbbells. No bench, no machines. Sunday off.",
      work: OWN.work, hand: OWN.hand, foot: "A dumbbell plan written for this site. Photos of the exercises it shares with the 7-Day Gym are from your PDF." + VIDEOS
    }
  ];
})();
