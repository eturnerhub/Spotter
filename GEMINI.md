# Spotter: guide for the AI working on this project

Read this whole file before changing anything. It explains what Spotter is, how the code is laid out, how to build and test it, and the rules the owner (Ethan) has set. Those rules come from many rounds of his feedback, so follow them even when another choice seems better.

## What Spotter is

Spotter is a workout app that runs in a phone browser and can be installed to the home screen. It has no server and no account: everything is saved in the browser's localStorage on the device.

Each day it builds a fresh workout from:
- the person's goal, schedule, equipment and time;
- what they logged before (sets, reps, weight, how it felt);
- their limits (pain, tight positions, moves they dislike).

It shows each move with an animated 3D figure and a muscle heat map, runs the workout set by set with rest timers, and explains its choices in a calm coach voice.

There are two plan modes:
- **Spotter's plan** (`S.mode` is anything but `'custom'`; `AUTO()` returns true). The engine picks every workout.
- **Your own workouts** (`S.mode==='custom'`). The person builds named workouts and puts them on days of the week.

Inside Spotter's plan, `S.prof.kind` is the starting point picked in setup: `full`, `lift` (workouts first), `care` (fitness and body care) or `stretch` (stretching and recovery only, where every day is a `stretchDay`). `applyKind()` sets cardio and stretching to match; the person can still change each one. `S.prof.life` (1 to 10) and `S.prof.lifeT` (detail tags) describe how physical their days are; they lower volume, spare the lower back and add relief stretches (`RX()` in coach.js, `lifeStretch()`).

There are two builds of the same code:
1. `dist/index.html`: one self-contained file, used as a Claude artifact. It loads three.js from jsdelivr and the font from Google Fonts. It contains code that calls `window.claude.use(...)` (account sync, downloads). That code finds nothing outside Claude and falls back safely.
2. `app/` (made by `build_app.py`): the standalone installable web app that testers use. It serves three.js and the font locally and adds a manifest, icons and an offline service worker. Account sync is removed, so data stays on the device. Ethan zips this folder and drags it onto his Netlify site (fancy-blini-53bf73.netlify.app). Every update has to go onto that same site so testers keep their data.

## Rules from the owner (follow these)

- No hyperlinks in the app.
- No colored bars along the top or side of cards or sections. Full borders and tinted backgrounds are fine.
- Muscles are shown in warm colors. Weights are in pounds by default.
- Group colors: Push orange, Pull blue, Legs purple, Core gold. Cardio is shown with a heart, stretching with blue.
- Tone: a calm coach. Short, plain sentences. "Less reading, more looking": prefer a picture, a bar or a chip over a paragraph.
- No text may be cut off at any screen size: 320x640, 390x844, 844x390 landscape, 1280x800 desktop.
- No icon redesign work. Ethan disliked every attempt; leave the icons as they are.
- When a person's choice works against their goal (for example less cardio while trying to lose fat), the app must tell them the cost before going along with it, then respect their choice.
- The workout screen stays front and center. The main button sits mid-screen and is easy to tap, not at the very bottom.
- Batch changes and ship them together instead of many small updates.
- Messages written for Ethan to send as himself contain no dashes.
- Keep the app working offline. No server and no paid APIs; Ethan wants it cheap.

## Files

```
build.py            joins src/ into dist/index.html
build_app.py        turns dist/index.html into the standalone app in app/
appkit/             draws the app icons (uses Playwright)
vendor/             three.min.js and the Archivo font, used by build_app.py
dist/index.html     the current build (matches src/)
src/index.tpl.html  page shell: markup, fonts, and placeholders /*THEME*/ /*DATA*/ /*FIG*/ /*APP*/
src/theme.css       all styles
src/data.js         MUSCLES, the exercise library EX, NEED (equipment each move needs), presets
src/data_more.js    more exercises (bodyweight, bands, cables, machines and more), merged into EX and NEED
src/data_next.js    52 newer moves (yoga and Pilates, barre, athletic power, rotation, landing), by Gemini; merged into EX and NEED. No poses yet
src/data_flow.js    warm-ups, cardio and cool-down stretches (same shape as EX, with ph: warm, cardio or cool)
src/fig3d.js        the 3D figure's skeleton and the pose of every move
src/anim_gym.js     the 3D clips for the Pack A gym moves in data_gym.js (ANIM_GYM, keyed by exercise id)
src/figgl.js        WebGL renderer for the figures and the heat map painted on their skin
src/heatmap.js      the flat front and back body map
src/app/*.js        the app, joined in this order (order matters, see below)
tests/              Playwright scripts that check the build (see Testing)
```

App files, in build order:

| File | What it holds |
|---|---|
| icons.js | the icon set and small drawn illustrations |
| core.js | the state `S`, `sanitize()` (loads and cleans saved data), `persist()`, `ui`, dates, `planOf(date)` and `itemsFor(date)` (what a day holds), `morphHTML()`, helpers |
| disc.js | disciplines and sports: `DISC`, `SPORT`, `TRAIT`, `discOf`, `sportGuard`, `sportCare`, `traitList`, and the editor used in setup and on Profile (`trainEd`, `openTrain`) |
| stage.js | cycle and life stage: `LSTAGE`, `lifeStage`, `stageLim`, `stageGentle`, `stageHold`, `stageWhyLines`, `PREG_STOP`, and the editor (`lifeEd`, `openLifeStage`) |
| plan.js | swap alternatives, workout templates and splits (`SLOT`, `TPL`, `SPLIT`), plan building and rest checks |
| coach.js | the coach's notes, cardio choices, the "why" lines, stretching |
| auto.js | the engine for Spotter's plan: `autoTargets()` (weekly sets per muscle), `genDay0()` (builds a day), `presc()` (weight and rep progression) |
| planner.js | weekly set limits per muscle (`LIM`) and the Plan page's month and week helpers |
| builder.js | building your own workouts |
| build.js | the Plan page: week card, shape panel (schedule, muscles, cardio, stretching), the muscle sheet (`openMus`), "How your plan works" |
| today.js | the Today page, the workout session screen, rest flow, swap sheet |
| loadouts.js | equipment setups, including dumbbell weights (a pair or a single) |
| views.js | setup steps, Profile, Exercises, preferences |
| body.js | the Body page (Ethan wants this reworked) |
| missed.js | missed workouts: folding them into the next workout, or moving them to the next rest day |
| change.js | suggested changes shown one way (`tcard`): what changes today, where the sets go, Apply or Keep original. Also the hard-day check-in (`openRough`) and equipment for a few days (`gearTmp`) |
| events.js | `render()`, `VIEWS`, the one click handler (switch on `data-act`), sheets, toasts |

