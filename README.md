# Spotter

A workout coach in one web page. Tell it where you train and how much time you have, and it builds each workout and coaches you through every rep: warm-up, lifting, cardio and cool-down.

## Open it

`dist/index.html` is the whole app in one file. Open it in a browser and it runs with no server.

## Build it

```
python3 build.py        # src/ -> dist/index.html
python3 build_app.py    # dist/index.html -> app/ (the installable version, with an offline worker)
```

The source lives in `src/`: `src/app/*.js` is the app (joined in the order listed in `build.py`), `src/data*.js` holds the exercises, and `src/theme.css` the styles.

## Working on it

Read `GEMINI.md` first. It has the owner's rules, a map of every file, how the engine works, how to test, and what's next. The v2 plan is in `data/v2/`.

Tests are Python scripts in `tests/` that drive the built page with Playwright. Most take a screen size, for example `python3 tests/workout_flow.py 390 844`.
