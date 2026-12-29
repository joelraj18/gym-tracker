/* Gym Tracker — Stretch & Breathe: three short pages next to the plans, for sitting too long, for headaches and for breathing.

   A page (G.CALM) has:
     id, name, word     its address (#id), its name and its headline
     accent, cam        its colour and the camera of its home card [turn, height, distance]
     cover              the exercise shown on the home card
     tag, about, lead   texts on the home card and at the top of the page
     alert, note        a "get medical help first" box, and the safety note at the bottom
     ex, tips           its exercises and tips

   An exercise's id is also the name of its 3D demo (gym3d.js), its two pictures (img/<id>-s.jpg, -e.jpg) and its videos (videos.js). It has:
     n, eq, dose, feel  name, what you need, how much, where you should feel it (or what it is good for)
     st, ok, no         steps, correct form, common mistakes
     run                the timer: [seconds, what to do, how full the circle is at the end of it (0–1, breathing only)]…
     x, u               how often the timer repeats, and what one repeat is called. A "Side" leaves a few seconds to change sides
     min                choices for how many minutes to go on (instead of x repeats)
     sync               1 = the timer has the rhythm of the 3D demo, so the figure moves along with it
     t, w               seconds and words for going back and forth between the two pictures

   What was done on a day is saved under G.CALM_KEY. The texts follow the NHS, two NHS hospital leaflets, the Cleveland Clinic,
   the Mayo Clinic, the American Lung Association and Stanford Medicine (links in README.md). */
