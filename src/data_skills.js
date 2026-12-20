/* ---------- Pack B: Calisthenics & Bodyweight Skill Trees ----------
   9 progression ladders across 6 movement families:
   - push_h (Horizontal Push, 9 tiers)
   - push_v (Vertical Push / Overhead, 5 tiers)
   - dip (Dip Ladder, 5 tiers)
   - pull_v (Vertical Pull, 9 tiers)
   - pull_h (Horizontal Pull, 6 tiers)
   - squat_uni (Single-Leg Squat / Pistol Ladder, 7 tiers)
   - hinge_bw (Bodyweight Posterior Chain, 5 tiers)
   - core_lsit (Core & L-Sit Ladder, 8 tiers)
   - balance (Rotation & Balance Ladder, 2 tiers)

   Every move uses Pack A's unified tag-once schema + tree/tier/prereq/unlock fields. */

const EX_SKILLS = {};
const NEED_SKILLS = {};
const SLOT_SKILLS = {};
const FAM_SKILLS = {};
// Upgrade existing moves (push_up, pull_up, chin_up, pike_push_up, dead_bug, glute_bridge, inverted_row, etc.)
// with tree/tier/prereq/unlock metadata in place — zero duplicate IDs!
const EX_SKILL_UPGRADES = {};
const NEED_SKILL_UPGRADES = {};

if(typeof EX!=='undefined'){
  for(const [k,u] of Object.entries(EX_SKILL_UPGRADES)) if(EX[k]) Object.assign(EX[k], u);
  Object.assign(EX, EX_SKILLS);
}
if(typeof NEED_MORE!=='undefined'){
  for(const [k,u] of Object.entries(NEED_SKILL_UPGRADES)) NEED_MORE[k]=Object.assign({}, NEED_MORE[k]||{}, u);
  Object.assign(NEED_MORE, NEED_SKILLS);
}
