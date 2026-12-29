# Gym Tracker

**Live site: https://joelraj18.github.io/gym-tracker/**

![The Gym Tracker home screen, with its three plans: 7-Day Gym, 6-Day Gym and Dumbbells Only](preview.jpg)

Three workout plans that run entirely in the browser. Pick a plan, tap a day to see its warm-up, workout, cool-down,
tips and checklist, log your sets, and keep a streak going. It is plain HTML, CSS and JavaScript, with no build
step, no framework and nothing to install.

| Plan | Address | What it is |
| --- | --- | --- |
| 7-Day Gym | [`#7-day`](https://joelraj18.github.io/gym-tracker/#7-day) | A different focus every day, in a full gym |
| 6-Day Gym | [`#6-day`](https://joelraj18.github.io/gym-tracker/#6-day) | The classic split: chest, back, legs, shoulders, arms, legs and abs. Sunday off |
| Dumbbells Only | [`#dumbbells`](https://joelraj18.github.io/gym-tracker/#dumbbells) | A pair of dumbbells, no bench and no machines. Sunday off |

## 3D form demos

Every workout and every alternative has a 3D demo: 169 moves in all, the 108 original ones and 61 added for the two new
plans and for corrected form. `BETTER` in `plans.js` lists which originals are replaced. Each demo runs for 30 seconds
at 30 frames per second, which is 900 frames. None of those frames are stored as pictures or video. The browser works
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

Each plan has its own log, saved in the browser it was typed into (`localStorage`). Logs do not sync between devices, and
clearing the browser's site data erases them.

## Run it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Change something

1. Edit the file. The 7-Day Gym (days, exercises, weights and tips) is in `data.js`, the other two plans are in `plans.js`.
2. In `index.html`, change `?v=20261229-3` on the stylesheet and script tags to the current date, so browsers
   fetch the new files instead of their saved copies.
3. Push to `main`. GitHub Pages publishes the `main` branch from `/ (root)`.

If you rename the repository, update its address in the `og:` tags in `index.html`, the link in `404.html` and the links above.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell: home screen, plan page and video player |
| `app.css` | All styling, light and dark |
| `app.js` | The interface: home screen, days, set logging, timers, streaks |
| `data.js` | The 7-Day Gym: days, exercises, alternatives, tips and muscles, plus the warm-ups, stretches and handbook |
| `plans.js` | The list of plans, and the exercises, days and tips of the 6-Day Gym and Dumbbells Only |
| `videos.js` | Which YouTube videos belong to which exercise, and who made them |
| `reel.js` | The in-page video player |
| `poses.js` | 2D figures for the warm-ups and stretches |
| `gym3d.js` | 3D engine, the 169 moves, the pose solver and the software renderer |
| `gym3d-fig.js` | The 3D figure's body and head |
| `three.min.js` | [three.js](https://threejs.org) r159, MIT licence. Keep this version: later ones dropped the build this site uses |
| `img/` | Start and end photos and muscle maps from the original plan, start and end stills of the added 3D demos, the home card pictures and the treadmill guide |
| `404.html` | Shown for a wrong address, with a link home |
| `preview.jpg` | Picture used above and when the link is shared |
| `.nojekyll` | Tells GitHub Pages to publish the files as they are |
