# 7-Day Gym

**Live site: https://joelraj18.github.io/gym-tracker/**

![The 7-Day Gym home screen, with the day's workout and a 3D form demo](preview.jpg)

A seven-day workout plan that runs entirely in the browser. Tap a day to see its warm-up, workout, cool-down,
tips and checklist, log your sets, and keep a streak going. It is plain HTML, CSS and JavaScript, with no build
step, no framework and nothing to install.

## 3D form demos

Every workout and every alternative has a 3D demo: 108 moves, made up of 27 main workouts and 81 alternatives.
Each demo runs for 30 seconds at 30 frames per second, which is 900 frames. None of those frames are stored
as pictures or video. The browser works out each pose and draws it live.

Drag to rotate the figure. The buttons change the camera, the speed, the direction arrows and the muscle colours.
In a browser without WebGL the demos switch to a built-in software renderer. Add `?soft=1` to the address to try it.

## Where the log is kept

The log is saved in the browser it was typed into (`localStorage`). It does not sync between devices, and clearing
the browser's site data erases it.

## Run it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Change something

1. Edit the file. The plan itself (days, exercises, weights and tips) is in `data.js`.
2. In `index.html`, change `?v=20261228` on the stylesheet and script tags to the current date, so browsers
   fetch the new files instead of their saved copies.
3. Push to `main`. GitHub Pages publishes the `main` branch from `/ (root)`.

If you rename the repository, update its address in the `og:` tags in `index.html` and the link in `404.html`.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page shell and section containers |
| `app.css` | All styling, light and dark |
| `app.js` | The interface: days, set logging, timers, streaks |
| `data.js` | The whole plan: days, exercises, alternatives, tips and muscles |
| `poses.js` | 2D figures for the warm-ups and stretches |
| `gym3d.js` | 3D engine, the 108 moves, the pose solver and the software renderer |
| `gym3d-fig.js` | The 3D figure's body and head |
| `three.min.js` | [three.js](https://threejs.org) r159, MIT licence. Keep this version: later ones dropped the build this site uses |
| `img/` | 78 pictures: start and end photos, muscle maps and the treadmill guide. Two exercises have no photos and show an animated diagram instead |
| `404.html` | Shown for a wrong address, with a link home |
| `preview.jpg` | Picture used above and when the link is shared |
| `.nojekyll` | Tells GitHub Pages to publish the files as they are |
