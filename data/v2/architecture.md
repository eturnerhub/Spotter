# Spotter — Master Architecture, UX & Adaptation Spec (v2.0)

> **Purpose:** Blueprint for upgrading Spotter's onboarding, lifestyle/discipline engine, multi-location equipment loadouts, calendar intelligence, recovery toolkit, and evidence-based guardrails. Pairs directly with `spotter-master-library-v2.json`.
> **Design System Note:** Reuse Spotter's existing dark navy surfaces, soft periwinkle accents, green completion pills, and warm gold highlights throughout. Do not introduce conflicting themes.

---

## 1. Welcoming, Skippable Onboarding & Inclusive Profile

### 1.1 Starting Modes ("How Hands-On Should Spotter Be?")
Every new user starts with five unmistakable options plus a small **"Skip setup — start me on the Full Experience"** link:

1. **The Full Spotter Experience *(Default / Recommended)*:** *"Handle everything for me—warm-ups, workouts, cardio, and recovery. Just tell me what to do."*
2. **Workouts First:** *"Main training sessions plus a quick targeted warm-up. Skip extra cardio and long cool-downs."*
3. **Fitness + Body Care:** *"Balanced mix of workouts with extra focus on flexibility, mobility, and feeling good."*
4. **Stretching & Recovery Only:** *"No workouts—just daily mobility, stretching, and decompression to keep my body healthy."*
5. **Custom / Build My Own:** *"I know what I want—let me pick my exact training styles and session blocks."*

### 1.2 Inclusive Language Rule
- Never assume the user is a seasoned gym-goer OR a complete beginner.
- Discipline selection helper copy: *"Pick anything you currently do—or anything you'd like to try. Whether it's day one or year ten, you'll set your experience level and priorities next, so nothing will take over your routine."*
- Keep **Stretching, Mobility & Joint Care** clearly separate from **Yoga, Pilates & Mind-Body** so users wanting practical decompression aren't steered into yoga unless they want it.

### 1.3 Presentation vs. Biology (Science-Only, Zero Weirdness)
- **Biology Prompt *(Optional)*:** `Male` | `Female` | `Prefer Not to Say`
  - **If `Prefer Not to Say` is clicked:** Immediately open the **3D Body Type Selector** so the user picks whichever avatar build they prefer demonstrating exercises, while Spotter uses neutral height/weight nutrition baselines and auto-calibrates lifting loads after the first 2–3 logged sessions.
  - **All users** can still pick or customize their 3D avatar build independently of biology.
- **Where Biology Applies (Evidence-Backed Only — `SR-BIO-SEX`):**
  - *Never* water down relative strength/hypertrophy plans by gender.
  - Use optional biology strictly for: (1) safer Day-1 starting weights & smaller upper-body progression jumps where helpful, (2) slightly tighter default inter-set rest options for females (faster average neuromuscular recovery) that adapt to live logged sets, and (3) Body tab BMR/calorie & micronutrient notes (e.g., iron needs).
- **Opt-In Cycle & Life-Stage Toggles:**
  - **Menstrual Cycle:** Do *not* enforce rigid calendar "cycle-syncing" (weak scientific support). Provide an optional daily symptom check-in (`Low Energy / Cramps Today`) that scales session intensity using the Full-Transparency Rule below.
  - **Pregnancy / Postpartum / Menopause:** Dedicated evidence-based guardrails (e.g., pelvic-floor/core safety & skipping high-heat sauna during pregnancy; prioritizing bone-loading strength during menopause).

### 1.4 Habit-Learning Fallback
If a user skips setup or calendar sync, Spotter launches on smart defaults and adapts over time from completed sets, skipped blocks, frequent exercise swaps, and effort logs.

---

## 2. "Daily Life & Physical Demand" Slider (1–10, Smash Bros. Style)

Replaces work-only activity questions so it applies cleanly to stay-at-home parents, students, caregivers, retirees, unemployed users, desk workers, and tradespeople alike.

- **Interactive Visual Card:** Dragging 1 → 10 updates the Spotter character's scene, pose, and aura glow color live alongside a 1-line **"How Spotter Adapts"** preview:
  - **1–2 · Mostly Seated** *(Cool Blue `#7D9BFF`)* — Desk, studying, driving → adds posture & hip-flexor resets; full workout energy budget.
  - **3–4 · Lightly Moving** *(Soft Teal `#4FD1C5`)* — Errands, light chores, dog walks → standard warm-ups and balanced load.
  - **5–6 · Always on Your Feet** *(Warm Amber `#F6AD55`)* — Stay-at-home parenting, nursing, retail, caregiving → adds foot/calf/low-back relief; monitors standing leg fatigue.
  - **7–8 · Physically Demanding** *(Spotter Gold `#F5C242`)* — Active trades, heavy yard/house work, chasing multiple kids → trims redundant grip/low-back wear; boosts joint prep.
  - **9–10 · Heavy Daily Strain** *(Fiery Red-Orange `#F56565`)* — Construction, movers, 10–12 hr shifts → counts daily life as heavy physical work; protects spine/knees and leans into decompression.
