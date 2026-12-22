# Steady

A daily bodyweight workout app for your phone. It picks joint-friendly exercises for your current weight, moves you up a progression chain as you get stronger, and alternates hard and light days so you can train every day.

- Works offline after the first load and installs to your home screen (PWA).
- All data stays on your phone (localStorage). No login, no server.
- React + TypeScript + Vite.

This is a training tool, not medical advice. If something hurts (sharp or joint pain, not muscle effort), stop and check with a doctor or physiotherapist.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints (usually http://localhost:5173). To try it on your phone before deploying, make sure the phone is on the same Wi-Fi and run:

```bash
npm run dev -- --host
```

Then open the "Network" address it prints on your phone. Home-screen install and offline mode only work on the deployed version (they need https).

## Put it online for free

Pick one. Both give you an https address you open on your phone.

### Option A: GitHub Pages

1. Create a free account at [github.com](https://github.com) if you don't have one.
2. Create a new **public** repository, for example `steady`. Don't add a README or licence there. (Pages on a free account needs a public repository. The code contains no personal data; your workout data never leaves your phone.)
3. In this folder, run these commands one at a time, replacing `YOUR-NAME` with your GitHub username:

   ```bash
   git init -b main
   ```

   ```bash
   git add .
   ```

   ```bash
   git commit -m "Steady workout app"
   ```

   ```bash
   git remote add origin https://github.com/YOUR-NAME/steady.git
   ```

   ```bash
   git push -u origin main
   ```

4. On GitHub, open the repository, then **Settings → Pages**. Under "Build and deployment", set **Source** to **GitHub Actions**.
5. Open the **Actions** tab. A run called "Deploy to GitHub Pages" starts by itself (if it ran before step 4 and failed, open it and press "Re-run all jobs"). It takes about a minute.
6. Your app is now at `https://YOUR-NAME.github.io/steady/`.

Every later `git push` publishes the new version automatically.

### Option B: Vercel

1. Push the code to GitHub as in steps 1–3 above (the repository can be private here).
2. Sign in at [vercel.com](https://vercel.com) with your GitHub account and choose **Add New → Project**.
3. Pick the repository. Vercel recognises Vite by itself (build command `npm run build`, output folder `dist`). Press **Deploy**.
4. Your app is at the address Vercel shows, like `https://steady-yourname.vercel.app`.

## Add it to your phone's home screen

**iPhone (Safari or Chrome)**

1. Open your app's address in Safari or Chrome.
2. Tap the **Share** button (the square with an arrow).
3. Scroll down and tap **Add to Home Screen**, then **Add**. If you see **Open as Web App**, leave it on.

**Android (Chrome)**

1. Open your app's address in Chrome.
2. Tap the **⋮** menu at the top right.
3. Tap **Add to Home screen** (or **Install app**), then **Install**.

Open it once from the home-screen icon while you are online. After that it works without a connection.

Things to know:

- **Your data lives in that one icon.** On iPhone the home-screen app has its own storage, separate from Safari, so set up your profile after installing, not before. On iPhone, deleting the icon also deletes the data.
- **Back up now and then:** Profile → "Save a backup file". "Restore from a backup" brings it back, also on a new phone or a new address.
- **Don't train in an iPhone browser tab.** iPhone browsers delete what a website saved after about 7 days without a visit ([WebKit's rule](https://webkit.org/tracking-prevention/)). Home-screen apps are exempt. To move over: save a backup in the tab, add the icon, open it, and choose "Restore from a backup" on the first screen.
- **Updates** arrive by themselves: after you publish a new version, open the app while online and it refreshes to the new version within a few seconds.
- **iPhone limits:** web apps can't vibrate on iPhone, and the timer beep is usually muted while the phone's silent switch is on. Android does both.
- The screen stays on during a workout.

## Change how it behaves

Everything the app decides with a number is in **[src/config.ts](src/config.ts)**:

| Setting | What it does | Default |
|---|---|---|
| `weightRules` | Above this BMI **or** weight, exercises with that tag are hidden | BMI 35 / 120 kg |
| `progression.sessionsToProgress` | Hard days in a row at the top of the range before moving up | 2 |
| `progression.missRatio` | Below this share of the target counts as a clear miss | 0.7 |
| `progression.failsToRegress` | Misses in a row before going back one variation | 2 |
| `placement` | How the ability test maps to a starting exercise | see file |
| `workout.hardSets` / `lightSets` | Sets per exercise on hard / light days | 3 / 2 |
| `workout.lightTargetRatio` | Light-day targets as a share of the hard-day target | 0.6 |
| `workout.walkMinutes` | Walk at the end of a light day | 15 |
| `workout.restartAfterMissedDays` | Missed days after which you restart on a hard day | 2 |

After a change, run `npm test` and publish again (`git add .`, `git commit -m "tweak"`, `git push`).

### The rules in plain words

- **Top of the range on every set, two hard days in a row:** reps go up. At the exercise's cap, the next variation unlocks.
- **Clear miss or "Too hard":** the target drops. Twice in a row, or "Too hard" together with a clear miss, goes back one variation. In a workout, "Too hard" also offers to switch to the easier variation right away.
- **"Too easy":** reps go up immediately. If you logged the cap or more on every set, you jump to the next variation.
- **Light days** never change your levels, unless you press "Too hard".
- **Weight:** over the limits, jumping, hanging, dips, pistol squats and table rows are hidden. Log a weight at or under both limits and they unlock with a message.

### Add or change exercises

Exercises are in [src/data/exercises.ts](src/data/exercises.ts). Their order inside a chain is the progression order.

- **With a photo:** set `photo` to a folder name from [free-exercise-db](https://github.com/yuhonas/free-exercise-db/tree/main/exercises), then run `npm run images`. It downloads only the photos the app uses and shrinks them (about 15 KB each).
- **Without a photo:** set `drawing` to a key in [src/data/illustrations.ts](src/data/illustrations.ts). A drawing is one or two stick-figure poses; you place the hips, shoulders, hands and feet, and the elbows and knees are worked out for you.

## Project layout

```
src/
  config.ts            every threshold in one place
  types.ts             the data model
  data/exercises.ts    the exercise library and chains
  data/illustrations.ts  stick-figure poses for exercises without a photo
  logic/               pure rules, covered by tests
    selection.ts       what is allowed at your weight and equipment
    progression.ts     when to add reps, move up, or move back
    plan.ts            hard/light days and today's exercise list
    engine.ts          every change to the saved data
    logic.test.ts      the tests (npm test)
  screens/             Setup, Today, Workout, Summary, Library, Progress, Profile
  components/          shared pieces (stepper, sheet, chart, images)
  store.ts             loads and saves to localStorage
scripts/
  fetch-images.mjs     npm run images
  make-icons.mjs       npm run icons
.github/workflows/deploy.yml   GitHub Pages deployment
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app locally |
| `npm test` | Run the logic tests |
| `npm run build` | Type-check and build into `dist/` |
| `npm run preview` | Serve the built app locally |
| `npm run images` | Download and compress the exercise photos |
| `npm run icons` | Regenerate the home-screen icons |

## Credits

Exercise photos are from [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db), released into the public domain (Unlicense). Exercises not in that dataset are drawn for this app.