## How the code works

- **One global state `S`**, saved in localStorage under the key `ethan-workout-v1`. Main parts:
  - `prof` (setup answers), `body`, `gear` (equipment setups);
  - `progress` (logs by date), `pref` (likes, dislikes, muscle levels, cardio and volume feedback);
  - `wfb` (workout ratings), `dayx` (per-day choices in Spotter's plan);
  - `overrides`, `missed` and `fold` (moved and missed days), `gen` (frozen copies of finished days), `mode`.
- **`sanitize()` in core.js is a whitelist.** Any field it doesn't copy over is dropped the next time the app loads. When you add a new saved field, add it to `sanitize()` too, or it will silently vanish.
- **`persist()`** saves and bumps `S.updatedAt`. The engine's day cache keys off that.
- **`ui`** holds screen state that isn't saved: current view, date, open panels and so on.
- **Rendering.** `render()` in events.js draws the current view into `#main`. When the view is the same as last time it calls `morphHTML()`, which only changes the parts that differ. That keeps taps from flashing, keeps the scroll position, and leaves running figure animations alone. A different view is drawn fresh. Bottom sheets work the same way through `openSheet()` and `reSheet()`.
- **Clicks.** Buttons carry `data-act="name"` plus `data-*` values. One delegated click handler in events.js switches on the action name. Add new actions there, not with addEventListener on elements inside `#main`.
- **Function order.** Files are joined into one script. Function declarations are hoisted, so their order doesn't matter, but `const` and `let` values used while loading must come earlier in the build order (put them in core.js).
- **CSS.** theme.css has grown by appending blocks, and later blocks win. Several selectors use a `:root` prefix to win on specificity. Check for class-name clashes before adding a new class; this has caused layout bugs before (`.wk`, `.mst` and `.warn` were all renamed for that reason).
- **Figures.** Elements with `data-anim` are live figures; morphing keeps those nodes. `RUNTIME_ATTR` in core.js lists attributes the page sets while running (and `open` on details), which a redraw must not reset.
- **Gym clips (Pack A).** `src/anim_gym.js` holds a clip for every new move in data_gym.js (`ANIM_GYM`, same ids) on the same rig and units as the poses in data.js. build.py appends it after the data files, so core.js never stubs those moves with the no-animation card. Kit is built from a few generic pieces both renderers know (fig3d.js SVG, figgl.js WebGL): `b:'tilt'` pads at any angle (incline and decline benches, preacher, hack squat, leg press, back extension), `z` on `blk` and `cable` props for kit off to one side (cable stations, Smith rails, dip bars; hidden in the side view when they'd stand in front of the body), line kinds `bar`, `plate` and `pad` beside `cable` and `band` (landmine, machine levers, trap bar, footplates), line ends given as an offset from a body point (`{r:'A-1', o:[dx,dy,dz]}`) and `B-1`/`B1` for the ball of a foot. These are procedural stand-ins until the .glb character pipeline lands. Motion polish (Dec 20): every clip in the app plays on a minimum-jerk rep curve in `phaseAt` (peak speed about 1.9x the average instead of 3x); fly, chop and wheel paths are keyframes along arcs (`sweep`, `keysAlong`, `chopKeys`, `wheelKeys` in anim_gym.js) so no hand target cuts past the shoulder or out of reach; pulls and presses that whipped use joint angles or one fixed elbow direction; every clip has some torso, head and shoulder-blade movement; `gymEven` gives each clip's start pose the same fields as its other poses (the blend holds a field found in only one pose for the whole rep, and jumps between a 2- and 3-number hip). `noLift` (fig3d.js skeleton) stops a bigger build's belly lift for hinges and kneeling moves with nothing under the body (it raised the hips off the feet, then let go mid-rep). `tests/anim_motion.py [--heavy|--lean] [ids]` plays each clip at 60 fps and flags whipping joints, long-way-round paths and still bodies; all 80 are clean on the default, heavy and lean builds. Tests: `tests/anim_pack_a_checks.py` (every id has a clip, poses stay above the floor and off the pads, all views draw with no errors), `tests/anim_sheet.py out.png ids...` (contact sheet for checking poses by eye).
- **Posing the figure (fig3d.js).** Beyond `hip`, `t`, `n`, `sh` and the arm and leg specs, a pose can set `cv` (spine curl in degrees, + rounds forward like a crunch, - arches back), `tw` (chest turned on the hips, + toward the near side), `rl` (side lean, + toward the near side) and `hy` (head turn, defaults to a third of `tw`). Arm specs: `[upper,fore,ab,abf]` angles; `{to:[x,y,z],pole:[x,y,z]}` (the elbow bends toward the pole; keep it out of line with the arm or the elbow flips); `{rel:[forward,down,out]}` from the shoulders, turning with the chest; `{to:'hip',off:[x,y,out]}` a hand that stays on the hips; `flat:1` with `fd` (finger direction) and `bn` (back of the hand) for palms on a wall. `orb`+`ow` hang a hand off the shoulder and hand it over to a floor point: match the orb to the floor point at the key where the hand lands, or the elbow snaps.
- **Bands, ropes and machine parts.** `lines` entries run between body points (`H`, `E`, `S`, `K`, `A`, `B` with ±1 for near -1 and far 1, `Hc`, `Bc`, `hip`, `Fo`/`Fi` sole edges, `U` under the arch), fixed points, or `{r,o}` / `{r,at,d}` / `{r,lc}` / `{bk}` offsets. `k`: cable, band, rope, bar, plate, pad, slab. A band that must go round the body uses `path:[points]` (every point is held) with `wrap:1`, which lies the cord over the skin instead of through it; `loop:'knees'|'ankles'|'chest'` is a closed band. In anim_gym.js, `ROPE(pulley,d)` is a rope handle and `SLED(hi,lo)` a 45 degree foot plate on rails.
- **What the rig does by itself.** `clearArms` keeps elbows out of a bigger chest or belly, and stops a held weight at the skin; `softArm` eases the last bit of reach so elbows never snap straight; reps move on a minimum-jerk curve (`ease:'cubic'` opts out). Thin or low blocks always show; tall ones hide when they would block the view. After changing any clip run `anim_clip.py` (nothing over about 4 on the default build), `anim_motion.py`, and look at it with `anim_look.py`.

## Build and test

You need Python 3 with Playwright (`pip install playwright`, then `playwright install chromium`).

```
python3 build.py          # src/ -> dist/index.html
python3 build_app.py      # dist/index.html -> app/ (standalone app)
cd app && zip -r -X ../Spotter-app.zip .     # the zip Ethan drags onto Netlify
```

Tests run against `dist/index.html`, so build first. Opened from a `file:` URL, the page exposes `window.__t(code)`, which runs JavaScript inside the app so tests can set up any situation. `tests/setup_line.txt` holds a ready-made test profile. Screenshots go to `tests/out/`.

| Command | What it checks |
|---|---|
| `python3 tests/err.py` | the page loads with no errors (prints `ok`) |
| `python3 tests/sw.py` | swapping a move during a workout |
| `python3 tests/ses.py 390 844 tests/out/ses.png` | the full workout session flow, as a screenshot strip |
| `python3 tests/ses2.py 390 844 tests/out/ses2.png` | the position swap flow |
| `python3 tests/sp.py 390` | the full setup flow and main screens at that width (try 390 and 1280; add `dark` for dark mode) |
| `python3 tests/aud.py` | cut-off text audit at 4 sizes (one known harmless hit: `div#live.sr`, a screen-reader element) |
| `python3 tests/eng.py hit,short,quit,cardiofail` | engine simulation: logs weeks of workouts in each mode and prints what the engine builds next |
| `python3 tests/missed_move.py`, `missed_chain.py`, `missed_sizes.py` | a missed workout moving to the next rest day |
| `python3 tests/anim_motion.py [--heavy\|--lean] [ids]` | joint speeds through a rep for animation clips (default all Pack A): flags whips, long-way paths, stiff bodies |
| `python3 tests/anim_clip.py [--heavy\|--lean\|--fem\|--all] [--min N] [ids]` | plays every clip against the real body shape and lists what overlaps: bands and cables through the body, arms, legs, weights, kit, floor, and joints past their range (worst first) |
| `python3 tests/anim_look.py out.png [--us 0,.5,1] [--yaws 65,335,205] [--w 250] ids` | contact sheet of moves from several sides |
| `python3 tests/anim_pack_a_checks.py [sections]` | Pack A gym clips: every data_gym.js id animated, poses sound, no draw errors (PASS/FAIL lines, then BAD) |
| `python3 tests/flow_states.py [W H]` | the workout's ready, work and rest states and the steady glow at work (PASS/FAIL lines, then BAD) |
| `python3 tests/gen.py "<js>"` | run any JavaScript in the app and print the result |
| `python3 tests/shots.py OUTDIR "<js>" "shot:name" "click:selector"` | scripted screenshots (set W and H in the environment) |

Before you hand any change back:
1. Build.
2. Run err.py, then the tests for the area you touched.
3. Run aud.py, and check the screenshots at a phone size and in landscape.

## What's next (Ethan's list)

1. Walk the QA checklist. It lives in a separate spreadsheet that Ethan keeps.
2. Add many more exercises. Every new move needs an EX entry, a NEED entry, a pose in fig3d.js, and a check that the figure, the muscles, the swap options and the engine all handle it.
3. Rework the Body page (body.js). Ethan considers it the weakest part of the app.
4. Stress-test the engine: odd schedules, injuries, very little equipment, missed weeks.
5. Done: the workout screen is rebuilt round the move (today.js: `sessionView`, `secOf`, `subLine`, `paneFor`, `statRow`, `tmState`, `setDone`, `logList`, `actFor`; the `CAR` row and `carLay`; theme.css block "the workout, built round the move").
   - The header is compact and takes the section's colour (`#ses[data-sec=...]` sets `--sc`): warm-up orange, lifting blue, cardio coral, cool-down teal, finish gold, as a glow in the header, the section name, the progress bar and the buttons.
   - The exercise names are pills: a big one for the current move, and small ones beside it and a little higher for the previous and next (`.xt` big, `.xsp` small; `carMeasure` fits them so they never overlap, `carLay` places them). Swiping the card moves the pills with your finger.
   - One card per move. Its border is the timer: a thick line that leaves the time pill's right edge, runs clockwise round the card and comes back into the pill's left edge at zero (`bdPath(w,h,pillWidth)`), when the pill fills green and says Go. The line, the time pill and the big buttons take the section's colour (`.sx3.ph-warm|main|cardio|cool` sets `--pc`/`--pci`): warm-up yellow-orange, lifting blue, cardio red, cool-down icy blue. In the last 5 seconds of a rest the line turns slowly to green, then Go.
   - Resting: the figure fades and the set just done comes up in its place (reps chips, weight, and after the last set how many reps were left). With 5 seconds left it steps aside and the next set (or next move) comes back.
   - The top of the card has a tile each for the set (with a bar of all the sets; tap it to see and change the ones done), the reps (or time) and the weight (`statRow`, `.sxt`). One big button below, with −15s / +15s (or Cancel / Finish when paused) either side while a timer runs.
   - Finishing a key move gets a moment (`keyMove`, `CELE`, `ui.cele` in today.js; "finishing a key move" in theme.css): the button fills green from the bottom, a wave of green rises up the card into the set tile, the tile fills and turns to Done with a ring, the card glows, and a sound plays. Then the set panel comes up as usual; the rest waits for it. Key moves are lifting and cardio, plus the last move of the session, so a stretch day with no lifting still gets it.
   - Fixed: starting a stretch or recovery day used to lose its moves (the locked copy of the day dropped `rec` and `rx`). `lockDay`, `planOf` and the save cleaner (`cleanRx`) now keep them.
   - Moves that aren't key get a short version of the moment (the button and set tile turn green); a finished move's set tile stays green. The button on a finished move just says "Next exercise".
   - Fell short of the target reps: the set panel offers to finish the set lighter (`finOf`, `finCard`, act `fin2`): the reps left, scaled up for the lighter weight. Taking it logs a second part and moves the sets still to come to that weight, with reps from `litePlan` (same effort, about two reps in reserve, between the plan's reps and six more, never over 20). Lowering the weight of the set just done does the same.
   - Finishing a set lighter stops the rest and puts the move back on screen (`ui.fins`): the tiles read "Finish set k of n / Reps left / Lighter", the buttons are Cancel and "Set k finished" (acts `fincancel`, `finpart`). `finpart` logs the part (`dp` with its own planned reps `pr`), restarts the rest (`restAfter`) and opens the set panel showing both parts; if that part also came up short (`rpickp`), the panel offers another lighter finish, up to three parts.
   - Taps and swipes: tapping the move beside this one (its pill, or Next exercise) slides the cards exactly like a swipe, using the neighbour card that `prepPeeks` built while idle (`tapSlide` in events.js), so it starts in a couple of milliseconds. A move that can't come on screen isn't offered (`showsMove`): while a timer runs a tap shows a note instead; in a rest's last 5 seconds a tap picks the move to go to. Pill sizes are measured once per name and width (`CMEM` in `carMeasure`).
   - The row of names never overlaps anything: `carMeasure` measures the room between the progress bar and the muscle line (`CAR.top`, `CAR.bot`) and steps the type down until each name fits it (a side name that still can't fit at 10px gets a little wider and is scaled into place). `carLay` keeps every pill inside that room, never grows a side name taller than the title, and hands over one name to the next without drawing both at once (the title is gone by a third of a swipe, its small version shows from halfway). On phones under 340px the title gives back a little width. Test: `tests/workout_names.py`.
   - Recovery and guardrails (phase from the v2 spec, sections 3, 4 and 6.2):
     - Gear: `foam`, `massageball`, `massagegun`, `sauna`, `steam`, `coldplunge`, `tub`, `pool` in `EQUIP` (core.js, `REC_GEAR`), shown as "Recovery tools" and "Spa and pool" on the loadout screens (`SLOT_GROUPS`, loadouts.js). Pool has no moves yet (`SOON`): swims wait for distance logging.
     - Moves: src/data_rec.js holds 19 recovery items from the v2 library (library ids kept): foam roller, massage ball and massage gun work, sauna, steam room, warm bath, cold plunge, cold shower, hot and cold contrast, and two breathing drills. All are `ph:'cool', warm:1` (never hard sets) with `rec` saying the kind (roll, ball, gun, heat, cold, contrast, breath); `cold:1` and `heat:1` drive the guardrails; `opt:1` items are offered as swaps but never put in a plan on their own. `REC_AREA` maps muscles to the rolling and massage moves.
     - Cards: recovery items have no 3D pose. `recCard` (app/recov.js) draws what stands in for the figure: a body map with the area lit, a hot or cold card (with "Drink water after" for heat), the contrast rounds to scale, or a breathing circle paced by `br`. `figSVG` hands rec ids to it; the workout card, Steps view and guide (`openGuide`) all route around the pose animation for them.
     - Engine (coach.js): `dayBlocks` puts one rolling or massage move first in the cool-down when the day's gear has the tool (`recTool`, the area that worked hardest; feet for a life on your feet), and slow breathing last for body-care mode, a hard day or a very physical life. `recoveryPlan` (rest days and stretching-only days) adds tools first, heat or cold near the end (`recTherm`: cold first on a day off; heat and cold take turns on stretching days) and breathing last, and a stretching day trims stretches to stay within your minutes. Cold is never put in a day with lifting.
     - Guardrails: picking something cold in the swap sheet on a lifting day shows `coldGuard` (today.js): why, what to do today (heat if you have it), when it fits (`nextColdDay`), and the two choices. The Finish screen (`recAfter`) says what heat fits now and that the cold plunge waits. Hard cardio always comes after lifting (`withBlocks`, also for cardio saved in a workout), and after a heavy leg workout cardio skips running, jumping and burpees (`cardioPick(...,{legs})`, cue explains it).
     - Rest by kind of move (`restKind`, `REST_BASE` in coach.js): big lifts 90 s, other compounds 90, smaller moves 60, holds 45, the low ends of the study ranges so workouts keep their sets; the rest setting nudges all of them (60 is "Standard", 0 turns the timer off). Tests: `engine_rest_times.py`, `engine_recovery.py`, `engine_leg_cardio.py`, `workout_recovery_cards.py W H`, `workout_recovery_swap.py W H`.
   - Swapping a warm-up or cool-down move for a reason that sets it aside now keeps your pick: the slot is rebuilt, so the pick moves to the new slot (`doSwap`).
   - Done is green and stays: the end of a timed set holds a green Done (pill and the line all the way round), and every finished move keeps that green Done on its card (`TM_END` from `tmState`; shown during the celebration too, and the clock never writes over it: `endShown`). While a rest runs the pill shows the rest instead. The set tile says "Complete" (set a little smaller, but a number's height, so the tiles don't shrink). A finished warm-up or cool-down move no longer jumps to the next one; it stays with its Done until Next exercise or a swipe. Test: `tests/workout_done.py W H`.
   - The card sits 36px under the header (30px on short landscape), so the timer pill on its top edge always has a clear gap above it. Test: `tests/workout_pill_gap.py`.
   - Steps view in the workout card: the arrows and dots have their own row under the figure (`.fbox.stswipe` is a grid), and the step's words sit in the tip's three-line box (`stepCap`; `stepsStage(id,1)` leaves its own caption out). On a short landscape screen the arrows go either side of the figure and the words sit beside the card, above the button (`.cue.stc.dk`). Test: `tests/workout_steps.py`.
   - What's different about today's version of a move (added, swapped, changed, weight set to what you have) is a small badge on the title pill's corner, not a line of text: plus for added, arrows for swapped, a pencil for any change (`noteFor`, `NOTEIC`, `.xbg`; the side names get a white dot, `.xdt`). It sits outside the layout so the header never grows. Tapping the title of the move you're on reads the whole note as a toast, and the title's label carries it for screen readers. Test: `tests/workout_badges.py W H`.
   - Short landscape: every bottom button is two lines tall, since a long label ("Start the 30-second timer") wraps there.
   - Every card is the same shape, so nothing moves when you swipe: the tile row always keeps room for a set bar (`SXD0`, an unseen bar), the tip sits in a box three lines tall (`cueFit` steps the type down, not below 12px, for a tip that needs more), the move's phase ("Lower · 2 sec") has its own line under the figure, every title pill is the same height, and the line of muscles under the title is always one row (`subFit` leaves off muscles at the end that don't fit). Hyphenated words in names never split (`nwh`). Pill sizes are measured unscaled (`snug` divides by the pill's current scale), which fixed titles cached too narrow. Tests: `tests/workout_same_size.py W H` and `tests/workout_peek_match.py W H`.
   - Moving to another move puts its section colours on at once (`#ses.notr` switches transitions off for that render), so the card that slid in never flips back to the old section's colour; the header starts easing to the new section the moment a swipe or tap commits (`secTo`). Buttons in the session press in at once (`:active` scale) and use `touch-action: manipulation`.
   - The set editor (`qEditor`) is one row per number with a box for the part done lighter, a dashed box to add one, and Save. Changing a lighter part's weight moves its reps so the work stays the same. The sets list has Clear all (with Undo).
   - Hand-fixed sets are marked `fx:1` in the log. Each one is a miss for the engine: the goal is plans good enough that nobody needs to fix a set. Progression already steps down after short sets.
   - Two-sided timed sets pause 5 seconds in the middle to switch. Sounds are made in code (`SFX`, `sfx()` in core.js).
   - Tests: `tests/workout_flow.py W H`, `tests/workout_cut.py` and `tests/workout_names.py`.
6. Done: the science guardrails with recovery tools as cool-down options, and the first library batch (the recovery items). Next from the v2 library: strength and cardio moves in batches, each with a pose.
7. Done: disciplines and sports (v2 spec layer 2; data/v2 library.json `disciplines` and `sport_hobby_tags`). All of it is in src/app/disc.js.
   - Disciplines (`DISC`): strength, bodyweight and calisthenics, cardio, endurance, stretching and mobility, combat, swimming, yoga and Pilates, dance and barre, athletic power, and something else (named in `discO`). Each is Main focus, Sprinkle in or On demand (`DLV`). `live:1` ones change plans now; the others are saved and show "Moves coming later" until their moves are in the library.
   - Sports (`SPORT`): golf, pickleball, tennis, skiing, hiking, court sports, field sports, climbing (Playing or Paused, no season), cycling, paddling, gardening, and something else (`sportO`). Each is In season (with play days, Mon=0), Off season or Paused (`SEAS`). A sport only brings its own traits (`tr`, looked up in `TRAIT`), never moves that don't fit it. Traits with no moves yet (`traitLive` false: upper-back rotation, rotational power, landing, rotational core) are listed as coming later.
   - Profile: `S.prof.disc` {key: level}, `S.prof.sports` {key: {s, days}}, `discO`, `sportO`, cleaned in the save cleaner (core.js) and part of the RX cache key. `discOf(p)` gives the picks, or the old starting point's equivalent when nothing is picked (full: strength main and cardio sprinkled in; lift: strength; care: strength and mobility; stretch: mobility). With no picks, every plan is byte-for-byte what it was before this phase (checked against the last build for all four starting points, 4 lengths and 3 old sports answers).
   - The old "Other sports or hard activity" question is gone from setup and Profile. `sportLoad(p)` works it out from in-season play days (1-2 days some, 3+ lots); until someone picks sports, their old answer still counts, and the sheet asks them to pick their sports.
   - Setup: a new step 'train' after 'kind' ("What do you do, or want to try?"). Profile: the row "What you train" opens the same editor (`trainEd`, prefix su in setup, pd on Profile; handlers by regex in events.js; `trainTap`, `trainSave`). Strength can't be removed while the starting point lifts; it's Main focus or Sprinkle in. Cardio picks with cardio off show a note instead of silently doing nothing.
   - Engine:
     - RX (coach.js): cardio or endurance as a main focus: weekly cardio x1.5 (at least 45 min), and a session can give cardio 40% of its time (`R.cardio.sh`, cap 30 min). Combat main: x1.25 and 33%. Endurance main keeps cardio steady (no bursts). Strength sprinkled in: x1.25 and 10% more of each session for cardio. Cardio you turned off stays off. Each choice adds a line to the plan's reasons.
     - Calisthenics main: the move picker puts bodyweight moves first (`isBwMove`), so push-ups, pull-ups, dips and split squats lead whenever the gear allows.
     - Mobility main (not body-care mode, which already does this): one more mobility move in the warm-up, one more stretch, held 10 s longer. Sprinkled in: one more stretch. `blockMins` counts them, so workouts still fit your minutes.
     - Combat: main makes every other cardio shadow boxing; sprinkled in makes shadow boxing the burst move whenever bursts come up (`cardioPick`).
     - Sports in a workout (`genDay0`, auto.js): one move from a trait, rotating day to day, that fits the day's muscles and isn't a second move for a muscle already trained today. Sprinkled-in calisthenics joins the same rotation as the trait `calis`. A sport's warm-up move goes first in the warm-up, and its stretches score higher in the cool-down.
     - In season: the day before a play day, `sportGuard` lowers readiness for the sport's guard muscles to 0.3 (0.6 when you play 3+ days, or those muscles would never train), so moves that load them sit out and the rest of the week makes the sets up, with a reason line ("Golf tomorrow: today goes easy on your lower back and grip"). The play day and the day before also get extra stretches for those muscles (`sportCare`), on workout and rest days.
   - Tests: `tests/engine_disciplines.py` (two weeks of plans for each choice), `tests/setup_train.py` (setup step and Profile sheet at 4 sizes: taps, saving, nothing cut off).
   - Next for this layer: moves for the traits and disciplines that wait on them (swimming, yoga, dance, athletic power, rotation work), then On demand sessions you can start from Today.
8. Done: cycle and life stage (v2 spec 1.3). All of it is in src/app/stage.js. Names are `LSTAGE` and `lifeStage()` because body.js already has `STAGES` and `stageOf()` for progress stages: never reuse those names (a second `function stageOf` silently replaces the first).
   - Settings: `S.prof.cyc` (period check-ins), `stage` ('', preg, post, meno), `due`, `born`, `clear` (cleared for exercise after birth). Cleaned in core.js, part of the RX cache key (as `lifeStage(today)`). Profile row "Cycle and life stage" opens `openLifeStage`; the same editor (`lifeEd`, prefix pd or su, handlers by regex in events.js, dates through a 'change' listener on `data-lfo`) shows in the setup body step unless sex is Male (picking sex re-renders the step).
   - Period check-ins: no calendar and no cycle syncing (McNulty 2020: the phase makes a trivial difference). Turning them on adds "Period: low energy" and "Period: cramps" to "How's today going?" (`ROUGH.pe`, `ROUGH.pc` in change.js, `S.dayx[d].per` 'e' or 'c'), shown with the same explain-first card. Cramps: lighter like low energy, steady cardio only (`cardioPick`), and child's pose, knees to chest, cobra and figure-four score higher in the cool-down. Hidden while pregnant.
   - Pregnant (ACOG 804, Canadian guideline 2019): sauna, steam, hot bath, contrast and cold plunge leave every picker (`stageLim` joins `limFor`); cardio has no bursts; pelvic floor squeezes join cool-downs and rest days. From 20 weeks (or with no due date): moves on your back (`SUPINE`) or stomach (`PRONE`) and jumping (`JUMPS`) leave too, and weights hold (`stageHold` makes `presc` act as on a low-energy day). Workout days show "When to stop" with ACOG's warning signs (`PREG_STOP`).
   - After birth: until the person says they're cleared, workout days become "Gentle recovery" days (the stretching-day builder: walk, gentle stretches, pelvic floor; no inchworm, nothing on the stomach, no running or jumping). Once cleared, sets ramp from 60% at 6 weeks to 100% at 12 weeks (`ramp`, applied to dose and lifting time in `genDay0`), with no running or jumping before 12 weeks (Goom, Donnelly and Brockwell 2019). Pelvic floor work continues for the first year (2025 Canadian postpartum guideline: daily pelvic floor training). After a year the stage stops applying.
   - Perimenopause or menopause (LIFTMOR; Strong, Steady and Straight 2022): the traits `balance` and `thext` join the sport trait rotation (`stageTraits`), warm-ups start with jumping jacks unless low impact applies, and cardio puts walking and jogging before the bike and rower.
   - New item: `rec_pelvic_floor` (data_rec.js), drawn by the breathing card with its own words (`brw`).
   - Also fixed: the explain-first card matched moves by slot, so a move that changed slots showed as "left out" and "new today". `diffRows` now matches by the move when the slot moved.
   - Tests: `tests/engine_life_stage.py` (two weeks per stage against its rules), `tests/setup_life_stage.py` (sheet, period choices, warning row and setup section at 320 and 390). With no stage set, plans are byte-for-byte unchanged.
9. Done: Gemini's newer moves (src/data_next.js, notes in GEMINI_NOTES.md) are wired in, with the owner's answers to its five questions:
   - Counting: yoga, mobility and balance moves are `warm:1` (never counted). Jumps and landing drills carry `nc:1`: `addVol` and the saved-log totals skip them, so they never take lifting volume, and swaps for a counted move never offer them. Pilates and barre strength moves count normally. `pw:1` (jumps, landings, pogo hops, quick step-ups) makes `presc` return 5 to 8 crisp reps that never climb toward 15 or 20; a swap into one does the same (`swapItem`).
   - Knees: gentle kneeling stretches (cat-cow, thread the needle, the hands-and-knees twist, low lunge, half-kneeling chop) and warrior holds stay, and their `risk.knee` line becomes the cue when someone has a knee limit (`riskNote` in stage.js). Jumps, landings, snap-downs, pliés, deep lunges and quick step-ups join `LIMITS.knee`. For a sore lower back, hard landings, the Pilates hundred and loaded dumbbell twisting join `LIMITS.back`; band rotation, the shadow swing and gentle twists stay with their `risk.back` line as the cue.
   - Pregnancy: the three new moves on your back join `SUPINE`, the jumps join `JUMPS` (so they're also out after birth until 12 weeks), and the milder ones in `PREG_MOD` stay with their `risk.preg` line as the cue.
   - No medicine ball: rotational power stays on bodyweight, dumbbells and bands.
   - Disciplines: Yoga, Dance and barre, and Athletic power are live. Each is a trait in `TRAIT` with `d:1` (yoga, dance, athletic) and joins `traitList` at Main focus or Sprinkle in. A main focus gets its own move slot in every workout (plus its warm-up moves first and its stretches favored); sprinkled in shares the one rotating slot with sport traits. Athletic also puts quick feet and side shuffles first in cardio bursts. Upper-back rotation (golf), rotational power (tennis), landing (court sports) and rotational core (paddling) now have moves.
   - Newer moves stay out of everyone else's plans and swaps: `grpOn(k)` (disc.js) allows a data_next move only when one of its groups is part of the person's week (On demand counts for swaps). With nothing new picked, plans are byte-for-byte unchanged.
   - No poses yet: each move gets a timing-only `anim` stub (`np:1`, tAB/tBA for rep timing, stepU for steps) at the bottom of data_next.js, and `figSVG` draws `moveCard` (recov.js): the body map with its muscles lit, its group's icon, and what it works. `noPose(id)` decides; the workout screen and guide show Picture and Steps for these, like recovery items. Replace the stubs when the .glb character pipeline lands.
   - Research audit (GEMINI_NOTES.md section 4): pregnancy defaults are now worded as Spotter's cautious choices, not guideline rules; 12 weeks after birth is a floor for running and jumping, not a green light; menopause copy no longer calls walking bone work; the cold plunge "4 to 6 hours" window is gone (no study shows how long a gap is enough); a short cold shower no longer triggers the cold guard (`mild:1`; the research used immersion); sauna and breathing copy say only what's shown.
   - Tests: `tests/engine_next_moves.py` (which moves each pick brings, crisp reps, nothing uncounted counted, limits and pregnancy), `tests/workout_new_moves.py W H` (all 52 on the workout card and in the guide).
10. Done: a smoother session (Ethan's feedback, Dec 14).
   - Swap opens straight on the list of moves to use instead (`swapSheet` in today.js). Telling Spotter why is optional: "Tell Spotter what's wrong" under the list (act `swask`, `ui.sw.ask`) opens the old reasons (position, hurts, too hard or easy, don't like it, equipment).
   - Moves swapped out of a day are kept in its progress as `sw` (`noteSwap`, saved and cleaned in core.js) for the review.
   - The review after Finish (`rateCard`) is a list: every lift and cardio move done plus the ones swapped out ("Swapped out"), each with thumbs up (`wfav`, `S.pref.like`) and thumbs down (`wno`, `S.pref.no='dis'`), and one optional row "How hard was it?" (act `weff`, stored as `S.wfb[d]={r:0,why:['hard'|'easy']}` so `fbBias` still works). The old rating with its follow-up questions is gone.
   - A move logged on a day stays on that day even if it's set aside later (`itemsFor` drops the day's logged moves from the limit set). Before this, a thumbs down after a workout rewrote that day's moves.
   - The set just done (`setDone`) has Confirm beside its heading (act `sdok`): mid-move it closes the panel and the figure comes back with the rest still running; after a move's last set (since item 14) there's no panel: the next move comes up straight after the moment.
   - Timed moves run on their own: cardio intervals rest between rounds even with the rest timer off (their rest is part of the intervals), and a timed move with sets left and no rest counts its next set in by itself (`autoT` in `completeSet`).
   - Rests can pause (`R.paused`, act `rpause`): a rest before a timed set (which starts by itself) has Pause in place of −15s; paused, the buttons are Skip, Resume and +15s.
   - Tests: `tests/session_smooth.py W H`.
11. Done: data security (Dec 18). Saved data on the device has one reader and one writer, and nothing can save an empty state over it.
   - core.js: `readRaw(k)` reads, `saveLocal()` writes (persist and the Claude account sync both use it). `LOADERR` (saved data couldn't be opened) and `HOLDSAVE` (startup or a restore still checking) stop every write. `keepRescue`/`dropRescue` manage the copy kept safe in `KEY+':rescue'`; if the stored copy is gone but the safe copy is there, it loads from the safe copy.
   - Nothing is written while core.js loads. events.js `bootData()` re-reads data that failed, runs `migrateMode` and `freezePast` with saving held, and checks `loggedDays` (raw text vs what loaded): if the profile lost its done flag or at least half of 3+ logged days went missing, or anything throws, the lock goes on and the stored text is left exactly as it was. Only a clean load is saved, once, then the safe copy is dropped.
   - `restoreBackup` (views.js): cleans and migrates with saving held; a backup that fails is refused with a message and changes nothing. A good one lifts the lock and drops the safe copy before `persist()`, so it survives a reload. Undo writes back exactly what was stored before (text, safe copy, lock). The failure notice (`loadFailCard`) has Restore a backup beside Save it as a backup file.
   - `snapshot()` (Undo) includes `bonus` and `sore`.
   - Timed lengths go up to `TMAX` (3600 s, 60 minutes) everywhere: `mkItem`, `S.mods`, logs (`s`, `ps`), merged sets, and the `ed`, `covrep` and `qadj` steppers.
   - build.py asserts the load order (disc and stage before core, events last).
   - Tests: `tests/reload_keeps_data.py` (PASS/FAIL lines, then ALL problems).
12. Done: Batch 1, engine stability and safety (Dec 18). Tests: `tests/batch1_checks.py`.
   - Life stage: limits and traits follow the day (`limSet(d)`, `stageLim(p,d)`, `stageTraits(d)`, `traitList(d)`), so a plan for next week knows if you'll be past 20 weeks or 12 weeks after birth. Cleared after birth with no birth date: ramp 0.6. The postpartum ramp is applied once, to lifting time (sets are time-bound; applying it to the weekly dose changed nothing). Late pregnancy: plank and mountain climber cues (`LATE_CUE`); after birth, once cleared, core moves stay in with `POST_CORE`. Pelvic floor squeezes every workout day when pregnant or after birth, even with stretching off.
   - Pregnancy: `pregOn`, `eatLess`, `pregKcal` (stage.js). No deficit (what you burn, plus about 340 from 14 weeks and 450 from 28, Institute of Medicine DRIs), no fat-loss cardio boost or volume trim, no weight-loss projection, and the Finish screen (`recAfter`) goes through `limSet(d)` so no heat or cold.
   - Setup: `autoPreview` uses your life stage from that step; `finishSetup` runs `applyKind` before `buildPlan`.
   - Weights (auto.js): `guessW` works in total weight moved (`TOTW`), two legs to one at about 60% (`LOWC`, `uniLower`), 15% off a reference that went badly, snaps down, and returns `'bw'` when even the lightest pair is well over the guess on a `bwOk` move. New weighted moves start at the bottom of their range; one-leg lower lifts use 8 to 12 / 6 to 8; `pw` moves stay at 5 to 8 loaded or not. A short session at a weight where you still did the bottom of the range holds the weight instead of a big drop. `swapItem`/`newItem` work out the new move's weight (`moveWt`) instead of copying the old number; bodyweight on a `bwOk` move stays bodyweight in `fitGear`; `S.mods` allow `wt:'bw'` and `damp`.
   - Same-session fatigue (`damp` in today.js): reps two or more short (`rpick`), a hard rating (`effort`), or moving on with sets left takes the next unstarted lifts for the same main muscle down one owned weight (or 2 reps), once, with `dampNote` on the card.
   - Warm-ups: `maxSec` (jumping jacks 60); past it, marching in place plus a 30 to 45 second burst. Menopause warm-ups respect `exp==='new'`. New flags: `pw` on the push press and the chops and lifts, `nc` on the quick step-up.
   - The clock between moves (today.js `startRest`), since reworked by item 14: the countdown is only between sets of one move. After a move's last set it's a count-up (`R.up`, `R.st`), labelled Rested, with no Go and nothing starting by itself; if the next move shares a main muscle, it turns green (`tm-ready`) at that move's usual rest, held to 60 to 90 seconds (`R.mark`). Half a minute on (`UP_NEXT`) an untouched finished move gives way to the next. Picking another move during a countdown turns it into the count-up (`restToUp`). A set of reps has no start tap, so the count-up stops by itself (Dec 19): green Ready for `UP_READY` (5) seconds at the mark, or after `UP_SETUP` (60) seconds for a different muscle, then the clock clears instead of counting into the set.
   - Scheduling: `sportGuard` counts the play day too, and only rules out moves where the guarded muscles do the main work (`ready0` in genDay0). `autoMove` won't move a missed workout onto today if tomorrow trains most of the same main muscles (`dayMs`). `doSwap` locks the day first. Custom calendar rows use `wkcal`; Spotter Plan day rows keep `wkopen`. Skip this week no longer writes a lasting level. Deleting equipment clears it from `weekGear`, week templates and `gearTmp`.
   - Totals: two-sided holds log one side's seconds. `doneBefore`, `wkMus` and `musWeek` count today's logged sets plus the ones still to come; `musWeek` and `muscleWeek` skip `nc` moves. Equipment previews bump `GENV`. Custom `rebalancePlan` uses `RX()` (`top`, `topF`, `sess`). `blockMins` counts body care's extra mobility; strength sprinkled in only boosts cardio when cardio, endurance or combat is on; the heavy-leg cardio guard starts at 6 leg sets.
   - Time steppers: `tStep` (core.js) steps 5 s under a minute, 15 s to 5 minutes, a minute to 15, then 5 minutes, landing on whole marks; `tLen` shows them as minutes and seconds.
   - Food (`foodTargets`): activity from your days (`lifeOf`), training days (`trainDows`) and sport (`sportLoad`); protein 2.0 to 2.4 g per kg of lean mass; floors of 30 calories and 3 g of carbs per kg of lean mass.
   - Catalog: home and bodyweight presets have room to walk or run; barre moves take a chair, table or bench; the barre squat pulse is bodyweight; jump rope is intervals; seven per-side stretches say "Then the other side."; alternating landing drills lost `uni`; shoulder, wrist and knee limits gained the newer moves; hip flexor stretch has a knee padding note; the swap list leaves out jumping and jogging for low-impact cardio; `moveCard` muscles use heat colors; `recCard` gradients get a unique id.
   - Copy: no yoga "coming soon" style tile (yoga comes from what you train), the calisthenics text knows about pull-up bars, the library hides Add to a workout in Spotter's plan with no workouts of your own, and the weekly stretch total counts each stretch once (`wkStretch().tot`).
14. Done: workout flow states (Dec 19; revised the same day: yellow Ready, no session heat). Tests: `tests/flow_states.py [W H]`.
   - Three states, set on the session as `#ses[data-state]` by `renderSes` from `flowOf(it,d,p)` (today.js): `ready` (a move you haven't started: its card shows straight away with weight, reps and cues, and a pulsing yellow Ready bar at the top), `work` (a set under way: you tapped Ready, the rest before it ran out, or a timed set is running; `ui.work`), `rest` (the countdown between sets of the same move, with the set to adjust and effort to rate). Also `done` (a finished move you came back to) and `fin`.
   - The Ready bar is the card's top pill as a button (act `rdy`): yellow (#FFD23F) with a play mark, since it's still to do (green and a check mean done, Ethan's call). It lands once (`tm-pop`: pop, play mark drawing in, ring, sweep round the card; `ui.rdy`, `RDY_MS`) and then breathes slowly. Tapping it starts the set (a timed move starts its timer). Logging the set without tapping it works the same, straight into rest: never an extra tap.
   - Between moves: after a move's last set and its moment, the next move comes up at once (`goNext` in `completeSet`; nothing left: the finish card). No Next up panel and no auto-advance. If the next move shares a main muscle, the Ready bar counts up first ("Rested", `R.up`, `R.mark` 60 to 90 s) and turns into Ready at the mark; a different muscle is Ready straight away (no clock). Nothing ever starts by itself, and the count never runs into your set. The old `UP_NEXT`, `UP_SETUP`, `UP_READY` and `tm-ready` are gone.
   - Rest over (or skipped): straight back to work on the next set (`restDone0` sets `ui.work`; a timed set starts). With the rest timer off, a set of reps goes straight back to work.
   - Locked in at work: a steady warm glow around and under the card (`.sxh`) and rising from the bottom of the screen (`#ses::before`), the same all session (Ethan found a glow that built up through the workout tacky, so there's no session heat). Half strength in the warm-up, off in the cool-down, gone at rest. The glow has no edge line of its own (an inset ring sat beside the timer line instead of under it). Only opacity changes, so it stays smooth. At work the header, tabs, Swap and the view switch step back to half and the set's tiles sharpen.
   - Reduced motion: no landing or breathing on the Ready bar, the tones stay. Endless animations are left out of the session's open/close wait and the tap-to-skip on the start burst.
13. Later, maybe: a "describe what you want" box that reads plain text with a built-in word list (no paid AI) and turns it into the same settings the buttons change. Buttons stay the main way to use the app.