- **Conditional Detail Chips *(appear only at 5+)*:** `On Feet All Day`, `Lifting Kids or Heavy Loads`, `Bending & Kneeling`, `Overhead Reaching`, `Hard Floors`, `Long Days / Broken Sleep`.
- **Reusable Daily Check-In:** Miniature version available on Today screen to flag an unexpectedly brutal day (e.g., a surprise 10-hour shift).

---

## 3. Three-Layer Routine Architecture

### Layer 1: 4 Toggleable Session Phases
1. **Prep & Warm-Up** *(dynamic mobility, activation, drills)*
2. **Main Session** *(core training — disabled in Stretching & Recovery Only mode)*
3. **Cardio / Finisher *(Optional)*** *(Zone 2, HIIT, core burnout, bag rounds)*
4. **Cool-Down & Recovery** *(stretching, foam roller, Theragun, sauna/ice bath, breathwork)*

### Layer 2: 10 Core Disciplines + Isolated Sport/Hobby Tags + "Other"
- **10 Core Disciplines:** Strength & Hypertrophy · Bodyweight & Calisthenics · Endurance & Distance · Cardio & Conditioning · Swimming & Aquatics · Combat & Martial Arts · Dance, Ballet & Barre · Yoga, Pilates & Mind-Body · Athletic Power & Agility · Stretching, Mobility & Joint Care · *(+ Other)*.
- **Isolated Sport & Hobby Tags:** Golf, Pickleball, Tennis, Skiing/Snowboarding, Hiking, Basketball, Soccer, Rock Climbing, Cycling, Surfing/Kayaking, Gardening/DIY, *(+ Other)*.
  - *Isolation Rule:* Selecting **Golf** pulls *only* golf-relevant traits (thoracic rotation, hip mobility, anti-rotation core) and **never** injects sprinting or unrelated athletic drills.
- **Priority Weighting:**
  - `Main Focus (~80%)` — drives the weekly schedule.
  - `Sprinkle In (~20%)` — woven into warm-ups or 1–2 accessory slots.
  - `On-Demand Only (0%)` — available anytime, never forced onto the schedule.
- **Season Toggle (for Sports/Hobbies):** `In-Season` *(manages fatigue around play days)* · `Off-Season` *(quietly builds foundation inside normal sessions; no post-game recovery prompts)* · `Paused` *(ignored)*.
- **"Other" Custom Activities:** Because custom hobbies vary widely in intensity day to day, provide a 1-tap `Light / Moderate / Heavy` effort check when logged so Spotter adapts accurately without guessing up front.

### Layer 3: Full Recovery & Cool-Down Toolkit
Filtered automatically by tools the user owns (or temporarily has access to):
- Static & PNF Stretching
- Soft Tissue & Percussion *(Foam Roller, Lacrosse/Massage Ball, Theragun / Percussion Gun)*
- Thermal & Contrast *(Ice Bath / Cold Plunge, Cold Shower, Dry/Infrared Sauna, Steam Room, Hot/Epsom Bath, Contrast Cycles)*
- Breathwork & Down-Regulation *(4–6/4–8 exhale breathing, Box breathing)*
- Active Recovery *(Easy flush walk, light spin, easy backstroke/pool flush)*

---

## 4. Multi-Location Equipment & Amenity Loadouts

Every loadout stores **Workout Gear**, **Recovery Tools**, and **Bonus Amenities** (Pool, Sauna, Steam Room, Ice Bath) + `Other`.

1. **Multiple Saved Loadouts:** Instant one-tap switching (e.g., *Mom's House*, *Dad's House*, *Home Gym*, *Work Gym*, *Park/Bodyweight*).
2. **Scheduled Loadouts:** Assign loadouts to specific weekdays or alternating weeks. **Weekly Scheduler Rule:** Automatically place heavy gym/machine sessions on full-equipment days and route bodyweight, mobility, or cardio sessions to lighter-gear days.
3. **Auto-Expiring Temporary Override:** For hotels, travel, or guest passes (e.g., *"Hotel Weekend — expires Sun"*). Never alters the user's permanent profile.
   - **Goal-First Upgrades:** Keeps today's muscle/goal targets (e.g., Lower Day, 12 sets) and upgrades exercises using the temporary gear (e.g., Leg Press & Seated Leg Curl for a lifter; Cable Glute Kickbacks & Woodchops for a Barre user).
   - **Opt-In Only for Unselected Disciplines:** Bonus amenities outside a user's chosen disciplines (e.g., hotel pool for a non-swimmer) appear as a lightweight dismissible chip (`Want to add a 15-min pool flush?`), never forced.
   - **Ask-Once Rule:** Once accepted or declined for a temporary loadout window, remember the preference until that override expires.

