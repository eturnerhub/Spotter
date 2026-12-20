/* ---------- Pack A: Commercial Gym Exercise Catalog & Unified Schema ----------
   Unified Spotter Exercise Schema (tagged once per exercise for the full roadmap):
   - Core fields:
       name, cat, eq ('bb'|'ez'|'smith'|'pair'|'one'|'bw'|'cable'|'mach'|'kb'|'band'),
       type ('reps'|'time'), def ({sets, reps|sec, wt}), m ({muscle: weight}),
       slot ('hpush'|'vpull'|'hpull'|'vpush'|'lateral'|'rear'|'traps'|'squat'|'hinge'|'single'|'glutes'|'calves'|'biceps'|'triceps'|'core'|'core2'),
       tempo, setup[], cues[], feel, avoid[], why, steps[]
       Optional flags: ph ('warm'|'cardio'|'cool'), warm (1), uni (1), pw (1), nc (1), hm ({...}), wk ([...])
   - 7-Pillar category (`pillar`):
       'strength' | 'bodyweight' | 'cardio' | 'conditioning' | 'mobility' | 'mindbody' | 'sports'
   - Safety & Life-Stage flags (`safety`):
       limits: ['shoulder'|'knee'|'back'|'wrist'|'elbow'|'knee_pad', ...]
       supine_late_preg: 0|1   (flat on back — swapped from 20 weeks pregnant)
       prone_preg: 0|1         (face-down — swapped during pregnancy & early postpartum)
       high_impact: 0|1        (jumping/high impact — swapped for pregnancy, postpartum RTI, bone-caution, joint cushion)
       bone_caution: 0|1       (loaded end-range spinal flexion or twisting — swapped when Bone-Caution/Osteopenia is on)
   - Batch 3 Inclusive metadata (`inc`):
       seated_ok: 0|1          (can be performed seated / wheelchair-friendly)
       one_arm_ok: 0|1         (single-arm friendly)
       one_leg_ok: 0|1         (single-leg friendly)
       senior_ok: 0|1          (joint-friendly balance & control for older adults)
       teen_ok: 0|1            (safe technical complexity for ages 13–17)
       Optional skill ladder fields for Pack B: tree, tier, prereq
   - Equipment (`NEED_GYM`):
       need: [[keyOrAlt, ...], ...], load: 'bb'|'ez'|'smith'|'db'|'kb'|'stack'|'mach', bwOk: 0|1
   - No-animation fallback:
       Moves without a 3D pose receive anim:{np:1,...} and render Spotter's warm muscle-heat map + cues cleanly. */

const EX_GYM = {};
const NEED_GYM = {};
// Slot additions & family de-duplication groups merged into SLOT (plan.js) and FAM (auto.js)
const SLOT_GYM = {};
const FAM_GYM = {};
// Metadata & equipment upgrades for existing IDs (never duplicate existing IDs)
const EX_UPGRADES = {};
const NEED_UPGRADES = {};

if(typeof EX!=='undefined'){
  for(const [k,u] of Object.entries(EX_UPGRADES)) if(EX[k]) Object.assign(EX[k], u);
  Object.assign(EX, EX_GYM);
}
if(typeof NEED_MORE!=='undefined'){
  for(const [k,u] of Object.entries(NEED_UPGRADES)) NEED_MORE[k]=Object.assign({}, NEED_MORE[k]||{}, u);
  Object.assign(NEED_MORE, NEED_GYM);
}
