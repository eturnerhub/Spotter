# Notes on `src/data_next.js` and Research Audit

Branch: `gemini`. Reviewed and merged by Claude; see "Resolved" at the end and item 9 in GEMINI.md.

---

## 1. What I added (`src/data_next.js`)

I wrote **52 beginner-friendly exercises** across the six "Moves coming later" groups, using bodyweight or common home gear (dumbbells, a sturdy chair or table/counter, a low step or stair, resistance bands) and matching the fields and calm coaching voice of `src/data.js` and `src/data_rec.js`. 3D poses (`anim`) were skipped as requested.

| Group | Target in `src/app/disc.js` | Count | IDs |
|---|---|---:|---|
| Yoga and Pilates | `DISC.yoga` | 10 | `yog_cat_cow`, `yog_downward_dog`, `yog_warrior_1`, `yog_warrior_2`, `yog_tree_pose`, `yog_supine_twist`, `yog_low_lunge`, `pil_side_lying_leg`, `pil_hundred`, `pil_heel_slides` |
| Dance, ballet and barre | `DISC.dance` | 9 | `bal_barre_plie`, `bal_barre_squat_pulse`, `bal_releve_pointe_prep`, `bal_tendu_degage`, `bal_rond_de_jambe`, `bal_arabesque_lift`, `bal_turnout_clamshell`, `bal_center_balance`, `bal_foot_doming` |
| Athletic power and agility | `DISC.athletic` | 9 | `ply_squat_jump`, `ply_broad_jump`, `ply_lateral_skater`, `ply_box_jump`, `ath_pogo_hop`, `ath_lateral_shuffle`, `ath_fast_feet`, `ath_explosive_step_up`, `ath_db_push_press` |
| Upper-back rotation (golf) | `TRAIT.trot` | 8 | `mob_thoracic_open_book`, `mob_golf_hip_tspine`, `mob_worlds_greatest`, `rot_thread_the_needle`, `rot_quadruped_twist`, `rot_seated_chair_twist`, `rot_wall_open_book`, `rot_band_archer` |
| Rotational power (tennis) | `TRAIT.rotpow` (also fits `rotcore`) | 8 | `rot_shadow_swing`, `rot_step_pivot_drive`, `rot_db_chop`, `rot_db_lift`, `rot_half_kneel_chop`, `rot_band_chop`, `rot_band_lift`, `rot_band_punch` |
| Landing softly (court sports) | `TRAIT.landing` | 8 | `lnd_snap_down`, `lnd_single_leg_snap`, `lnd_step_off_stick`, `lnd_mini_jump_stick`, `lnd_broad_hop_stick`, `lnd_lateral_hop_stick`, `lnd_single_leg_hop_stick`, `lnd_quarter_turn_stick` |

### File structure in `src/data_next.js`

- **`EX_NEXT`**: All 52 exercises in Spotter's exact `EX` schema (`name`, `cat`, `ph`, `warm`, `cardio`, `lo`, `kind`, `eq`, `uni`, `type`, `def`, `m`, `hm`, `wk`, `tempo`, `setup`, `cues`, `feel`, `avoid`, `why`, `steps`), plus an inline `risk` object (`knee`, `back`, `preg`) on every move that has a caution. Where an exercise corresponds to `data/v2/library.json`, I kept its v2 library ID.
- **`NEED_NEXT`**: Equipment definitions in Spotter's exact `NEED` format, using only existing keys from `EQUIP` in `src/app/core.js` (`db`, `bench`, `chair`, `step`, `bands`, `table`).
- **`GROUPS_NEXT`**: Suggested `warm` / `lift` / `cardio` / `cool` lists per group so wiring into `src/app/disc.js` is straightforward.
- **`RISK_NEXT`**: Aggregated ID arrays (`knee`, `back`, `supine`, `jumps`, `pregModify`) to make merging into `LIMITS` (`src/app/core.js`) and `SUPINE` / `JUMPS` (`src/app/stage.js`) easy.
- **Safe auto-merge footer**: `if(typeof EX!=='undefined') Object.assign(EX, EX_NEXT)` (and same for `NEED_MORE`), so the file validates standalone now and plugs straight into `build.py` later.

