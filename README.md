# Gym Tracker

**Live site: https://joelraj18.github.io/gym-tracker/**

![The top of the Gym Tracker home screen, with the three gym plans: 7-Day Gym, 6-Day Gym and Dumbbells Only](preview.jpg)

Four workout plans that run entirely in the browser: three for the gym and one for running. Pick a plan, tap a day to see
its warm-up, workout, cool-down, tips and checklist, log your sets or kilometres, and keep a streak going. Three more pages
have stretches for long hours of sitting, exercises for a tension headache, and guided breathing. It is plain HTML, CSS and
JavaScript, with no build step, no framework and nothing to install.

| Plan | Address | What it is |
| --- | --- | --- |
| 7-Day Gym | [`#7-day`](https://joelraj18.github.io/gym-tracker/#7-day) | A different focus every day, in a full gym |
| 6-Day Gym | [`#6-day`](https://joelraj18.github.io/gym-tracker/#6-day) | The classic split: chest, back, legs, shoulders, arms, legs and abs. Sunday off |
| Dumbbells Only | [`#dumbbells`](https://joelraj18.github.io/gym-tracker/#dumbbells) | A pair of dumbbells, no bench and no machines. Sunday off |
| Running | [`#running`](https://joelraj18.github.io/gym-tracker/#running) | Six days a week, up to 10 km without stopping and then faster. Sunday off |

## Running

| Level | Weeks | Start here if you can | Goal |
| --- | --- | --- | --- |
| Beginner | 16 | walk briskly for 40 minutes | 10 km without stopping |
| Intermediate | 12 | run 8 km without stopping | A faster 10 km |
| Advanced | 12 | run 40 km a week, and 13 km in one go | Your best 10 km |

| | Beginner | Intermediate and Advanced |
| --- | --- | --- |
| Monday | Brisk walk | Easy run and strides |
| Tuesday | Short run | Intervals or hills, and drills |
| Wednesday | Strength | Strength |
| Thursday | Steady run | Tempo run |
| Friday | Easy walk | Recovery run |
| Saturday | Long run | Long run |

- A week counts once 4 of its 6 workouts are finished. If not, the same week comes again. The − and + buttons change the
  week by hand.
- No long run is more than about 10% longer than the longest one of the four weeks before it.
- The timer beeps and says what comes next. Keep the page open and the sound on: a phone silences web pages once its
  screen is locked. The time itself keeps counting.
- **Your speeds** turns a 5 km or 10 km time into the speed for each kind of run.

This is general information, not medical advice. It draws on these pages:

- How much further to run: a [study of 5,205 runners](https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110), who got hurt more often
  after a run more than 10% longer than their longest one of the last 30 days
- Starting with runs and walks: NHS [Couch to 5K](https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/)
- How hard to run: the CDC's [talk test](https://www.cdc.gov/physical-activity-basics/measuring/index.html), and a
  [study of mostly easy training](https://pubmed.ncbi.nlm.nih.gov/23752040/), measured over 10 km
- Strength for runners: reviews of [running economy](https://link.springer.com/article/10.1007/s40279-023-01978-y) and
  [performance](https://link.springer.com/article/10.1007/s40279-024-02018-z)
- Shorter, quicker steps: reviews from [2014](https://pubmed.ncbi.nlm.nih.gov/24790690/) and
  [2025](https://pubmed.ncbi.nlm.nih.gov/40964543/)
- When to stop: [Frimley Health](https://www.fhft.nhs.uk/patients-and-visitors/patient-information-library/exercise-bike-safety-information-g1)

## Stretch & Breathe

| Page | Address | What it is |
| --- | --- | --- |
| Sitting Too Long | [`#sitting`](https://joelraj18.github.io/gym-tracker/#sitting) | Eight stretches for hours spent upright on a bench or chair |
| Headache Relief | [`#headache`](https://joelraj18.github.io/gym-tracker/#headache) | Seven exercises for a tight neck, shoulders and jaw. It starts with the signs that need a doctor instead |
| Breathing | [`#breathing`](https://joelraj18.github.io/gym-tracker/#breathing) | Six breathing exercises. A circle grows and shrinks to set the pace |

Every exercise has a 3D demo, five form videos and a timer. The timer counts holds, sides and breaths, and checks the
exercise off when it ends. It pauses while the page is hidden, and keeps the screen on in browsers that allow it.

This is general information, not medical advice. It draws on these pages:

- Warning signs: NHS on [headaches](https://www.nhs.uk/symptoms/headaches/),
  [tension headaches](https://www.nhs.uk/conditions/tension-headaches/) and [back pain](https://www.nhs.uk/conditions/back-pain/)
- Neck exercises: [Cambridge University Hospitals](https://www.cuh.nhs.uk/patient-information/neck-exercises-and-advice/) and
  [Berkshire Healthcare](https://www.berkshirehealthcare.nhs.uk/advice/cervicogenic-headaches)
- Breaks from sitting: [Heart Foundation New Zealand](https://www.heartfoundation.org.nz/about-us/news/blogs/simple-ways-to-be-more-active-at-home-or-in-the-office)
- The figure-4 stretch: [Cleveland Clinic](https://health.clevelandclinic.org/piriformis-syndrome-stretches-exercises)
- Breathing: [NHS](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/),
  [American Lung Association](https://www.lung.org/lung-health-diseases/wellness/breathing-exercises), Cleveland Clinic on
  [belly](https://my.clevelandclinic.org/health/articles/9445-diaphragmatic-breathing),
  [box](https://health.clevelandclinic.org/box-breathing-benefits), [4-7-8](https://health.clevelandclinic.org/4-7-8-breathing) and
  [pursed-lip](https://my.clevelandclinic.org/health/treatments/9443-pursed-lip-breathing) breathing, and
  [Stanford's study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947) of the double-inhale sigh

## 3D form demos

Every workout, every alternative and every stretch and breathing exercise has a 3D demo: 262 moves in all, the 108
original ones and 154 added for the new plans and pages and for corrected form. `BETTER` in `plans.js` lists which
originals are replaced. A workout demo runs for 30 seconds at 30 frames per second, which is 900 frames. Stretches and
breathing exercises run for 24 to 60 seconds. Running demos show a few steps at real speed and then one in slow motion.
None of those frames are stored as pictures or video. The browser works
out each pose and draws it live.

Drag to rotate the figure. The buttons change the camera, the speed, the direction arrows and the muscle colours.
In a browser without WebGL the demos switch to a built-in software renderer. Add `?soft=1` to the address
(`…/gym-tracker/?soft=1#7-day`) to try it.

## Form videos

**Watch form videos** opens YouTube clips in a full-screen, swipeable player inside the page. They start without sound,
because browsers don't allow anything else. The videos stream from YouTube and belong to their creators, who are named under
each one. If a clip has been removed, the player moves on to the next.

To change a video, edit its id in `videos.js`. The id is the part after `v=` or `/shorts/` in a YouTube address.

## Where the log is kept

Each plan has its own log, saved in the browser it was typed into (`localStorage`). Running also keeps your week, your
speeds and a timer that is still counting. The check marks on the Stretch &
Breathe pages are saved the same way and start fresh every day. Nothing syncs between devices, and clearing the
browser's site data erases it all.

## Run it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Change something

1. Edit the file. The 7-Day Gym (days, exercises, weights and tips) is in `data.js`, the other two gym plans are in
   `plans.js`, Running is in `run.js` (`STAGES` has one table of weeks per level), and the stretches and breathing
   exercises are in `calm.js`.
2. In `index.html`, change `?v=20261230-3` on the stylesheet and script tags to the current date, so browsers
   fetch the new files instead of their saved copies.
3. Push to `main`. GitHub Pages publishes the `main` branch from `/ (root)`.

If you rename the repository, update its address in the `og:` tags in `index.html`, the link in `404.html` and the links above.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell: home screen, plan page, stretch and breathing pages, and video player |
| `app.css` | All styling, light and dark |
| `app.js` | The interface: home screen, days, logging, timers, streaks, the weeks of the Running plan, stretch and breathing pages |
| `data.js` | The 7-Day Gym: days, exercises, alternatives, tips and muscles, plus the warm-ups, stretches and handbook |
| `plans.js` | The list of plans, and the exercises, days and tips of the 6-Day Gym and Dumbbells Only |
| `run.js` | The Running plan: runs, drills, weeks, tips and handbook |
| `calm.js` | The Stretch & Breathe pages: exercises, timers, tips and safety notes |
| `videos.js` | Which YouTube videos belong to which exercise, and who made them |
| `reel.js` | The in-page video player |
| `poses.js` | 2D figures for the warm-ups and stretches |
| `gym3d.js` | 3D engine, all the moves, the pose solver and the software renderer |
| `gym3d-fig.js` | The 3D figure's body and head |
| `three.min.js` | [three.js](https://threejs.org) r159, MIT licence. Keep this version: later ones dropped the build this site uses |
| `img/` | Start and end photos and muscle maps from the original plan, start and end stills of the added 3D demos, the home card pictures and the treadmill guide |
| `404.html` | Shown for a wrong address, with a link home |
| `preview.jpg` | Picture used above and when the link is shared |
| `.nojekyll` | Tells GitHub Pages to publish the files as they are |
