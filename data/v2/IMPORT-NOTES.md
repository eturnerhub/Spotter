# v2 library: import notes

`library.json` is Gemini's 184-move library. `mapped.json` is Gemini's mapping of it onto Spotter: equipment keys, what each move needs, duplicates, muscles and tracking.
The mapping passed a script check against Spotter's own data:
- every move appears exactly once;
- every Spotter ID exists;
- every equipment and muscle key is valid;
- the counts match.

It breaks down as 42 the same as an existing move, 52 variants of one, and 90 new.

Fix these when importing, before any move goes in:
1. **Parallel bar dips** (`cal_dip`) were mapped to the pull-up bar. A pull-up bar can't do dips, so they need their own key: a dip station or parallel bars.
2. **Standing calf raise** (`str_standing_calf_raise`) mixes a machine with a step. Import it as the machine version (`machines`, load `stack`). Spotter's existing `standing_calf_raise` already covers the step version.
3. **Holds, yoga poses, balance work, stretches and recovery tools must not count as hard sets.** The mapping gives them muscle weights (Warrior I gets quads 1), and Spotter's engine counts every non-warm-up move toward weekly sets. Mark warm-up and cool-down items `warm:1`, cardio items `cardio:1`, and holds as not counting.
4. **Copy-paste muscle maps.** Combat, yoga, swimming and cardio moves reuse a few templates; for example, a dead hang lists the lower back at 0.85. Check each one when its move is added.
5. **Distance moves** (5 runs, 7 swims) wait until Spotter can log distance and pace.
6. **Thermal items** (ice bath, cold shower, contrast) carry the cold-after-lifting guardrail. They are cool-down options only on non-lifting days, or 4 to 6 hours away from lifting.
7. **Every new move needs a pose** in `fig3d.js`, except recovery tools, breathing and thermal items, which get a timer card instead of a 3D figure.