---

## 5. Optional Calendar Integration (Read-Only)

- **Supported Syncs:** Google Calendar / Outlook (read-only OAuth) + universal private `.ics` feed link (covers Apple Calendar / iCloud, Fantastical, etc.). Users choose which calendar(s) to connect; event notes/attendees are ignored.
- **4 Workout-Impacting Signals:**
  1. **Sports & Physical Hobbies** *(Golf, Ski, Hike, Pickup Game)* → reduces overlapping fatigue the day before, shifts volume, offers pre-game warm-up & post-game recovery.
  2. **Races & Tournaments** *(5K, Marathon, Competition)* → tapers volume race week + post-event recovery.
  3. **Time Crunch** *(Packed meetings/dinner)* → offers Express 20–25 min workout or shifts full workout to an open day.
  4. **Travel & Flights** → prompts one-tap Hotel/Bodyweight temporary loadout + post-flight mobility reset.

---

## 6. Non-Negotiable UX & Science Guardrails

### 6.1 Full-Transparency Adjustment Rule (Applies to EVERY Suggested Change)
Whenever Spotter proposes altering a workout (calendar event, rough 10-hour shift, cycle symptoms, time crunch, or temporary loadout), the card **MUST explicitly show**:
1. **What is changing today and why**
2. **Where any lighter or moved exercises/sets are going** so the user sees they still hit **100% of their weekly goals**
3. **Clear actions:** `[Apply Adjustment]` and `[Keep Original]`

> **Copy Template:** *"Tee time tomorrow at 8 AM. Today's heavy rows and deadlifts switch to chest-supported rows + hip/thoracic mobility so your back swings fresh. Your heavy pull sets move to Friday—you'll still hit 100% of your weekly back volume."*

### 6.2 Automated Exercise Science Guardrails
- **Ice Bath / Cold Plunge (`SR-REC-CWI`):** Never auto-recommend immediately after hypertrophy lifting; warn that post-lift cold plunges can blunt muscle growth and recommend sauna/stretching today, saving cold plunge for rest, running, or combat days (>=4–6h from lifting).
- **Sauna & Steam (`SR-REC-HEAT`):** Safe and encouraged post-lifting (with hydration cue); disable high-heat prompts if `Pregnancy` toggle is active.
- **Concurrent Training (`SR-PLY-CON`):** Keep heavy strength/plyos *before* fatiguing cardio (or separate by 6–24h); favor cycling/swimming over running when leg fatigue is high.
- **Lifting Defaults (`SR-HYP-*`):** 10–20 hard sets/muscle/week (6–10 novice), 1–3 RIR compounds / 0–1 RIR safe isolations, 90–180s compound rest / 60–90s isolation rest, deep stretched ROM cues.
- **Endurance (`SR-RUN-POL`, `SR-RUN-STR`):** ~80% easy conversational / ~20% hard threshold or VO2 max + 1–2x/wk heavy lower strength.

---

## 7. Bonus UI Polish Note: Rest Timer Blur Overlay
*(From active workout screen review)*
- Instead of collapsing the 3D viewer into a narrow side strip while leaving `Set 2 done` clickable, render the rest timer as a **full-screen blurred overlay** over the dimmed active workout view (locking accidental taps).
- Center the existing periwinkle progress ring with `Next: set X of Y · reps · weight` and `-15s / Skip rest / +15s`.
- Tuck `Reps, set 1` into a compact bottom pill (`Logged: 13 reps · Edit`) that expands only on tap.
- Shift ring glow to Spotter's warm gold with a subtle pulse in the final 5–10 seconds, then smoothly lift the blur at `0:00`.

---

## 8. Ready-to-Use Prompt for Claude

> Copy/paste this to Claude alongside `spotter-master-architecture-v2.md` and `spotter-master-library-v2.json`:
>
> *"Review `spotter-master-architecture-v2.md` and `spotter-master-library-v2.json`. First, inspect Spotter's current data schema, onboarding flow, and equipment loadout logic, and give me a concise implementation plan before editing files. Let's roll this out in clean phases so we don't break existing features: (1) upgrade the exercise/recovery data model & equipment/amenity loadouts (including saved, scheduled, and temporary overrides), (2) build the new skippable onboarding with the 5 starting modes, optional biology + Prefer-Not-To-Say 3D body selector, and 1–10 Daily Life & Physical Demand slider, (3) implement the Full-Transparency adjustment cards and science guardrails, and (4) wire optional read-only calendar sync (Google/ICS). Keep Spotter's existing dark navy, periwinkle, and gold styling intact."*