(function () {
  "use strict";
  var G = window.GYM;

  G.CALM_KEY = "gymcalm.v1";
  G.CALM_NOTE = "General information, not medical advice. What you tick off is saved on this device. Form videos stream from YouTube and belong to their creators.";
  G.CALM = [
    {
      id: "sitting", name: "Sitting Too Long", word: "Sitting too long", accent: "thu", cover: "seat_twist", cam: [38, 11, 0.93],
      tag: "8 stretches · about 8 minutes", about: "For a stiff back, tight hips and rounded shoulders after hours upright on a bench or chair.",
      lead: "Loosen your back, hips and shoulders after hours on a bench or chair.",
      ex: [
        {
          id: "seat_catcow", n: "Seated Cat-Cow", eq: "Bench or chair", dose: "8 slow rounds", feel: "Along the whole back",
          run: [[4, "Breathe in, open"], [4, "Breathe out, round"]], x: 8, u: "Round", sync: 1, t: [4, 0, 4], w: ["Breathe in, open", "Hold", "Breathe out, round"],
          st: ["Sit near the front of the bench, feet flat, hands on your knees.", "Breathe in: tip your pelvis forward, open your chest and look slightly up.", "Breathe out: tuck your pelvis, round your whole back and let your chin come down.", "Go slowly from one to the other, one breath each way."],
          ok: ["The movement starts at the pelvis", "Every part of the back joins in", "Shoulders loose and low", "Your breath sets the pace"],
          no: ["Moving only your neck", "Rushing", "Pushing into pain", "Holding your breath"]
        },
        {
          id: "seat_twist", n: "Seated Twist", eq: "Bench or chair", dose: "20 s each side", feel: "Middle back and the sides of your waist",
          run: [[20, "Hold and breathe"]], x: 2, u: "Side", t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Sit tall with both feet flat.", "Put your right hand on your left thigh and your left hand on the bench behind you.", "Breathe in and grow taller. Breathe out and turn your ribs to the left.", "Hold, breathe slowly, then come back and change sides."],
          ok: ["Tall the whole time", "Weight on both sit bones", "The turn comes from the ribs", "The hands only guide"],
          no: ["Pulling yourself round with your arms", "Slumping or leaning back", "Letting the knees swing to the side", "Bouncing"]
        },
        {
          id: "chest_clasp", n: "Standing Chest Opener", eq: "Nothing, or a towel", dose: "30 s", feel: "Chest and the front of your shoulders",
          run: [[30, "Hold and breathe"]], x: 1, t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Stand tall and clasp your hands behind your back. Hold a towel if they don’t meet.", "Roll your shoulders back and down.", "Straighten your arms and slide your knuckles down and back.", "Lift your breastbone a little and breathe into your chest."],
          ok: ["Shoulders low", "Ribs stay down", "Neck long, eyes forward", "A gentle pull across the chest"],
          no: ["Arching your lower back", "Pushing your chin forward", "Forcing your arms up", "Shrugging your shoulders"]
        },
        {
          id: "blade_squeeze", n: "Shoulder Blade Squeeze", eq: "Bench or chair", dose: "10 × 5 s", feel: "Between your shoulder blades",
          run: [[6, "Squeeze and hold"], [3, "Let go"]], x: 10, u: "Rep", sync: 1, t: [1, 5, 1.5], w: ["Squeeze", "Hold", "Let go"],
          st: ["Sit tall, elbows bent at your sides, hands relaxed.", "Slide both shoulder blades back and down.", "Squeeze them together at about half strength for 5 seconds.", "Let go completely, then repeat."],
          ok: ["Shoulders stay low", "Neck long and relaxed", "Keep breathing while you squeeze", "Let go fully every time"],
          no: ["Shrugging up to your ears", "Arching your lower back", "Pushing your chin forward", "Squeezing as hard as you can"]
        },
        {
          id: "seat_fig4", n: "Seated Figure-4 Stretch", eq: "Bench or chair", dose: "30 s each side", feel: "Deep in the buttock of the lifted leg",
          run: [[30, "Hold and breathe"]], x: 2, u: "Side", t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Sit tall and rest your left ankle on your right thigh, just above the knee.", "Pull the toes of the top foot up. That protects your knee.", "Lean forward from the hips with a long back.", "Stop when you feel the stretch in your buttock. Hold, breathe, then change legs."],
          ok: ["Back long and flat", "Ankle above the knee, not on it", "Toes pulled up", "Both sit bones on the bench"],
          no: ["Pushing the knee down hard", "Rounding your back", "Going on when your knee hurts", "Bouncing"]
        },
        {
          id: "seat_ham", n: "Seated Hamstring Stretch", eq: "Bench or chair", dose: "30 s each side", feel: "Back of your thigh",
          run: [[30, "Hold and breathe"]], x: 2, u: "Side", t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Sit on the front edge. Stretch your left leg out, heel on the floor, toes up.", "Keep the other foot flat under its knee.", "Tip forward from the hips, chest first, back long.", "Stop at a gentle pull behind the thigh. Hold, breathe, then change legs."],
          ok: ["Bend at the hips, not in the back", "Knee straight but not locked", "Chest leads the way", "A gentle pull, no pain"],
          no: ["Rounding your back to reach your toes", "Bouncing", "Forcing the knee straight", "Going on when it tingles or shoots down the leg"]
        },
        {
          id: "kneel_hip", n: "Kneeling Hip Flexor Stretch", eq: "Mat or cushion", dose: "30 s each side", feel: "Front of the hip of the kneeling leg",
          run: [[30, "Hold and breathe"]], x: 2, u: "Side", t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Kneel on something soft with your left foot in front, both knees bent about 90°.", "Stand tall over the back knee, hands on your front thigh.", "Squeeze the buttock of the kneeling side and tuck your tailbone under.", "Keep the tuck and glide forward a little. Hold, breathe, then change sides."],
          ok: ["Tailbone stays tucked", "Upper body upright", "Front heel stays down", "A small glide is enough"],
          no: ["Arching your lower back", "Letting the front knee fall inward", "Leaning your upper body forward", "Kneeling on a hard floor"]
        },
        {
          id: "back_bend", n: "Standing Back Bend", eq: "Nothing", dose: "10 slow reps", feel: "Belly and hips open, the lower back eases",
          run: [[4, "Bend back, pause"], [2, "Come up"]], x: 10, u: "Rep", sync: 1, t: [2, 2, 2], w: ["Bend back", "Pause", "Come up"],
          st: ["Stand up, feet hip-width, hands on the back of your hips.", "Look straight ahead and stand tall.", "Bend backwards over your hands while your hips move slightly forward.", "Pause 2 seconds, come up and repeat."],
          ok: ["Knees straight", "Slow and controlled", "Breathe out as you bend back", "Your neck moves with your chest"],
          no: ["Throwing your head back", "Bending your knees", "Dropping back fast", "Going on when pain shoots down a leg"]
        }
      ],
      tips: [
        ["Get up often", "Stand up and move for a minute or two every 30 to 45 minutes. Set a reminder if you forget."],
        ["Sit well", "Feet flat, hips a little higher than your knees, weight on both sit bones. No position is good for hours, so keep changing it."],
        ["No backrest?", "On a bench your back muscles work the whole time. Lean on something now and then, or stand for a while."],
        ["How it should feel", "A gentle pull that eases as you breathe. Hold still, never bounce, and stop before it hurts."]
      ],
      note: "Stop if a stretch hurts. See a doctor if you have pain, tingling, numbness or weakness going down an arm or a leg, or back pain after a fall. Call for help at once if back pain comes with numbness around your genitals or bottom, trouble with your bladder or bowel, or weakness or numbness in both legs."
    },
    {
      id: "headache", name: "Headache Relief", word: "Headache relief", accent: "wed", cover: "neck_side", cam: [22, 7, 0.86],
      tag: "7 exercises · about 8 minutes", about: "Relaxes a tight neck, shoulders and jaw when a mild tension headache sets in.",
      lead: "Slow stretches and massage for a tight neck, shoulders and jaw.",
      alert: {
        h: "First, make sure it is an ordinary headache", p: "These exercises are for mild, pressing headaches on both sides of the head (tension headaches).",
        now: ["came on suddenly and is extremely painful", "started after a blow to the head or a fall", "comes with trouble speaking, seeing, walking, balancing or remembering", "comes with a numb or weak face, arm or leg", "comes with a seizure, drowsiness or confusion", "comes with a very high temperature and a stiff neck, or a rash that doesn’t fade when pressed"],
        soon: ["you get headaches several times a week, or they get worse", "coughing, sneezing, bending down or exercise sets them off", "you are also vomiting, see blurred or double, have a sore scalp, or your jaw hurts when you eat"]
      },
      ex: [
        {
          id: "chin_tuck", n: "Chin Tuck", eq: "Sitting or standing", dose: "10 × 5 s", feel: "Back of your neck, just under the skull",
          run: [[6, "Slide back and hold"], [3, "Let go"]], x: 10, u: "Rep", sync: 1, t: [1, 5, 1.5], w: ["Slide", "Hold", "Let go"],
          st: ["Sit tall and look straight ahead.", "Slide your whole head straight back, as if making a double chin.", "Hold for 5 seconds. Your eyes stay level.", "Let go slowly and repeat."],
          ok: ["The head glides back, it doesn’t tip", "Eyes stay level", "Jaw and shoulders relaxed", "A gentle stretch under the skull"],
          no: ["Looking up or down", "Pressing hard", "Holding your breath", "Going on when you feel dizzy"]
        },
        {
          id: "neck_side", n: "Neck Side Stretch", eq: "Bench or chair", dose: "30 s each side", feel: "Side of your neck, down to the shoulder",
          run: [[30, "Hold and breathe"]], x: 2, u: "Side", t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Sit tall and rest your left hand flat on the bench. That keeps the shoulder low.", "Let your right ear sink toward your right shoulder.", "Rest your right hand on your head. Its weight is enough.", "Hold, breathe, come up slowly and change sides."],
          ok: ["Nose points forward", "The other shoulder stays low", "Only the weight of your hand", "Loose jaw"],
          no: ["Pulling on your head", "Lifting your shoulder to your ear", "Turning or dropping your chin", "Coming up fast"]
        },
        {
          id: "neck_levator", n: "Nose-to-Armpit Stretch", eq: "Bench or chair", dose: "30 s each side", feel: "Back of your neck, down to the shoulder blade",
          run: [[30, "Hold and breathe"]], x: 2, u: "Side", t: [2.5, 5, 2.5], w: ["Ease in", "Hold", "Ease out"],
          st: ["Sit tall, left hand flat on the bench.", "Turn your head halfway to the right.", "Drop your nose toward your right armpit.", "Rest your right hand on the back of your head. Hold, breathe, then change sides."],
          ok: ["Turn first, then drop", "The other shoulder stays low", "Upper back stays tall", "A gentle pull only"],
          no: ["Pulling your head down", "Rounding your whole back", "Bouncing", "Going on when your arm tingles"]
        },
        {
          id: "neck_turn", n: "Slow Neck Turns", eq: "Sitting or standing", dose: "5 each side", feel: "Both sides of your neck",
          run: [[4, "Turn left"], [4, "Turn right"]], x: 5, u: "Round", sync: 1, t: [4, 0, 4], w: ["Turn left", "Hold", "Turn right"],
          st: ["Sit tall and draw your chin gently back.", "Turn your head slowly to one side, as if looking over your shoulder.", "Stop where it gets tight and breathe out.", "Turn slowly to the other side."],
          ok: ["Chin stays level", "Shoulders stay still", "About 4 seconds each way", "Stay in the easy range"],
          no: ["Rolling your head in full circles", "Forcing the end of the turn", "Tilting your head", "Going on when you feel dizzy"]
        },
        {
          id: "shoulder_roll", n: "Shoulder Rolls", eq: "Sitting or standing", dose: "10 slow circles", feel: "Top of your shoulders and upper back",
          run: [[2, "Up and back"], [2, "Down"]], x: 10, u: "Circle", sync: 1, t: [2, 0, 2], w: ["Up and back", "Hold", "Down"],
          st: ["Sit or stand tall with your arms relaxed.", "Lift both shoulders toward your ears.", "Roll them back and let them slide all the way down.", "Make 10 slow circles."],
          ok: ["Big, slow circles", "Breathe in up, breathe out down", "Neck and jaw loose", "Shoulders end low"],
          no: ["Poking your chin forward", "Rushing", "Staying tense at the bottom", "Moving your head along"]
        },
        {
          id: "skull_rub", n: "Skull-Base Massage", eq: "Your hands", dose: "1 minute", feel: "The two hollows under your skull",
          run: [[60, "Small, slow circles"]], x: 1, t: [2, 3, 2], w: ["", "Small circles", ""],
          st: ["Rest your fingers on the back of your head, elbows wide.", "With your thumbs, find the two hollows just under the skull, left and right of the spine.", "Press gently up into them and make small, slow circles.", "Move your thumbs a little outward, then back to the middle."],
          ok: ["Firm but comfortable", "Small circles", "Shoulders low", "Slow breathing"],
          no: ["Pressing on the spine itself", "Pressing until it hurts", "Pressing on the front of your neck", "Going on when the headache gets worse"]
        },
        {
          id: "temple_rub", n: "Temple & Jaw Massage", eq: "Your hands", dose: "1 minute", feel: "Temples and jaw muscles",
          run: [[30, "Temples"], [30, "Jaw muscles"]], x: 1, t: [1.5, 4, 1.5], w: ["Slide down", "Jaw muscles", "Slide up"],
          st: ["Put two or three fingertips on each temple.", "Make small, slow circles with light pressure for 30 seconds.", "Slide down to the jaw muscles in front of your ears and circle there for 30 seconds.", "Let your jaw hang loose, teeth apart."],
          ok: ["Light pressure", "Teeth apart, tongue relaxed", "Shoulders low", "Slow breathing"],
          no: ["Pressing hard on your temples", "Clenching your teeth", "Rubbing the skin back and forth", "Pressing close to your eyes"]
        }
      ],
      tips: [
        ["What else helps", "Drink some water, eat if you skipped a meal, and rest somewhere quiet. Heat or a cold pack on your neck can feel good."],
        ["Rest your eyes", "Look away from the screen often, and don’t let your chin creep forward while you read or type."],
        ["Painkillers", "They can help now and then. Taken too often they can cause headaches themselves, so talk to a pharmacist or doctor if you need them every week."],
        ["Keep them away", "Regular meals, good sleep, less caffeine, and time to relax. A few minutes of slow breathing every day is a good start."]
      ],
      note: "Stop if you feel dizzy, your arm tingles, or the headache gets worse. After a neck injury, or with a known neck condition, ask your doctor or physiotherapist before you stretch your neck."
    },
    {
      id: "breathing", name: "Breathing", word: "Breathe", accent: "sun", cover: "belly_breath", cam: [62, 16, 0.82],
      tag: "6 exercises · 1 to 5 min each", about: "Calm down, focus, or fall asleep. A guided circle sets the pace of every breath.",
      lead: "Press start and follow the circle. It grows as you breathe in and shrinks as you breathe out.",
      ex: [
        {
          id: "belly_breath", n: "Belly Breathing", eq: "Lying down, or sitting", dose: "In 4 · out 6", feel: "Unwinding, and learning to breathe low and slow",
          run: [[4, "Breathe in", 1], [6, "Breathe out", 0]], x: 12, u: "Breath", min: [1, 2, 5], sync: 1, t: [4, 0, 6], w: ["In", "Hold", "Out"],
          st: ["Lie on your back with your knees bent and a pillow under your head.", "Put one hand on your belly and one on your chest.", "Breathe in through your nose. The hand on your belly rises, the one on your chest stays almost still.", "Breathe out slowly through soft, pursed lips. Your belly sinks."],
          ok: ["The belly moves, the chest stays quiet", "Soft, almost silent breaths", "Out takes longer than in", "Shoulders and jaw loose"],
          no: ["Pushing your belly out by force", "Lifting your chest and shoulders", "Taking huge breaths", "Going on when you feel dizzy"]
        },
        {
          id: "even_breath", n: "Slow Even Breathing", eq: "Sitting, standing or lying", dose: "In 5 · out 5", feel: "Everyday stress, and slowing down",
          run: [[5, "Breathe in", 1], [5, "Breathe out", 0]], x: 12, u: "Breath", min: [1, 2, 5], sync: 1, t: [5, 0, 5], w: ["In", "Hold", "Out"],
          st: ["Sit tall, feet flat and hip-width apart, hands on your thighs.", "Breathe in gently for a count of 5.", "Without a pause, breathe out for a count of 5.", "Go on for a few minutes, at least 5 if you can."],
          ok: ["In and out are equally long", "Belly first, then the ribs", "No strain and no pause", "Count to 3 or 4 if 5 is too long"],
          no: ["Forcing deep breaths", "Lifting your shoulders", "Holding your breath", "Slumping"]
        },
        {
          id: "box_breath", n: "Box Breathing", eq: "Sitting", dose: "4 · 4 · 4 · 4", feel: "Focus, and calm nerves before something big",
          run: [[4, "Breathe in", 1], [4, "Hold", 1], [4, "Breathe out", 0], [4, "Hold", 0]], x: 4, u: "Round", min: [1, 2, 5], sync: 1, t: [4, 4, 4], w: ["In", "Hold", "Out"],
          st: ["Sit tall, hands relaxed on your thighs.", "Breathe in through your nose for 4.", "Hold for 4, throat and shoulders soft.", "Breathe out for 4, then wait 4 before the next breath. That is one round."],
          ok: ["All four sides equally long", "Hold softly, without pressure", "Shoulders low", "Use 3 seconds if 4 is too long"],
          no: ["Straining while you hold", "Gasping after the pause", "Tensing your neck", "Going on when you feel dizzy"]
        },
        {
          id: "breath_478", n: "4-7-8 Breathing", eq: "Lying down, or leaning back", dose: "4 · 7 · 8", feel: "Winding down and falling asleep",
          run: [[4, "Breathe in", 1], [7, "Hold", 1], [8, "Breathe out", 0]], x: 4, u: "Round", sync: 1, t: [4, 7, 8], w: ["In", "Hold", "Out"],
          st: ["Lie down, or sit with your back supported.", "Breathe in quietly through your nose for 4.", "Hold gently for 7.", "Breathe out through your mouth for 8, with a soft whoosh. Four rounds are enough."],
          ok: ["Breathing out is the longest part", "Four rounds, up to twice a day", "Count faster if it feels too long", "Stay lying down for a moment afterwards"],
          no: ["Doing more than four rounds at first", "Straining while you hold", "Standing up quickly afterwards", "Going on when you feel light-headed"]
        },
        {
          id: "sigh_breath", n: "Double-Inhale Sigh", eq: "Standing or sitting", dose: "In · sip · long out", feel: "Letting go of tension, and a better mood",
          run: [[2, "Breathe in", 0.72], [1, "Sip in more", 1], [6, "Long sigh out", 0], [1, "Rest", 0]], x: 12, u: "Sigh", min: [1, 2, 5], sync: 1, t: [3, 0, 6], w: ["In, sip", "Hold", "Long sigh out"],
          st: ["Stand or sit with your arms loose.", "Breathe in deeply through your nose.", "Take one more short sip of air on top.", "Let it all out in a long, slow sigh through your mouth."],
          ok: ["The second breath in is short", "Out takes about twice as long as in", "Your shoulders drop with the sigh", "Five minutes a day was the dose in Stanford’s study"],
          no: ["Pushing the air out hard", "Tensing your neck", "Rushing into the next breath", "Going on when you feel dizzy"]
        },
        {
          id: "pursed_breath", n: "Pursed-Lip Breathing", eq: "Sitting, leaning forward", dose: "In 2 · out 4", feel: "Getting your breath back after stairs or training",
          run: [[2, "Breathe in", 1], [4, "Breathe out", 0]], x: 20, u: "Breath", min: [1, 2, 5], sync: 1, t: [2, 0, 4], w: ["In", "Hold", "Out"],
          st: ["Sit leaning slightly forward, hands on your thighs, neck and shoulders loose.", "Breathe in through your nose for 2, mouth closed.", "Purse your lips as if cooling hot soup.", "Breathe out gently through them for 4 or longer."],
          ok: ["Out at least twice as long as in", "Soft lips, loose cheeks", "Shoulders relaxed", "Practise it when you breathe easily"],
          no: ["Blowing hard", "Puffing your cheeks", "Gulping big breaths", "Lifting your shoulders"]
        }
      ],
      tips: [
        ["Which one?", "Stressed right now: Double-Inhale Sigh. Need to focus: Box Breathing. Can’t sleep: 4-7-8. Out of breath: Pursed-Lip Breathing."],
        ["Every day", "Breathing exercises help most as a daily habit. After a workout or before bed are good moments."],
        ["Where", "Sit, stand or lie down in loose clothes. Never practise while driving, in water, or where fainting would be dangerous."],
        ["Too long?", "Shorten the counts and keep the rhythm. It should feel easy, never like gasping for air."]
      ],
      note: "Breathe normally again if you feel dizzy or light-headed. If you are pregnant or have a heart or lung condition, epilepsy or low blood pressure, ask your doctor first and leave out the long holds. Sudden breathlessness or chest pain is an emergency: call for help."
    }
  ];
})();