### Automated checks run on `src/data_next.js`

Verified by script against `src/data.js`, `src/data_more.js`, `src/data_flow.js`, `src/data_rec.js`, and `src/app/core.js`:
- Zero ID collisions with the 123 existing exercises.
- Every `m` and `hm` key exists in `MUSCLES`; every non-`warm` move has at least one primary muscle (`1`) so `worksTxt()` and `bestAlt()` work; every `warm:1` move has `m:{}`, `ph`, `hm`, and `wk`.
- Every `NEED_NEXT` key exists in `EQUIP`.
- Zero URLs or HTML links anywhere in `src/data_next.js`.
- Per-move `risk` flags match `RISK_NEXT` 1-to-1.

---

## 2. Things I wasn't sure about

1. **Which moves should count toward weekly muscle sets (`warm:1` vs `m:{...}`):**
   Following `data/v2/IMPORT-NOTES.md` (#3), I marked all yoga poses, balance holds, barre foot/hip prep moves, upper-back rotation drills, and zero-jump snap-downs as `warm:1` with `m:{}` so they never inflate weekly lifting set totals. I left active Pilates core/glute moves (`pil_side_lying_leg`, `pil_hundred`, `pil_heel_slides`), barre strength work (`bal_barre_plie`, `bal_barre_squat_pulse`, `bal_releve_pointe_prep`, `bal_arabesque_lift`, `bal_turnout_clamshell`), plyometrics, loaded rotational moves, and jump-and-stick landings as normal scored moves (`m:{...}`). You may want landing drills (`lnd_*`) or plyometrics (`ply_*`) treated differently so they don't eat into hypertrophy quad/glute set targets.
2. **Rep progression on jumps and landing drills:**
   Power and landing drills (`ply_*`, `lnd_*`) should stay at low, crisp reps (5 to 8) rather than progressing up to 15–20 reps like bodyweight strength moves. When wiring these into `auto.js`, `presc()` may need a rep ceiling or fixed-rep flag for explosive/landing moves.
3. **Equipment workarounds (no `medball`, no `barre`, no mixed band/cable `load`):**
   - `EQUIP` does not have a ballet barre, so I followed `data/v2/mapped.json` and used `need:[['chair','table']]`.
   - `EQUIP` does not have a medicine ball, so tennis rotational power uses bodyweight, light dumbbells (`load:'db', bwOk:1`), and resistance bands (`need:[['bands']]`) instead of med-ball slams/throws.
   - I noticed `avail()` in `src/app/core.js` returns `'stack'` whenever `LADDER[n.load]` is set, even if the user only matched `bands` in `need:[['bands','cable']]`. To avoid prescribing cable stack weights to band-only users, I kept band moves purely `eq:'band'` with `need:[['bands']]` (matching `data_more.js`).
4. **Hard exclusions vs. "modify" risk flags:**
   `LIMITS` in `core.js` completely excludes listed moves. Several moves in `data_next.js` have mild or modifiable risks rather than hard contraindications—for example, `yog_cat_cow` and `rot_thread_the_needle` only bother knees because of kneeling on a hard floor (easily fixed with a folded towel), and `rot_band_chop` is fine in pregnancy if slowed down. I flagged all of them in `risk` so nothing is missed, and split pregnancy flags in `RISK_NEXT` into `supine`, `jumps`, and `pregModify` so you can decide which ones are hard-excluded vs. shown with a cue.
5. **Band anchors at home:**
   `rot_band_chop`, `rot_band_lift`, and `rot_band_punch` assume anchoring a band to a closed door, doorknob, or sturdy post. That's standard home-band setup, though worth checking whether you want a dedicated note or gear check for anchored vs. free bands.
6. **Overlap with `TRAIT.rotcore` (paddling):**
   Five of the tennis rotational moves (`rot_db_chop`, `rot_db_lift`, `rot_half_kneel_chop`, `rot_band_chop`, `rot_band_lift`) also fit `TRAIT.rotcore` ("Rotational core" for paddling/surfing/kayaking) if you want to unlock that trait at the same time.

---

## 3. Questions for you

1. **Scoring for Yoga/Pilates, Barre, and Landing drills:** Should Pilates core/glute moves and landing drills count toward weekly muscle sets, or would you prefer a flag (or `warm:1`) so only strength-hypertrophy moves count toward `autoTargets()`?
2. **Kneeling moves under `LIMITS.knee`:** Do you want kneeling mobility moves (`yog_cat_cow`, `rot_thread_the_needle`, `rot_quadruped_twist`, `yog_low_lunge`) hard-excluded when someone marks a bad knee, or kept with a "pad your knees" cue?
3. **Pregnancy flags beyond `SUPINE` / `PRONE` / `JUMPS`:** Do you want `pregModify` items (like `yog_downward_dog` inversion, `mob_worlds_greatest` deep closed twist, and fast rotational chops) hard-excluded from 20 weeks, or allowed with a gentle-pace / modification note?
4. **Medicine ball gear:** Do you plan to add `medball` to `EQUIP` later, or should rotational power stay centered on bands, dumbbells, and cables?
5. **Discipline-only sessions (`DISC.yoga`, `DISC.dance`, `DISC.athletic`):** When you wire these in, do you want them to work mainly as sprinkled-in slots and warm-ups/cool-downs first, or full dedicated Yoga / Barre / Athletic sessions right away? (Dedicated sessions may want a few more upper-body/core barre moves and a Sun Salutation flow.)

---

## 4. Research Audit: `src/app/stage.js`, `src/app/disc.js`, and `src/data_rec.js`

I read every reason, cue, avoid, and safety line across all three files. Overall the tone is remarkably grounded and avoids most fitness myths. Below are the specific places where a line or rule claims more than (or goes beyond) what the current research supports, along with sources.

### `src/app/stage.js`

1. **Blanket removal of supine moves from 20 weeks** (lines 5–6, 14, 20, 29, 38–39)
   - *Current line:* `"From 20 weeks, moves done lying on your back or stomach are swapped..."` (comment cites ACOG 804 and the 2019 Canadian guideline).
   - *Where it overclaims:* ACOG Committee Opinion No. 804 advises avoiding *prolonged* supine positions after ~20 weeks because of potential aortocaval compression, **but** the 2019 Canadian Guideline explicitly reviewed the literature and concluded there is **not enough evidence to ban supine exercise across the board**—instead, it recommends modifying supine positions *only* if a person feels lightheaded, nauseous, or unwell. Recent acute lab data also observed no fetal distress during brief supine bench-press sets. Keeping a cautious swap in an app is reasonable, but framing it as a universal rule from the 2019 Canadian guideline overstates what that guideline says.
   - *Sources:*
     - Mottola MF, Davenport MH, Ruchat SM, et al. *2019 Canadian guideline for physical activity throughout pregnancy.* **Br J Sports Med.** 2018;52(21):1339–1346 (Recommendation 6).
     - American College of Obstetricians and Gynecologists (ACOG). *Physical Activity and Exercise During Pregnancy and the Postpartum Period: ACOG Committee Opinion No. 804.* **Obstet Gynecol.** 2020;135(4):e178–e188.
     - Moolyk AN, Wilson MK, Matenchuk BA, et al. *Maternal and fetal responses to acute high-intensity resistance exercise during pregnancy.* **Br J Sports Med.** 2025;59(3):159–166.

2. **Blanket "no jumping" and "weights stay where they are" from 20 weeks** (lines 5–6, 29, 35, 38–39)
   - *Current line:* `"...there is no jumping, and weights stay where they are."`
   - *Where it overclaims:* Neither ACOG 804 nor the 2019 Canadian Guideline bans jumping at 20 weeks or requires freezing weights for uncomplicated pregnancies. ACOG 804 restricts contact sports and high-fall-risk/abdominal-trauma activities, while stating that previously active women can generally continue accustomed activities if comfortable and symptom-free. Observational and acute physiological studies of heavy prenatal resistance training found typical perinatal and pelvic-floor outcomes without acute fetal distress. Holding weights steady and skipping jumps are sensible conservative app defaults, but shouldn't be attributed to ACOG 804 / Canadian 2019 as medical prohibitions.
   - *Sources:*
     - ACOG Committee Opinion No. 804 (2020), *Obstet Gynecol* 135(4):e178–e188.
     - Prevett C, Kimber ML, Forner L, De Vivo M, Davenport MH. *Impact of heavy resistance training on pregnancy and postpartum health outcomes.* **Int Urogynecol J.** 2023;34:405–411.
     - Moolyk AN et al. (2025), *Br J Sports Med* 59(3):159–166.

3. **Cardio strictly limited to a talk-through pace during pregnancy** (lines 5, 38)
   - *Current line:* `"Cardio stays at a pace you can talk through."`
   - *Where it overclaims:* Talk-test (moderate) intensity is the primary recommendation for most pregnant people, but both ACOG 804 and the 2019 Canadian Guideline note that individuals who habitually did vigorous aerobic exercise before pregnancy can safely continue vigorous training in uncomplicated pregnancies (the Canadian guideline mainly flags limited evidence above 90% HRmax). Framing talk-through pace as Spotter's cautious default rather than a universal necessity would be more accurate.
   - *Sources:* ACOG Committee Opinion No. 804 (2020); Mottola MF et al. (2018), *Br J Sports Med* 52:1339–1346.

4. **Cold plunges and warm baths grouped under pregnancy heat/cold bans** (lines 5, 16, 29, 38)
   - *Current line:* `"No saunas, steam rooms, hot baths or cold plunges"`
   - *Where it overclaims:*
     - **Cold plunges:** Neither ACOG 804 nor the 2019 Canadian Guideline lists cold-water immersion as a proven pregnancy contraindication; avoiding it is a precautionary choice due to lack of safety trials and acute cold-shock/blood-pressure spikes, not an established guideline rule.
     - **Warm/hot baths (`rec_hot_bath`):** `data_rec.js` describes `rec_hot_bath` as a "Warm bath" ("warm not scalding"), while `stage.js` excludes it as "hot baths." While ACOG cautions against high heat/hot tubs (especially in the first trimester), a systematic review found that sitting in a 40°C (104°F) hot bath or 70°C dry sauna for up to 20 minutes did not push maternal core temperature to the 39.0°C teratogenic threshold. Excluding saunas/steam/hot tubs is still the standard conservative obstetric stance, though calling a warm bath unsafe goes slightly past the thermal evidence.
   - *Sources:*
     - Ravanelli N, Casasola W, English T, Edwards KM, Jay O. *Heat stress and fetal risk: environmental limits for exercise and passive heat stress during pregnancy.* **Br J Sports Med.** 2019;53(13):799–805.
     - ACOG Committee Opinion No. 804 (2020).

5. **Hard 12-week cutoff for postpartum running/jumping and fixed 6–12 week set ramp** (lines 8–9, 24, 30, 41, 62)
   - *Current line:* `"Workouts build back to your usual sets by 12 weeks after birth... No running or jumping until then."` (comment cites Goom, Donnelly and Brockwell 2019).
   - *Where it overclaims:* Goom, Donnelly & Brockwell (2019) is an expert-consensus clinical guidance document (not an RCT) proposing returning to running at **3–6 months** *only after passing individual pelvic-floor, strength, and load-tolerance screens*—not a universal 12-week switch where running becomes safe automatically. The newer **2025 Canadian Postpartum Guideline** likewise emphasizes gradual, symptom-guided progression rather than a rigid 12-week ban, and notes many individuals need longer than 12 weeks before high-impact exercise. The 60%→100% ramp from weeks 6 to 12 is also a reasonable app heuristic rather than an evidence-derived curve. (Your line asking about leaking/heaviness/pain after 12 weeks is great and partly mitigates this—adding that 12 weeks is a *minimum* check-in rather than an automatic green light would make it even sharper.)
   - *Sources:*
     - Goom T, Donnelly G, Brockwell E. *Returning to running postnatal – guidelines for medical, health and fitness professionals managing this population.* Clinical consensus guideline, March 2019.
     - Davenport MH, Ruchat SM, Jaramillo Garcia A, et al. *2025 Canadian guideline for physical activity, sedentary behaviour and sleep throughout the first year postpartum.* **Br J Sports Med.** 2025;59(8):515–526.

6. **Menopause "Strong bones": prioritizing walking ("cardio on your feet") and mild warm-up impact** (lines 10–11, 43, 63)
   - *Current line:* `"Lifting heavy enough that the last reps are hard, a balance move and an upper-back move in your workouts, a little impact in warm-ups, and cardio on your feet."` (comment cites LIFTMOR and *Strong, Steady and Straight* 2022).
   - *Where it overclaims:*
     - Putting **"cardio on your feet"** (which routes to brisk walking or easy jogging) under **"Strong bones"** implies walking meaningfully builds bone density. Meta-analyses cited by *Strong, Steady and Straight* show that **walking alone has no significant effect on lumbar spine BMD** and only a small, inconsistent effect at the femoral neck.
     - LIFTMOR achieved bone gains with supervised high-intensity resistance training (5×5 at >80–85% 1RM) plus high-impact drop landings, and *Strong, Steady and Straight* recommends progressive heavy resistance training (8–12 RM) paired with ~50 moderate-to-high impacts per session (e.g., multidirectional hops, jumps, heel drops). A 60-second jumping-jack warm-up is a gentle start, not the full LIFTMOR impact dose—softening the claim to say heavy lifting and impact *support* bone strength (and clarifying that lifting + impact do the bone work, while walking is for general fitness) would fit the research tightly.
   - *Sources:*
     - Brooke-Wavell K, Skelton DA, Barker KL, et al. *Strong, steady and straight: UK consensus statement on physical activity and exercise for osteoporosis.* **Br J Sports Med.** 2022;56(15):837–846.
     - Martyn-St James M, Carroll S. *Meta-analysis of walking for preservation of bone mineral density in postmenopausal women.* **Bone.** 2008;43(3):521–531.
     - Watson SL, Weeks BK, Weis LJ, Harding AT, Horan SA, Beck BR. *High-intensity resistance and impact training improves bone mineral density and physical function in postmenopausal women with osteopenia and osteoporosis: the LIFTMOR randomized controlled trial.* **J Bone Miner Res.** 2018;33(2):211–220.

### `src/app/disc.js`

`src/app/disc.js` is very clean and makes almost no overstatements. Two small caveats worth noting:

7. **Extra stretches the day before and day of play** (lines 93–96)
   - *Current line:* `"${S0.n} today/tomorrow: extra stretches for ${S0.gn}."`
   - *Nuance:* The copy smartly avoids claiming that stretching prevents injury or removes soreness. Just keep in mind that systematic reviews show post-exercise static stretching does **not** meaningfully speed up strength recovery or reduce delayed-onset muscle soreness (DOMS) compared with passive rest, and prolonged static stretching (>60 s per muscle) right *before* explosive play can briefly reduce peak force/power. Keeping those stretches in cool-downs / post-play (not right before tee-off or a match) keeps the feature safe and honest.
   - *Sources:*
     - Afonso J, Clemente FM, Nakamura FY, et al. *The effectiveness of post-exercise stretching in short-term and delayed recovery of strength, range of motion and delayed onset muscle soreness: a systematic review and meta-analysis of randomized controlled trials.* **Front Physiol.** 2021;12:677581.
     - Behm DG, Blazevich AJ, Kay AD, McHugh M. *Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals: a systematic review.* **Appl Physiol Nutr Metab.** 2016;41(1):1–11.

8. **One-day-before muscle guard (`sportGuard`)** (lines 5–6, 84–91)
   - *Current line:* `"today goes easy on [muscles], so you play fresh."`
   - *Nuance:* Backing off 24 hours before play definitely helps compared with training those muscles hard the day before, though neuromuscular fatigue and soreness after heavy eccentric lifting (e.g., deadlifts, lunges, heavy squats) commonly last **48–72 hours**, not just 24 hours. Not an overclaim if treated as "fresher than otherwise," just worth remembering for future scheduling tweaks.

### `src/data_rec.js`

9. **The "4 to 6 hours away from lifting" window for cold plunges and contrast** (lines 117, 130)
   - *Current line:* `"Keep it 4 to 6 hours away from lifting, because cold right after lifting can blunt muscle growth."`
   - *Where it overclaims:* The core warning—that cold-water immersion (CWI, typically 10–15°C for 10–20 min) immediately after lifting can modestly blunt muscle hypertrophy—**is** supported by meta-analysis (small effect size). **However, the "4 to 6 hours" spacing cutoff is not proven by human trials.** Muscle protein synthesis and satellite-cell signaling stay elevated for 24–48 hours post-lift, and Fuchs et al. (2020) found CWI impaired myofibrillar protein synthesis across the entire 5-hour post-exercise window they measured; no RCT has shown that waiting 4–6 hours eliminates the blunting. Saying `"Save it for rest days or hours away from lifting"` (without presenting 4–6 hours as a known safe cutoff) is better supported.
   - *Sources:*
     - Piñero A, Burke R, Augustin F, et al. *Throwing cold water on muscle growth: a systematic review with meta-analysis of the effects of postexercise cold water immersion on resistance training-induced hypertrophy.* **Eur J Sport Sci.** 2024;24(2):177–189.
     - Roberts LA, Raastad T, Markworth JF, et al. *Post-exercise cold water immersion attenuates acute anabolic signalling and long-term adaptations in muscle to strength training.* **J Physiol.** 2015;593(18):4285–4301.
     - Fuchs CJ, Kouw IWK, Churchward-Venne TA, et al. *Postexercise cooling impairs muscle protein synthesis rates in recreational athletes.* **J Physiol.** 2020;598(4):755–772.

10. **Cold shower finish (`rec_cold_shower`) flagged as blunting muscle growth after lifting** (lines 119, 123–124)
    - *Current line:* `avoid: ['Right after lifting: save it for cardio or rest days.']` / `why: 'A milder way to get the effect of cold water. Best on cardio or rest days.'`
    - *Where it overclaims:* Every hypertrophy-blunting trial in Piñero et al. (2024) used cold-water **immersion** (submerging limbs/body for 10–20 min at ~8–15°C), which substantially lowers deep intramuscular temperature and blood flow. No controlled human study has shown that a 1–3 minute cold shower blunts muscle growth.
    - *Source:* Piñero A et al. (2024), *Eur J Sport Sci* 24(2):177–189; Roberts LA et al. (2015), *J Physiol* 593(18):4285–4301.

11. **Hot and cold contrast (`rec_contrast_cycle`) stated to blunt muscle growth & "4 to 6 hours"** (lines 126, 130–131)
    - *Current line:* `"Keep it away from lifting, because cold right after can blunt muscle growth."` / `"keep it 4 to 6 hours away."`
    - *Where it overclaims:* Direct long-term hypertrophy trials on sauna + brief (3-minute) cold contrast cycles do not exist; this is extrapolated from 10–20 minute standalone CWI studies. Calling it a precaution (`"may get in the way of muscle growth"`) is more accurate than stating it as proven.
    - *Source:* Piñero A et al. (2024), *Eur J Sport Sci* 24(2):177–189.

12. **Sauna & steam room (`rec_sauna`, `rec_steam_room`) stated definitively not to interfere with muscle growth** (lines 96, 103)
    - *Current line:* `"Safe right after lifting and good for relaxing tired muscles. Unlike a cold plunge, it doesn't get in the way of muscle growth."`
    - *Where it overclaims:* Emerging trials are encouraging—e.g., repeated post-exercise *infrared* sauna (10 min at 50°C) did not impair hypertrophy in a controlled trial—but long-term hypertrophy RCTs on traditional high-heat dry saunas (80–100°C) or steam rooms immediately after heavy lifting are still very limited, and immediate post-workout heat adds cardiovascular/dehydration stress if someone is already depleted. Phrasing like `"So far, heat doesn't appear to get in the way of muscle growth the way cold plunges can"` matches the strength of the evidence better.
    - *Sources:*
      - Ahokas EK, Hanstock HG, Kyröläinen H, Ihalainen JK. *Effects of repeated use of post-exercise infrared sauna on neuromuscular performance and muscle hypertrophy.* **Front Sports Act Living.** 2025;7:1462901.
      - *Effects of post-exercise heat exposure on acute recovery and training-induced performance adaptations: a systematic review.* **PMC12488549**, 2025.

13. **Long-exhale breathing (`rec_breath_downreg`): "so recovery starts sooner"** (line 138)
    - *Current line:* `"Long breaths out slow your heart down, so recovery starts sooner."`
    - *Where it overclaims:* Slow, extended-exhale breathing reliably boosts parasympathetic/vagal activity (HRV) and helps heart rate come down faster acutely after exercise. However, linking that directly to **"recovery starts sooner"** implies faster *muscular or next-day training recovery*, which is not clearly established in controlled trials. `"Long breaths out slow your heart down and help your nervous system settle"` stays strictly inside what the research supports.
    - *Sources:*
      - Laborde S, Allen MS, Borges U, et al. *Effects of voluntary slow breathing on heart rate and heart rate variability: a systematic review and a meta-analysis.* **Neurosci Biobehav Rev.** 2022;138:104711.
      - *Post-exercise controlled breathing enhances cardiovascular autonomic recovery.* **Medicina.** 2026;62(2):318 (PMC12943789).

### Claims that already hold up well (no change needed)

- **No cycle-syncing calendar (`stage.js` lines 2–3, 54):** Well-supported by McNulty KL et al. (2020), *Sports Med* 50:1813–1827 (trivial average cycle-phase effect on exercise performance).
- **Pregnancy warning signs (`stage.js` `PREG_STOP`, line 46):** Matches ACOG Committee Opinion No. 804 (2020) warning signs closely.
- **Daily pelvic floor squeezes (`data_rec.js` `rec_pelvic_floor`, line 153):** Strongly supported by Woodley SJ et al. (2020), *Cochrane Database Syst Rev* CD007471, and both the 2019 Canadian Pregnancy Guideline and 2025 Canadian Postpartum Guideline.
- **Warm bath 1–2 hours before bed for sleep (`data_rec.js` `rec_hot_bath`, lines 108, 110):** Supported by Haghayegh S et al. (2019), *Sleep Med Rev* 46:124–135 (warm bathing 1–2 h before bed shortened sleep-onset latency).
- **Foam rolling & massage gun copy (`data_rec.js` lines 13–90):** Restrained ("loosen", "ease tension") and avoids unsupported fascia-release or lactic-acid claims, matching Wiewelhove T et al. (2019), *Front Physiol* 10:376.

---

## Resolved (owner's answers, wired in by Claude)

1. Weekly sets: yoga, mobility, plyometrics and landing drills don't count (`warm:1`, or `nc:1` for jumps and landings). Pilates and barre strength count. Jumps and landings stay at 5 to 8 crisp reps (`pw:1`).
2. Kneeling moves: gentle kneeling stretches stay, with a "pad your knees" cue for anyone with a knee limit. Jumps and deep knee bends are hard exclusions.
3. Pregnancy: on-your-back moves (from 20 weeks) and jumping are hard swaps; the `pregModify` moves stay with their gentler-pace note as the cue.
4. Medicine ball: not added. Rotational power stays on bodyweight, dumbbells and bands.
5. Disciplines: Yoga, Dance and barre, and Athletic power go into sprinkled-in slots, a main-focus slot, and warm-ups and cool-downs first. `TRAIT.rotcore` is unlocked with the overlapping rotation moves. Full dedicated sessions can come later.

Research audit: every item in section 4 was reworded or acted on (see GEMINI.md item 9). Also fixed in review: steps that said "switch sides halfway" now say "then the other side", because Spotter times a one-sided hold for each side.
