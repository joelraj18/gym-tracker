/* 7-Day Gym — plan data, transcribed from the supplied PDF.
   lv = [[sets, reps, weight], …] for Beginner / Intermediate / Advanced.
   t  = tempo [START→END, hold, END→START] seconds (PDF "2-1-2" etc.).      */
window.GYM = (function () {
  "use strict";

  var LEVELS = ["Beginner", "Intermediate", "Advanced"];

  /* ───────────────────────── exercises ───────────────────────── */
  var X = {
    incline_press: {
      n: "Incline Press", eq: "Barbell · Incline Bench", p1: ["Chest", "Front Delts"], p2: ["Triceps"],
      t: [2, 1, 2], r: 90, grip: "Slightly wider than shoulder width",
      st: ["Set bench to 30–45°.", "Grip bar slightly wider than shoulders.", "Lower bar to upper chest.", "Drive feet into floor.", "Push bar up and slightly back.", "Inhale down, exhale up."],
      lv: [[3, "10", "20–30"], [4, "10", "40–60"], [4, "12", "60–90"]],
      ok: ["Elbows at 45–75°", "Wrists straight", "Shoulder blades retracted", "Feet flat on floor"],
      no: ["Flaring elbows out too wide", "Bouncing bar off chest", "Using too much lower back arch"],
      img: "incline_press", ar: 0.82, yt: "incline barbell bench press proper form"
    },
    wide_pulldown: {
      n: "Wide Grip Pulldown", eq: "Lat Pulldown Machine", p1: ["Lats"], p2: ["Biceps", "Rear Delts"],
      t: [2, 1, 2], r: 90, grip: "Wide grip (overhand)",
      st: ["Grab bar wider than shoulders.", "Lean back slightly.", "Pull bar down to upper chest.", "Squeeze shoulder blades.", "Control the movement up.", "Exhale down, inhale up."],
      lv: [[3, "10", "20–30"], [4, "10", "40–60"], [4, "12", "60–90"]],
      ok: ["Chest up", "Shoulders down", "Pull with lats", "Full stretch at top"],
      no: ["Pulling behind head", "Leaning too far back", "Using momentum"],
      img: "wide_pulldown", ar: 0.83, yt: "wide grip lat pulldown proper form"
    },
    db_row: {
      n: "Dumbbell Row", eq: "Dumbbell · Bench", p1: ["Lats", "Rhomboids"], p2: ["Biceps", "Rear Delts"],
      t: [2, 1, 2], r: 75, grip: "Neutral grip (handle)",
      st: ["Hinge at hips, keep back flat.", "One hand and knee on bench.", "Pull dumbbell to hip.", "Elbow close to body.", "Squeeze back at top.", "Inhale down, exhale up."],
      lv: [[3, "10", "8–14"], [4, "10", "18–28"], [4, "12", "30–44"]],
      ok: ["Flat back", "Elbow close", "Full range", "Core braced"],
      no: ["Rounding back", "Pulling too high", "Twisting torso"],
      img: "db_row", ar: 0.96, yt: "one arm dumbbell row proper form"
    },
    cable_side_raise: {
      n: "Single Arm Cable Side Raise", eq: "Cable Machine", p1: ["Lateral Delts"], p2: ["Traps"],
      t: [2, 1, 3], r: 60, grip: "Neutral grip (single handle)",
      st: ["Stand sideways to cable.", "Handle at thigh height.", "Raise arm to shoulder height.", "Slight bend in elbow.", "Control the negative.", "Inhale down, exhale up."],
      lv: [[3, "12", "5–10"], [3, "15", "10–15"], [4, "15", "15–25"]],
      ok: ["Lead with elbow", "Slight elbow bend", "Stop at shoulder height", "Controlled motion"],
      no: ["Using momentum", "Raising above shoulder", "Leaning to side"],
      img: "cable_side_raise", ar: 0.93, yt: "single arm cable lateral raise proper form",
      note: "In the photo the arm finishes slightly above shoulder height. Stop level with the shoulder."
    },
    incline_db_curl: {
      n: "Incline Dumbbell Curl", eq: "Dumbbells · Incline Bench", p1: ["Biceps"], p2: ["Brachialis", "Forearms"],
      t: [2, 1, 2], r: 60, grip: "Supinated grip (palms up)",
      st: ["Set bench to 45° incline.", "Arms fully extended, palms up.", "Curl dumbbells up, keeping elbows pinned.", "Squeeze biceps at the top.", "Inhale down, exhale up."],
      lv: [[3, "10", "6–8"], [3, "12", "10–14"], [4, "12", "14–20"]],
      ok: ["Elbows stay back", "Full range of motion", "Controlled movement", "No body swinging"],
      no: ["Swinging the body", "Moving elbows forward", "Using too much weight"],
      img: "incline_db_curl", ar: 0.79, yt: "incline dumbbell curl proper form"
    },
    cable_pushdown: {
      n: "Cable Pushdown", eq: "Cable Machine · Rope / Straight Bar", p1: ["Triceps (all heads)"], p2: ["Anconeus", "Forearms"],
      t: [2, 1, 2], r: 60, grip: "Rope grip (neutral)",
      st: ["Stand upright, elbows at sides.", "Grip rope or bar.", "Push down until arms are fully extended.", "Squeeze triceps at the bottom.", "Inhale up, exhale down."],
      lv: [[3, "12", "15–20"], [3, "12", "25–35"], [4, "12", "35–50"]],
      ok: ["Elbows pinned", "Full extension", "Squeeze triceps", "Controlled tempo"],
      no: ["Flaring elbows", "Leaning forward", "Using momentum", "Partial range"],
      img: "cable_pushdown", ar: 0.82, yt: "triceps rope pushdown proper form"
    },
    cable_reverse_curl: {
      n: "Cable Reverse Curl", eq: "Cable Machine · Straight Bar", p1: ["Brachioradialis", "Biceps"], p2: ["Forearms"],
      t: [2, 1, 2], r: 60, grip: "Overhand grip (palms down)",
      st: ["Attach straight bar to low pulley.", "Overhand grip (palms down).", "Curl bar up while keeping wrists straight.", "Squeeze at the top.", "Inhale down, exhale up."],
      lv: [[3, "12", "10–15"], [3, "12", "15–25"], [4, "12", "25–35"]],
      ok: ["Wrists straight", "Elbows stay close", "Full range of motion", "Controlled movement"],
      no: ["Bending wrists", "Using body swing", "Raising elbows", "Too much weight"],
      img: "cable_reverse_curl", ar: 0.88, yt: "cable reverse curl proper form"
    },
    overhead_ext: {
      n: "Single Arm Overhead Extension", eq: "Dumbbell", p1: ["Triceps (long head)"], p2: ["Shoulders", "Upper Back"],
      t: [2, 1, 2], r: 60, grip: "Neutral grip (dumbbell)",
      st: ["Hold dumbbell overhead.", "Keep upper arm close to head.", "Lower dumbbell behind head by bending elbow.", "Extend arm fully at the top.", "Inhale down, exhale up."],
      lv: [[3, "10", "4–6"], [3, "12", "8–12"], [4, "12", "12–16"]],
      ok: ["Elbow close to head", "Full extension", "Controlled tempo", "Upright posture"],
      no: ["Flaring elbow", "Arching the back", "Using heavy weight", "Short range of motion"],
      img: "overhead_ext", ar: 0.91, yt: "single arm dumbbell overhead triceps extension form",
      note: "In the END photo the free hand joins in. Keep it off the weight and work one arm at a time."
    },
    db_overhead_press: {
      n: "Dumbbell Overhead Press", eq: "Dumbbells · Bench (optional)", p1: ["Front Delts", "Lateral Delts", "Triceps"], p2: ["Upper Chest", "Traps"],
      t: [2, 1, 2], r: 90, grip: "Overhand grip, palms facing forward",
      st: ["Sit or stand with dumbbells at shoulder height.", "Palms forward, core tight.", "Press dumbbells overhead until arms are fully extended.", "Lower with control.", "Inhale down, exhale up."],
      lv: [[3, "10", "8–12"], [4, "10", "14–20"], [4, "12", "20–30"]],
      ok: ["Core tight", "Full range of motion", "Wrists neutral", "Elbows slightly in front", "Control the weight"],
      no: ["Arching lower back", "Using legs to push", "Flaring elbows", "Pressing too fast", "Incomplete range"],
      img: "db_overhead_press", ar: 0.78, yt: "dumbbell shoulder press proper form"
    },
    db_side_raise: {
      n: "Dumbbell Side Raise", eq: "Dumbbells", p1: ["Lateral Delts"], p2: ["Upper Traps", "Supraspinatus"],
      t: [2, 1, 3], r: 60, grip: "Neutral grip (palms facing in)",
      st: ["Stand tall, slight bend in elbows.", "Raise arms out to sides until parallel to floor.", "Lead with elbows.", "Lower slowly and under control.", "Inhale down, exhale up."],
      lv: [[3, "12", "4–6"], [3, "15", "8–10"], [4, "15", "10–14"]],
      ok: ["Slight elbow bend", "Raise to shoulder height", "Control the negative", "Avoid shoulder shrug", "Smooth movement"],
      no: ["Using too much weight", "Swinging the body", "Shrugging shoulders", "Raising above shoulder", "Fast, jerky reps"],
      img: "db_side_raise", ph: 0, fig: "db_side_raise", yt: "dumbbell lateral raise proper form",
      note: "The photos in the PDF don't match the movement, so this one uses an animated diagram instead."
    },
    machine_reverse_fly: {
      n: "Single Arm Machine Reverse Fly", eq: "Pec Deck / Rear Delt Machine", p1: ["Rear Delts", "Rhomboids"], p2: ["Traps", "Infraspinatus"],
      t: [2, 1, 3], r: 60, grip: "Neutral grip",
      st: ["Sit facing the pad.", "Grip handle, arm slightly bent.", "Drive elbow back, squeeze rear delt.", "Stop when arm is in line with body.", "Inhale return, exhale squeeze."],
      lv: [[3, "12", "10–15"], [3, "15", "15–25"], [4, "15", "25–35"]],
      ok: ["Chest on pad", "Elbow leads the motion", "Squeeze at the end", "Control the negative", "Keep shoulders down"],
      no: ["Using momentum", "Rounding shoulders", "Too much weight", "Partial range", "Lifting elbows too high"],
      img: "machine_reverse_fly", ph: 0, fig: "machine_reverse_fly", yt: "single arm reverse fly machine rear delt proper form",
      note: "The photos in the PDF don't show the pull-back, so this one uses an animated diagram (front view) instead."
    },
    cable_crunch: {
      n: "Cable Crunch", eq: "Cable Machine · Rope", p1: ["Rectus Abdominis"], p2: ["Obliques", "Transverse Abdominis"],
      t: [2, 1, 2], r: 60, grip: "Neutral grip (rope)",
      st: ["Kneel facing away from machine.", "Rope behind head.", "Crunch down by contracting abs and rounding spine.", "Bring elbows toward knees.", "Inhale up, exhale crunch down."],
      lv: [[3, "15", "20–30"], [3, "20", "30–40"], [4, "20", "40–60"]],
      ok: ["Round spine", "Elbows to knees", "Control the movement", "Squeeze abs hard", "Avoid pulling with arms"],
      no: ["Pulling with arms", "Arching lower back", "Using too much weight", "Not squeezing abs", "Rushing reps"],
      img: "cable_crunch", ar: 0.94, yt: "kneeling cable crunch proper form"
    },
    barbell_row: {
      n: "Barbell Row", eq: "Barbell", p1: ["Lats", "Rhomboids", "Traps"], p2: ["Biceps", "Rear Delts", "Spinal Erectors"],
      t: [2, 1, 2], r: 90, grip: "Pronated grip (overhand)",
      st: ["Hinge at hips, slight bend in knees.", "Grip bar slightly wider than shoulders.", "Pull bar to lower chest / upper abdomen.", "Squeeze shoulder blades together.", "Inhale down, exhale row up."],
      lv: [[3, "10", "20–30"], [4, "10", "40–60"], [4, "12", "60–90"]],
      ok: ["Back flat, chest up", "Pull to lower chest", "Elbows close to body", "Controlled movement", "Core braced"],
      no: ["Rounding lower back", "Pulling to stomach", "Flaring elbows", "Using momentum", "Shrugging shoulders"],
      img: "barbell_row", ar: 0.77, yt: "barbell bent over row proper form"
    },
    close_pulldown: {
      n: "Close Grip Pulldown", eq: "Lat Pulldown Machine", p1: ["Lats"], p2: ["Biceps", "Lower Traps", "Rear Delts"],
      t: [2, 1, 2], r: 90, grip: "Close / neutral grip (palms facing each other)",
      st: ["Sit and secure thighs under pad.", "Use close (V-bar) or neutral grip.", "Pull handle to upper chest.", "Squeeze shoulder blades down and back.", "Inhale up, exhale pulling down."],
      lv: [[3, "10", "20–30"], [4, "10", "40–60"], [4, "12", "60–90"]],
      ok: ["Chest up", "Pull to upper chest", "Elbows down", "Full range of motion", "Control the negative"],
      no: ["Leaning too far back", "Using heavy weight", "Pulling behind neck", "Flaring elbows", "Incomplete range"],
      img: "close_pulldown", ar: 0.83, yt: "close grip lat pulldown v bar proper form",
      note: "The photo shows a straight, shoulder-width bar. Your plan calls for a close, neutral (V-bar) grip, so use a V-handle."
    },
    seated_row: {
      n: "Single Arm Seated Row", eq: "Cable Machine", p1: ["Lats", "Rhomboids"], p2: ["Biceps", "Rear Delts", "Traps"],
      t: [2, 1, 2], r: 75, grip: "Neutral grip (single handle)",
      st: ["Sit tall, grab single handle.", "Chest up, slight bend forward.", "Pull handle to side of waist.", "Squeeze shoulder blade.", "Inhale forward, exhale pulling back."],
      lv: [[3, "10", "10–15"], [4, "10", "15–25"], [4, "12", "25–35"]],
      ok: ["Chest up", "Pull to hip", "Elbow close to body", "Squeeze at the end", "Slow and controlled"],
      no: ["Twisting torso", "Leaning back too much", "Pulling to stomach", "Using momentum", "Shoulders shrugging"],
      img: "seated_row", ar: 0.9, yt: "single arm seated cable row proper form"
    },
    barbell_shrug: {
      n: "Barbell Shrug", eq: "Barbell", p1: ["Upper Traps"], p2: ["Forearms", "Rhomboids"],
      t: [2, 1, 2], r: 60, grip: "Overhand grip (pronated)",
      st: ["Stand tall, barbell in front.", "Arms straight, grip shoulder width.", "Shrug shoulders straight up.", "Squeeze at the top.", "Inhale down, exhale shrug up."],
      lv: [[3, "12", "20–30"], [3, "15", "30–50"], [4, "15", "50–80"]],
      ok: ["Shoulders up only", "Arms straight", "Squeeze at the top", "Controlled tempo", "Full range"],
      no: ["Rolling shoulders", "Using arms to lift", "Leaning forward", "Jerking the weight", "Incomplete range"],
      img: "barbell_shrug", ar: 0.96, yt: "barbell shrug proper form"
    },
    push_up: {
      n: "Push-Up", eq: "Bodyweight", p1: ["Chest"], p2: ["Triceps", "Front Delts"],
      t: [2, 1, 2], r: 60, grip: "Slightly wider than shoulder width",
      st: ["Hands slightly wider than shoulders.", "Body straight from head to heels.", "Lower body until chest nearly touches floor.", "Push up by extending arms.", "Inhale down, exhale up."],
      lv: [[3, "8–12", "Bodyweight"], [3, "12–20", "Bodyweight"], [4, "15–25", "Bodyweight / weighted"]],
      ok: ["Straight body line", "Full range of motion", "Elbows 45° from body", "Core engaged"],
      no: ["Hips sagging down", "Flaring elbows out", "Incomplete range", "Neck craning forward"],
      img: "push_up", ar: 0.83, yt: "push up proper form"
    },
    machine_fly: {
      n: "Single Arm Machine Fly", eq: "Pec Deck / Machine Fly", p1: ["Chest (isolation)"], p2: ["Front Delts", "Biceps"],
      t: [2, 1, 3], r: 60, grip: "Neutral grip (palm facing in)",
      st: ["Sit upright, chest up, back on pad.", "Grip handle, arm slightly bent.", "Open arm out to the side.", "Squeeze chest at the end.", "Return slowly and control.", "Inhale open, exhale squeeze."],
      lv: [[3, "12", "10–15"], [3, "15", "15–25"], [4, "15", "25–35"]],
      ok: ["Chest up", "Slight bend in elbow", "Squeeze at end", "Controlled return"],
      no: ["Using too much weight", "Rounding shoulders", "Locking elbow", "Jerky movement"],
      img: "machine_fly", ar: 0.91, yt: "single arm pec deck machine fly proper form",
      note: "The START and END photos show different arms. Follow the written steps and work one arm at a time."
    },
    hammer_curl: {
      n: "Dumbbell Hammer Curl", eq: "Dumbbells · Bench (optional)", p1: ["Biceps", "Brachialis"], p2: ["Brachioradialis", "Forearms"],
      t: [2, 1, 2], r: 60, grip: "Neutral grip (thumbs up)",
      st: ["Stand or sit tall, dumbbells at sides.", "Palms facing each other (neutral grip).", "Curl dumbbells up, keeping elbows close to body.", "Squeeze at the top.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "6–10"], [3, "12–15", "10–16"], [4, "12–15", "16–24"]],
      ok: ["Elbows stay close", "Full range of motion", "Wrists neutral", "Controlled movement", "No body swinging"],
      no: ["Swinging the body", "Using too much weight", "Flared elbows", "Partial range"],
      img: "hammer_curl", ar: 1.02, yt: "dumbbell hammer curl proper form"
    },
    skullcrusher: {
      n: "Incline Skullcrusher", eq: "EZ Bar / Dumbbells · Incline Bench", p1: ["Triceps (long head)"], p2: ["Anconeus", "Shoulders"],
      t: [2, 1, 2], r: 60, grip: "EZ bar grip (slightly narrow)",
      st: ["Lie on incline bench (30–45°).", "Hold bar/dumbbells above shoulders.", "Bend elbows, lower weight toward forehead.", "Extend arms up by squeezing triceps.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "10–16"], [3, "12–15", "16–25"], [4, "12–15", "25–40"]],
      ok: ["Elbows fixed", "Full extension at top", "Control the negative", "Keep wrists straight", "Squeeze triceps"],
      no: ["Flaring elbows", "Lowering too far", "Bouncing the weight", "Using momentum"],
      img: "skullcrusher", ar: 1.07, yt: "incline skullcrusher proper form"
    },
    cable_curl: {
      n: "Cable Curl", eq: "Cable Machine · Straight Bar", p1: ["Biceps"], p2: ["Brachialis", "Forearms"],
      t: [2, 1, 2], r: 60, grip: "Supinated grip (palms up)",
      st: ["Attach straight bar to low pulley.", "Stand tall, grip bar with palms up.", "Keep elbows close to body.", "Curl bar up, squeeze biceps.", "Inhale down, exhale up."],
      lv: [[3, "12–15", "10–15"], [3, "15–20", "15–25"], [4, "15–20", "25–35"]],
      ok: ["Elbows stay pinned", "Full range of motion", "Wrists straight", "Squeeze at the top", "Controlled tempo"],
      no: ["Swinging the body", "Moving elbows", "Using momentum", "Too much weight"],
      img: "cable_curl", ar: 1.26, yt: "cable bicep curl proper form"
    },
    leg_press: {
      n: "Leg Press", eq: "Leg Press Machine", p1: ["Quadriceps"], p2: ["Glutes", "Hamstrings", "Calves"],
      t: [2, 1, 2], r: 90, grip: "Feet placement: shoulder width",
      st: ["Sit with back flat on pad.", "Feet shoulder-width apart, toes slightly out.", "Lower platform until knees are bent ~90°.", "Push through heels to extend legs.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "40–80"], [4, "10–12", "80–140"], [4, "12–15", "140–220"]],
      ok: ["Back flat on pad", "Full range of motion", "Knees track over toes", "Heels remain planted", "Control the movement"],
      no: ["Locking knees", "Lifting hips off pad", "Feet too low or too high", "Bouncing at bottom", "Letting knees cave in"],
      img: "leg_press", ar: 1.0, yt: "leg press proper form"
    },
    db_rdl: {
      n: "Dumbbell Romanian Deadlift", eq: "Dumbbells", p1: ["Hamstrings", "Glutes"], p2: ["Lower Back", "Calves"],
      t: [3, 1, 2], r: 90, grip: "Neutral grip (palms facing body)",
      st: ["Stand tall, dumbbells in front of thighs.", "Hinge at hips, slight knee bend.", "Push hips back, lower dumbbells along legs.", "Feel stretch in hamstrings.", "Drive hips forward to stand.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "10–20"], [4, "10–12", "20–30"], [4, "12–15", "30–50"]],
      ok: ["Neutral spine", "Hinge from hips", "Slight knee bend", "Dumbbells close to legs", "Squeeze glutes at top"],
      no: ["Rounding lower back", "Bending knees too much", "Dumbbells away from legs", "Using too much weight", "Not feeling hamstrings"],
      img: "db_rdl", ar: 1.06, yt: "dumbbell romanian deadlift proper form"
    },
    hip_thrust: {
      n: "Hip Thrust", eq: "Barbell · Bench", p1: ["Glutes"], p2: ["Hamstrings", "Quadriceps", "Lower Back"],
      t: [2, 1, 2], r: 90, grip: "Overhand grip (outside hips)",
      st: ["Upper back on bench, bar on hips.", "Feet flat, knees bent ~90°.", "Drive through heels, thrust hips up.", "Squeeze glutes at the top.", "Lower hips with control.", "Inhale down, exhale up."],
      lv: [[3, "10–12", "20–40"], [4, "10–12", "40–80"], [4, "12–15", "80–120"]],
      ok: ["Chin tucked", "Ribcage down", "Full hip extension", "Squeeze glutes", "Controlled lowering"],
      no: ["Overarching back", "Not going full range", "Feet too far forward", "Dropping hips too fast", "Using momentum"],
      img: "hip_thrust", ar: 1.21, yt: "barbell hip thrust proper form"
    },
    leg_extension: {
      n: "Leg Extension", eq: "Leg Extension Machine", p1: ["Quadriceps"], p2: ["Hip Flexors"],
      t: [2, 1, 2], r: 60, grip: "Hold side handles (for stability)",
      st: ["Sit with back against pad.", "Adjust roller above ankles.", "Extend legs until nearly straight.", "Squeeze quads at the top.", "Lower with control.", "Inhale down, exhale up."],
      lv: [[3, "12–15", "15–25"], [3, "15–20", "25–40"], [4, "15–20", "40–60"]],
      ok: ["Back flat on pad", "Full range of motion", "Squeeze quads", "Controlled lowering", "Ankles under pad"],
      no: ["Swinging / using momentum", "Lifting hips off the seat", "Snapping knees locked at the top", "Too heavy or short range"],
      img: "leg_extension", ar: 1.43, yt: "leg extension machine proper form"
    },
    leg_curl: {
      n: "Leg Curl", eq: "Lying Leg Curl Machine", p1: ["Hamstrings"], p2: ["Calves", "Glutes"],
      t: [2, 1, 2], r: 60, grip: "Hold front handles (for stability)",
      st: ["Lie face down, pad on lower legs.", "Curl heels toward glutes.", "Squeeze hamstrings at the top.", "Lower with control.", "Inhale down, exhale up."],
      lv: [[3, "12–15", "15–25"], [3, "15–20", "25–40"], [4, "15–20", "40–60"]],
      ok: ["Hips on pad", "Full contraction", "Control the negative", "Don't lift hips", "Squeeze at top"],
      no: ["Lifting hips off the pad", "Swinging / using momentum", "Partial range", "Too much weight"],
      img: "leg_curl", ar: 1.53, yt: "lying leg curl machine proper form"
    },
    calf_raise: {
      n: "Calf Raise", eq: "Standing Calf Raise Machine", p1: ["Gastrocnemius"], p2: ["Soleus"],
      t: [2, 1, 2], r: 60, rl: "45–60 s", grip: "Hold handles (for balance)",
      st: ["Stand on platform, balls of feet.", "Lower heels for stretch.", "Raise heels up, squeeze calves.", "Pause at top.", "Lower with control.", "Inhale down, exhale up."],
      lv: [[3, "15–20", "Bodyweight"], [4, "15–20", "+5–20 kg"], [4, "20–25", "+20–40 kg"]],
      ok: ["Full range of motion", "Pause at top", "Control the negative", "Don't bounce", "Knees slightly bent"],
      no: ["Bouncing at the bottom", "Partial range", "Rolling ankles outward", "Too much weight"],
      img: "calf_raise", ar: 1.6, yt: "standing calf raise proper form"
    }
  };

  /* ───────────────────────── alternatives ─────────────────────────
     Three swaps per exercise, same muscles and a similar movement:
     [kind, name, equipment, cue]   kind = db | bb | cable | machine | body | band (picks the icon).
     Not in the PDF: added on request so there is always a fallback when a station is taken. */
  var ALT = {
    incline_press: [
      ["db", "Incline Dumbbell Press", "Dumbbells · Incline Bench", "Same 30–45° bench. Each arm moves freely, so lower a little deeper, then press up and slightly in."],
      ["machine", "Smith Machine Incline Press", "Smith Machine · Incline Bench", "The bar runs on rails, so you can push hard without a spotter. Lower it to your upper chest."],
      ["machine", "Incline Chest Press Machine", "Machine", "Set the seat so the handles start level with your upper chest. Keep your shoulder blades back on the pad."]
    ],
    wide_pulldown: [
      ["body", "Pull-Up or Assisted Pull-Up", "Pull-Up Bar · Assist Machine or Band", "Wide overhand grip. Pull your chest toward the bar and lower all the way. Use assistance to reach your reps."],
      ["cable", "Straight Arm Pulldown", "Cable Machine · Bar or Rope", "Arms almost straight. Sweep the bar from eye level down to your thighs and feel your lats do the work."],
      ["band", "Band Lat Pulldown", "Resistance Band · High Anchor", "Kneel under the anchor and pull your elbows down to your ribs. Pause for a second at the bottom."]
    ],
    db_row: [
      ["db", "Chest Supported Dumbbell Row", "Dumbbells · Incline Bench", "Lie chest down on a 30–45° bench and row both dumbbells to your hips. Your lower back gets a rest."],
      ["cable", "Seated Cable Row", "Cable Machine · V Handle", "Sit tall with a slight knee bend. Pull the handle to your waist and squeeze your shoulder blades together."],
      ["body", "Inverted Row", "Smith Machine Bar or Suspension Straps", "Hang under a waist-high bar with a straight body and pull your chest to it. Walk your feet forward to make it harder."]
    ],
    cable_side_raise: [
      ["db", "Dumbbell Lateral Raise", "Dumbbells", "Lead with your elbows and stop at shoulder height. Go lighter than you expect and take 3 seconds down."],
      ["machine", "Machine Lateral Raise", "Lateral Raise Machine", "Pads rest on your forearms. Push out with your elbows and keep your shoulders away from your ears."],
      ["band", "Band Lateral Raise", "Resistance Band", "Stand on the band and raise one arm to shoulder height. It gets heavier at the top, so pause there."]
    ],
    incline_db_curl: [
      ["cable", "Bayesian Cable Curl", "Cable Machine · Single Handle", "Face away from a low pulley with your arm slightly behind you. It loads the same stretched position as the incline bench."],
      ["db", "Standing Dumbbell Curl", "Dumbbells", "Curl one arm at a time and turn your palm up as you lift. Keep your elbows pinned to your ribs."],
      ["bb", "EZ-Bar Curl", "EZ Bar", "Grip the angled part of the bar to ease your wrists. Stand tall and don’t lean back."]
    ],
    cable_pushdown: [
      ["machine", "Triceps Dip Machine", "Seated Dip Machine", "Keep your elbows tucked and press the handles down until your arms are straight. Shoulders stay down."],
      ["db", "Dumbbell Triceps Kickback", "Dumbbell · Bench", "Hinge forward with your upper arm parallel to the floor. Straighten the elbow fully and pause."],
      ["body", "Close Grip Push-Up", "Bodyweight", "Hands under your chest, elbows brushing your ribs. Drop to your knees if you can’t reach your reps."]
    ],
    cable_reverse_curl: [
      ["bb", "EZ-Bar Reverse Curl", "EZ Bar", "Overhand grip on the angled part of the bar. Keep your wrists straight and your elbows by your sides."],
      ["db", "Dumbbell Reverse Curl", "Dumbbells", "Palms face down the whole way. Start with about half the weight of your regular curl."],
      ["cable", "Cable Rope Hammer Curl", "Cable Machine · Rope", "Thumbs up on the rope from a low pulley. Easier on the wrists and it still trains the forearm."]
    ],
    overhead_ext: [
      ["cable", "Overhead Cable Rope Extension", "Cable Machine · Rope", "Face away from the pulley with your elbows beside your ears. Stretch fully, then straighten your arms."],
      ["db", "Two-Hand Dumbbell Overhead Extension", "One Dumbbell", "Hold one dumbbell with both hands and lower it behind your head. Keep your ribs down and your elbows in."],
      ["bb", "EZ-Bar Overhead Extension", "EZ Bar", "Narrow grip, elbows pointing forward. Lower the bar behind your head and press up without flaring."]
    ],
    db_overhead_press: [
      ["machine", "Machine Shoulder Press", "Shoulder Press Machine", "Set the seat so the handles start at ear level. Press up, then lower slowly to the start."],
      ["bb", "Barbell Overhead Press", "Barbell · Rack", "Squeeze your glutes and brace. Press the bar in a straight line and move your head through at the top."],
      ["body", "Pike Push-Up", "Bodyweight", "Hips high in an upside-down V. Lower the top of your head toward the floor between your hands, then press back."]
    ],
    db_side_raise: [
      ["cable", "Single Arm Cable Lateral Raise", "Cable Machine", "Stand side-on to a low pulley. The cable keeps tension at the bottom, where dumbbells go slack."],
      ["machine", "Machine Lateral Raise", "Lateral Raise Machine", "Pads rest on your forearms. Push out with your elbows and keep your shoulders away from your ears."],
      ["band", "Band Lateral Raise", "Resistance Band", "Stand on the band and raise to shoulder height. It gets heavier at the top, so pause there."]
    ],
    machine_reverse_fly: [
      ["db", "Bent Over Dumbbell Reverse Fly", "Dumbbells", "Hinge until your chest faces the floor. Sweep the weights out wide with soft elbows and pause at the top."],
      ["cable", "Cable Rear Delt Fly", "Cable Machine", "Pulleys at shoulder height, cables crossed, no handles needed. Pull your arms apart and back in a wide arc."],
      ["cable", "Face Pull", "Cable Machine · Rope", "Pull the rope toward your eyes with your elbows high and wide. Finish with your hands beside your ears."]
    ],
    cable_crunch: [
      ["machine", "Ab Crunch Machine", "Machine", "Curl your ribs toward your hips and breathe out hard at the bottom. Let your abs do the work, not your arms."],
      ["body", "Decline Crunch", "Decline Bench · Plate (optional)", "Hook your feet, curl your shoulders up and lower slowly. Hold a plate on your chest to add load."],
      ["body", "Hanging Knee Raise", "Pull-Up Bar or Captain’s Chair", "Curl your pelvis up to bring your knees above hip height. Lower without swinging."]
    ],
    barbell_row: [
      ["bb", "T-Bar Row", "T-Bar or Landmine · V Handle", "Straddle the bar and hinge with a flat back. Pull the handle to your upper stomach and keep your chest up."],
      ["machine", "Chest Supported Machine Row", "Row Machine", "Chest on the pad, pull your elbows back past your ribs. A good pick when your lower back is tired."],
      ["db", "Bent Over Dumbbell Row", "Dumbbells", "Same hinge as the barbell row. Row both dumbbells to your hips with your palms facing in."]
    ],
    close_pulldown: [
      ["body", "Chin-Up or Assisted Chin-Up", "Pull-Up Bar · Assist Machine or Band", "Shoulder-width underhand or neutral grip. Pull your chin over the bar and lower to straight arms."],
      ["machine", "Underhand Grip Pulldown", "Lat Pulldown Machine · Straight Bar", "No V-handle free? Take a shoulder-width, palms-up grip and pull the bar to your upper chest."],
      ["cable", "Kneeling Single Arm Pulldown", "Cable Machine · Single Handle", "Kneel under a high pulley and drive your elbow down to your side. Pause, then reach all the way up."]
    ],
    seated_row: [
      ["db", "One Arm Dumbbell Row", "Dumbbell · Bench", "Hand and knee on the bench, back flat. Pull the dumbbell to your hip and keep your shoulders square."],
      ["machine", "Machine Row", "Row Machine", "Chest on the pad and row one arm at a time. Pull to the side of your waist and pause."],
      ["band", "Band Seated Row", "Resistance Band", "Loop the band around your feet, sit tall and pull to your waist. Hold the squeeze for a second."]
    ],
    barbell_shrug: [
      ["db", "Dumbbell Shrug", "Dumbbells", "Arms at your sides. Shrug straight up toward your ears and hold for a second. Don’t roll your shoulders."],
      ["machine", "Smith Machine Shrug", "Smith Machine", "The fixed bar keeps the path vertical. Stand close and lift with your traps only."],
      ["cable", "Cable Shrug", "Cable Machine · Straight Bar", "Low pulley, arms straight. The cable keeps tension on your traps through the whole shrug."]
    ],
    push_up: [
      ["body", "Incline Push-Up", "Bench or Smith Machine Bar", "Hands on a bench to make it easier. Use a lower surface as you get stronger."],
      ["db", "Dumbbell Bench Press", "Dumbbells · Flat Bench", "Lower the dumbbells to chest level with your elbows about 45° from your body, then press up."],
      ["machine", "Machine Chest Press", "Chest Press Machine", "Handles level with mid chest, shoulder blades back. Useful when you want more load than bodyweight."]
    ],
    machine_fly: [
      ["cable", "Single Arm Cable Fly", "Cable Machine", "Pulley at chest height. Sweep your arm across your body with a soft elbow and squeeze your chest."],
      ["db", "Dumbbell Fly", "Dumbbells · Flat Bench", "Slight elbow bend. Open until you feel a stretch across your chest, then hug the weights back up."],
      ["band", "Band Chest Fly", "Resistance Band · Anchor", "Anchor the band behind you at chest height. Bring your hand to your midline and pause."]
    ],
    hammer_curl: [
      ["cable", "Cable Rope Hammer Curl", "Cable Machine · Rope", "Thumbs up on the rope from a low pulley. Keep your elbows at your sides and pull the rope ends apart at the top."],
      ["db", "Cross Body Hammer Curl", "Dumbbells", "Curl each dumbbell across your chest toward the opposite shoulder. Keep your thumbs up."],
      ["band", "Band Hammer Curl", "Resistance Band", "Stand on the band with your palms facing each other. Curl up and take 2 seconds to lower."]
    ],
    skullcrusher: [
      ["bb", "Flat Bench Skullcrusher", "EZ Bar · Flat Bench", "No incline bench free? Lie flat and lower the bar just behind your forehead. Keep your elbows pointing up."],
      ["bb", "Close Grip Bench Press", "Barbell · Flat Bench", "Hands shoulder width, elbows tucked. Lower to your lower chest and press. You can go heavier here."],
      ["body", "Bar Dip or Assisted Dip", "Dip Bars · Assist Machine", "Stay upright with your elbows back. Lower until your upper arms are parallel to the floor, then press up."]
    ],
    cable_curl: [
      ["bb", "Barbell Curl", "Barbell or EZ Bar", "Shoulder-width underhand grip, elbows pinned. Curl to your chest without leaning back."],
      ["machine", "Preacher Curl Machine", "Machine", "The pad stops you swinging. Lower until your arms are almost straight, then curl."],
      ["band", "Band Curl", "Resistance Band", "Stand on the band with your palms up. It gives steady tension like the cable."]
    ],
    leg_press: [
      ["machine", "Hack Squat", "Hack Squat Machine", "Back flat on the pad, feet shoulder width. Lower until your thighs are parallel to the platform, then drive up."],
      ["bb", "Barbell or Smith Machine Squat", "Barbell · Rack or Smith Machine", "Brace, sit down between your hips to parallel and stand up through your whole foot."],
      ["db", "Goblet Squat", "Dumbbell or Kettlebell", "Hold one dumbbell against your chest. Keep your torso tall and let your knees track over your toes."]
    ],
    db_rdl: [
      ["bb", "Barbell Romanian Deadlift", "Barbell", "Same hinge, with the bar sliding down your thighs. Stop at mid shin or before your back starts to round."],
      ["body", "45° Back Extension", "Back Extension Bench", "Pad just below your hips. Hinge down with a flat back and squeeze your glutes to come up. Hold a plate to add load."],
      ["cable", "Cable Pull-Through", "Cable Machine · Rope", "Face away with the rope between your legs. Push your hips back, then drive them forward to stand tall."]
    ],
    hip_thrust: [
      ["machine", "Machine Hip Thrust", "Hip Thrust Machine or Smith Machine", "Quicker to set up than the barbell. Same cues: chin tucked, ribs down, full squeeze at the top."],
      ["db", "Dumbbell Glute Bridge", "Dumbbell · Mat", "Lie on the floor with a dumbbell on your hips. Drive through your heels and hold the top for a second."],
      ["body", "Single Leg Hip Thrust", "Bench · Bodyweight", "Shoulders on the bench, one foot planted. Lift your hips level and don’t let them tilt."]
    ],
    leg_extension: [
      ["db", "Heel Elevated Goblet Squat", "Dumbbell · Plate or Wedge", "Heels on a plate, torso upright. Let your knees travel forward so your quads do most of the work."],
      ["db", "Bulgarian Split Squat", "Dumbbells · Bench", "Back foot on the bench. Drop straight down and drive up through your front foot."],
      ["body", "Wall Sit", "Bodyweight", "Back against a wall, thighs parallel to the floor. Hold 30–45 seconds per set instead of counting reps."]
    ],
    leg_curl: [
      ["machine", "Seated Leg Curl", "Seated Leg Curl Machine", "Lock the thigh pad down. Curl your heels under the seat and take 2–3 seconds to return."],
      ["body", "Stability Ball Leg Curl", "Stability Ball · Mat", "Heels on the ball, hips lifted. Pull the ball toward you and keep your hips high."],
      ["body", "Nordic Hamstring Curl", "Anchored Feet · Mat", "Advanced. Kneel with your ankles held down, lower your body as slowly as you can and push back up with your hands."]
    ],
    calf_raise: [
      ["machine", "Leg Press Calf Raise", "Leg Press Machine", "Balls of your feet on the lower edge of the platform, knees soft. Press through your toes and pause at the top."],
      ["db", "Single Leg Dumbbell Calf Raise", "Dumbbell · Step", "Hold a dumbbell on the working side and steady yourself with the other hand. Sink into a full stretch at the bottom."],
      ["machine", "Seated Calf Raise", "Seated Calf Raise Machine", "Bent knees shift the work to the soleus, the deeper calf muscle. Pause at the top and at the bottom."]
    ]
  };
  Object.keys(ALT).forEach(function (id) { X[id].alt = ALT[id]; });

  /* ───────────────────────── days ─────────────────────────
     ex: id  or  [id, overrides]  (Saturday repeats three moves with its own numbers) */
  var W_STD = "Weights are recommended starting ranges. Increase gradually while maintaining perfect form.";
  var W_ADJ = "Weights are recommended starting ranges. Adjust based on your strength, body weight, and training experience.";
  var DAYS = [
    {
      id: "mon", dow: 1, short: "Mon", name: "Monday", title: "Upper Torso", word: "Upper Torso", muscles: "Chest · Back · Shoulders",
      ex: ["incline_press", "wide_pulldown", "db_row", "cable_side_raise"],
      stretch: ["chest", "back", "shoulders", "arms"], prio: "shoulder",
      tips: [["Weights", W_STD], ["Focus", "Form first, then progress. Quality reps build strength. Stay consistent!"]]
    },
    {
      id: "tue", dow: 2, short: "Tue", name: "Tuesday", title: "Arms", word: "Arms", muscles: "Biceps · Triceps · Forearms",
      ex: ["incline_db_curl", "cable_pushdown", "cable_reverse_curl", "overhead_ext"],
      stretch: ["arms", "shoulders"], prio: "shoulder",
      tips: [["Weights", W_ADJ], ["Focus", "Mind-muscle connection. Control the movement. Quality over quantity."], ["Tip", "Progress by increasing weight gradually, not by sacrificing form."]]
    },
    {
      id: "wed", dow: 3, short: "Wed", name: "Wednesday", title: "Shoulders & Abs", word: "Shoulders & Abs", muscles: "Delts · Core",
      ex: ["db_overhead_press", "db_side_raise", "machine_reverse_fly", "cable_crunch"],
      stretch: ["shoulders", "chest", "back"], prio: "shoulder",
      tips: [["Weights", W_ADJ], ["Focus", "Mind-muscle connection. Control the movement. Quality over quantity."], ["Tip", "Progress by increasing weight gradually, not by sacrificing form."]]
    },
    {
      id: "thu", dow: 4, short: "Thu", name: "Thursday", title: "Back", word: "Back", muscles: "Lats · Rhomboids · Traps",
      ex: ["barbell_row", "close_pulldown", "seated_row", "barbell_shrug"],
      stretch: ["back", "shoulders", "arms"], prio: "shoulder",
      tips: [["Weights", W_STD], ["Focus", "Build a strong, wide back. Mind-muscle connection is the key!"], ["Tip", "Use strict form. Quality reps build quality results. Stay consistent and progressive."]]
    },
    {
      id: "fri", dow: 5, short: "Fri", name: "Friday", title: "Chest", word: "Chest", muscles: "Chest · Front Delts · Triceps",
      ex: ["incline_press", "push_up", "machine_fly", ["cable_side_raise", { no: ["Using momentum", "Swinging body", "Shrugging shoulder", "Raising above shoulder"] }]],
      stretch: ["chest", "shoulders", "arms"], prio: "shoulder",
      tips: [["Weights", W_STD + " Adjust based on your strength, body weight, and training experience."], ["Focus", "Quality over quantity. Perfect your form, then increase load. Stay consistent!"], ["Tip", "Train hard, recover well, and eat enough protein. That's how you build a strong, confident physique!"]]
    },
    {
      id: "sat", dow: 6, short: "Sat", name: "Saturday", title: "Arms, Shoulders & Abs", word: "Arms, Shoulders & Abs", muscles: "Arms · Delts · Core",
      ex: [
        "hammer_curl", "skullcrusher", "cable_curl",
        ["overhead_ext", {
          eq: "Dumbbell / Cable",
          st: ["Hold dumbbell overhead, elbow pointing up.", "Lower weight behind head.", "Extend arm up by squeezing triceps.", "Keep elbow close to head.", "Inhale down, exhale up."],
          lv: [[3, "10–12", "4–6"], [3, "12–15", "8–12"], [4, "12–15", "12–18"]],
          ok: ["Elbow stable", "Full extension", "Control the negative", "Keep core tight", "No swinging"],
          no: ["Flaring elbow", "Leaning backward", "Using heavy weight", "Partial range"]
        }],
        ["machine_reverse_fly", {
          st: ["Sit facing the pad, adjust seat height.", "Grip handle, arm slightly bent.", "Drive arm back, squeeze rear delt.", "Pause at end.", "Inhale return, exhale back."],
          p1: ["Rear Delts"], p2: ["Rhomboids", "Traps"],
          lv: [[3, "12–15", "10–15"], [3, "15–20", "15–25"], [4, "15–20", "25–35"]],
          ok: ["Chest on pad", "Slight elbow bend", "Squeeze at the end", "Control the negative", "Smooth movement"]
        }],
        ["cable_crunch", {
          grip: "Rope grip (neutral)",
          st: ["Kneel facing away from machine.", "Rope behind head.", "Crunch down by contracting abs.", "Bring elbows toward knees.", "Inhale up, exhale crunch down."],
          lv: [[3, "15–20", "20–30"], [3, "20–25", "30–40"], [4, "20–25", "40–60"]],
          ok: ["Round spine", "Elbows to knees", "Control movement", "Squeeze abs hard", "Full range"]
        }]
      ],
      stretch: ["arms", "shoulders", "back"], prio: "shoulder",
      tips: [["Weights", W_STD], ["Focus", "Mind-muscle connection. Quality reps. Control the movement."], ["Tip", "Train smart, recover well and eat enough protein. Consistency is the key to results!"]]
    },
    {
      id: "sun", dow: 0, short: "Sun", name: "Sunday", title: "Legs", word: "Legs", muscles: "Quads · Hamstrings · Glutes · Calves",
      ex: ["leg_press", "db_rdl", "hip_thrust", "leg_extension", "leg_curl", "calf_raise"],
      stretch: ["quads", "hamstrings", "glutes", "calves"], prio: "hip",
      tips: [["Weights", W_STD], ["Focus", "Progressive overload. Train with intensity and control."], ["Tip", "Prioritize form over weight. Consistency + recovery = results."], ["Note", "Warm up before every session. Cool down and stretch after workouts."]]
    }
  ];

  /* ───────────────────────── warm-up (10 min) ───────────────────────── */
  var WARM = [
    {
      id: "cardio", title: "Light cardio", time: "5 min", sub: "Raise your heart rate before anything else.",
      moves: [{ id: "treadmill", n: "Treadmill or light cardio", d: "5 min", cue: "Brisk walk or light jog. Easy pace. You should still be able to talk." }]
    },
    {
      id: "dynamic", title: "Dynamic warm-up", time: "5 moves", sub: "Move through full ranges, no holding.",
      moves: [
        { id: "leg_swings", n: "Leg swings", d: "×10 each · forward & lateral", cue: "Hold a wall. Swing like a pendulum, front-to-back and then side-to-side. Stay tall." },
        { id: "arm_circles", n: "Arm circles", d: "×15 each direction", cue: "Start small and grow the circles. Reverse direction halfway." },
        { id: "walking_lunges", n: "Walking lunges", d: "×10 each leg", cue: "Take a long step, sink until both knees are about 90° with the back knee just above the floor, then push through the front heel and step the back foot through." },
        { id: "high_knees", n: "High knees", d: "×20", cue: "Drive knees to hip height with quick, light feet. Pump the opposite arm." },
        { id: "butt_kicks", n: "Butt kicks", d: "×20", cue: "Kick heels toward your glutes. Stay upright and bouncy." }
      ]
    },
    {
      id: "shoulder", title: "Shoulder mobility", time: "3 moves", sub: "Open the shoulders before pressing and pulling.",
      moves: [
        { id: "band_pull_aparts", n: "Band pull-aparts", d: "×15", cue: "Arms straight at chest height. Pull the band apart until it touches your chest." },
        { id: "wall_slides", n: "Wall slides", d: "×10", cue: "Back, hips and elbows on the wall. Slide from a goalpost “W” up to a “Y”." },
        { id: "shoulder_dislocates", n: "Shoulder dislocates", d: "×10 · with band", cue: "Wide grip, arms straight. Swing the band from thighs to overhead and behind you." }
      ]
    },
    {
      id: "hip", title: "Hip mobility", time: "3 moves", sub: "Unlock the hips for squats, hinges and lunges.",
      moves: [
        { id: "hip_90_90", n: "90/90 hip switches", d: "×8 each side", cue: "Both knees bent 90°. Rotate the knees to the other side with a tall chest." },
        { id: "deep_squat_hold", n: "Deep squat hold", d: "30 s", cue: "Heels down, chest up. Press the knees out with your elbows. Breathe." },
        { id: "hip_circles", n: "Hip circles", d: "×10 each direction", cue: "Hands on hips. Draw big, slow circles with your pelvis." }
      ]
    },
    {
      id: "activation", title: "Light activation", time: "3 moves", sub: "Wake up the muscles you are about to use.",
      moves: [
        { id: "glute_bridge", n: "Glute bridges", d: "×15", cue: "Drive through the heels, squeeze the glutes at the top, ribs down." },
        { id: "dead_bug", n: "Dead bugs", d: "×10 each side", cue: "Low back pressed into the floor. Extend the opposite arm and leg slowly." },
        { id: "scap_pushups", n: "Scapular push-ups", d: "×10", cue: "Arms straight in plank. Let the chest sink between the blades, then push the floor away." }
      ]
    }
  ];

  /* ───────────────────────── post-workout stretching ───────────────────────── */
  var STRETCH = {
    chest: {
      n: "Chest", moves: [
        { id: "doorway_chest", n: "Doorway stretch", d: "Arm at 90°", hold: 30, sides: 2, cue: "Forearm on the frame, elbow at 90°. Step through until the chest opens." },
        { id: "cross_body", n: "Cross-body arm pull", d: "Each side", hold: 30, sides: 2, cue: "Pull the straight arm across the chest, shoulder down." }
      ]
    },
    back: {
      n: "Back", moves: [
        { id: "childs_pose", n: "Child's pose", d: "Hold 30 s", hold: 30, sides: 1, cue: "Hips back to heels, arms long. Breathe into the back." },
        { id: "cat_cow", n: "Cat-cow", d: "×10 slow reps", reps: 10, cue: "On all fours: inhale and arch, exhale and round." }
      ]
    },
    shoulders: {
      n: "Shoulders", moves: [
        { id: "cross_body", n: "Cross-body shoulder stretch", d: "Each side", hold: 30, sides: 2, flip: 1, cue: "Arm across at shoulder height; pull from above the elbow." },
        { id: "overhead_tricep", n: "Overhead tricep / lat stretch", d: "Each side", hold: 30, sides: 2, cue: "Elbow by the ear, hand down the back. Press the elbow and lean a little." }
      ]
    },
    arms: {
      n: "Arms", moves: [
        { id: "wrist_stretch", n: "Wrist flexor / extensor stretch", d: "Palm up, then palm down", hold: 30, sides: 2, cue: "Arm straight. Gently draw the fingers back." },
        { id: "bicep_wall", n: "Bicep wall stretch", d: "Each side", hold: 30, sides: 2, cue: "Palm flat on the wall behind you. Slowly turn your chest away." }
      ]
    },
    quads: {
      n: "Quads", moves: [
        { id: "quad_standing", n: "Standing quad stretch", d: "Hold the wall", hold: 30, sides: 2, cue: "Heel to glute, knees together, hips tucked." },
        { id: "couch_stretch", n: "Couch stretch", d: "30 s each side", hold: 30, sides: 2, cue: "Back foot up the wall. Squeeze the glute and push the hips forward." }
      ]
    },
    hamstrings: {
      n: "Hamstrings", moves: [
        { id: "toe_touch", n: "Standing toe touch", d: "Hold 30 s", hold: 30, sides: 1, cue: "Soft knees. Hinge from the hips and let the head hang. No bouncing." },
        { id: "seated_fold", n: "Seated forward fold", d: "Hold 30 s", hold: 30, sides: 1, cue: "Legs long. Hinge forward with a long spine and reach for the toes." }
      ]
    },
    glutes: {
      n: "Glutes", moves: [
        { id: "pigeon", n: "Pigeon pose", d: "30 s each side", hold: 30, sides: 2, cue: "Front shin angled across, back leg long. Square the hips and fold forward." },
        { id: "figure4", n: "Figure-4 stretch (supine)", d: "Each side", hold: 30, sides: 2, cue: "On your back: ankle over the opposite knee, pull the thigh toward the chest." }
      ]
    },
    calves: {
      n: "Calves", moves: [
        { id: "wall_calf", n: "Wall calf stretch", d: "Straight, then bent knee", hold: 30, sides: 2, cue: "Hands on the wall, back heel down. Then bend the back knee slightly." },
        { id: "step_drop", n: "Step drop stretch", d: "Hold 30 s", hold: 30, sides: 1, cue: "Balls of the feet on a step; let the heels sink slowly below it." }
      ]
    }
  };
  var STRETCH_ORDER = ["chest", "back", "shoulders", "arms", "quads", "hamstrings", "glutes", "calves"];

  /* ───────────────────────── daily habits ───────────────────────── */
  var HABITS = [
    { id: "warm", n: "Warm-up", d: "10 min" },
    { id: "sets", n: "Working sets", d: "all planned sets" },
    { id: "cool", n: "Cool-down", d: "5–10 min" },
    { id: "stretch", n: "Stretching", d: "hold 30 s each" },
    { id: "water", n: "Hydration", d: "3 L+" },
    { id: "protein", n: "Protein", d: "1.6–2.2 g/kg" },
    { id: "sleep", n: "Sleep", d: "7–9 hours" }
  ];

  /* ───────────────────────── handbook (reference pages) ───────────────────────── */
  var HANDBOOK = {
    overload: {
      rule: "Add 2.5–5% weight once you hit every prescribed rep with 1–2 reps in reserve for two sessions in a row.",
      rir: [["3–4", "Warm-up intensity"], ["2–3", "Moderate"], ["1–2", "Target zone"], ["0–1", "Near failure — advanced, sparingly"]],
      weeks: [["Week 1–2", "Build"], ["Week 3–4", "Push"], ["Week 5–6", "Peak"], ["Week 7", "Deload"]],
      example: "60 kg × 10 → ×11 → ×12 → 62.5 kg × 10 …",
      deload: "Every 4–6 weeks: cut volume 40–50% and intensity 10–15% for one week. Signs you need it: persistent fatigue, joint pain, stalled progress, poor sleep.",
      warmsets: [["50%", "× 10"], ["70%", "× 5"], ["85%", "× 3"]]
    },
    form: ["Control the lowering phase", "Use the full range of motion", "No momentum or bouncing", "Drop the weight if form breaks", "Film a set from the side", "Feel the target muscle working"],
    cool: ["3–5 min light cardio to bring the heart rate down", "Static stretches, 30 s each", "Slow deep breathing", "Optional foam rolling, 60 s per area"],
    recovery: [
      ["Sleep", "7–9 hours at consistent times. No screens for 1 hour before bed. Cool, dark room (18–20 °C)."],
      ["Protein", "1.6–2.2 g per kg of body weight daily across 4–5 meals of 20–40 g. A post-workout shake within 2 hours works well."],
      ["Hydration", "At least 2.5–3.5 L a day, plus 500 ml per hour of training. Aim for pale-yellow urine."],
      ["Creatine (optional)", "3–5 g monohydrate daily. No loading phase needed."],
      ["Rest days", "At least 1–2 full rest days a week. Active recovery: walking, yoga, swimming."],
      ["Injury prevention", "Always warm up. Never train through sharp pain. Deload every 4–6 weeks. Balance push and pull volume."]
    ],
    treadmill: {
      settings: [["Incline", "5–10 %"], ["Speed", "4.5–6 km/h"], ["Duration", "30–60 min"], ["Frequency", "4–6 days / week"]],
      cues: ["Head up, eyes 3–5 m ahead", "Shoulders relaxed, chest up", "Core engaged, hips under shoulders", "Land heel to mid-foot", "Elbows ~90°, natural arm swing"],
      mistakes: ["Leaning forward", "Looking down", "Holding the handrails", "Hips pushed back", "Overstriding"]
    }
  };

  return { LEVELS: LEVELS, X: X, DAYS: DAYS, WARM: WARM, STRETCH: STRETCH, STRETCH_ORDER: STRETCH_ORDER, HABITS: HABITS, HANDBOOK: HANDBOOK };
})();
