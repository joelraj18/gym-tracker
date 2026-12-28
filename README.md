# 7-Day Gym

A seven-day workout plan and log: warm-ups, 3D form demos, set logging, rest timers and a streak calendar.
It is a plain static site, so there is nothing to build or install.

**Site address:** https://joelraj18.github.io/gym-tracker/ (works once GitHub Pages is turned on)

## Turn on GitHub Pages

1. In this repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the branch that holds these files and the **/ (root)** folder, then **Save**.

Publishing can take up to 10 minutes. After that, every push to that branch updates the site.

## Where the log is kept

The log is saved in the browser it was typed into. It does not sync between devices, and clearing the
browser's site data erases it.

## Run it on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `app.css`, `app.js` | The page, its styles and the app logic |
| `data.js` | The plan: days, exercises, weights, warm-ups, stretches and tips. Edit this to change the workouts |
| `poses.js` | Animated figures for the warm-ups and stretches |
| `gym3d.js`, `gym3d-fig.js` | The 3D form demos and the figure they use |
| `three.min.js` | [three.js](https://threejs.org) r159, MIT licence |
| `img/` | Start, end and muscle-map pictures for each exercise |
| `.nojekyll` | Tells GitHub Pages to publish the files as they are |
