/* ---------- Pack B: Calisthenics & Bodyweight Skill Trees ----------
   56 vetted progression steps (44 new moves + 12 existing moves upgraded in place; zero duplicate IDs)
   organized into 9 unbroken progression ladders across 6 movement families:
     1. Horizontal Push (`push_h`, 9 tiers)
     2. Vertical Push (`push_v`, 5 tiers) & Dips (`dip`, 5 tiers)
     3. Vertical Pull (`pull_v`, 9 tiers)
     4. Horizontal Pull (`pull_h`, 6 tiers)
     5. Single-Leg Squat (`squat_uni`, 7 tiers) & Posterior Chain (`hinge_bw`, 5 tiers)
     6. Core & L-Sit (`core_lsit`, 8 tiers) & Rotation/Balance (`balance`, 2 tiers)

   Uses Pack A's unified tag-once schema + tree/tier/prereq/unlock fields.
   No-animation moves automatically receive anim:{np:1,...} in normCatalog() and render warm muscle maps. */

const _bs=(limits=[],o={})=>({limits,supine_late_preg:o.sup?1:0,prone_preg:o.prn?1:0,high_impact:o.imp?1:0,bone_caution:o.bone?1:0});
const _bi=(s=0,oa=0,ol=0,sen=1,teen=1)=>({seated_ok:s?1:0,one_arm_ok:oa?1:0,one_leg_ok:ol?1:0,senior_ok:sen?1:0,teen_ok:teen?1:0});

const EX_SKILLS = {

/* ==================== 1. HORIZONTAL PUSH (`push_h`, 9 tiers) ==================== */

wall_push_up:{name:'Wall push-up', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:12,wt:'bw'},
  tree:'push_h', tier:1, prereq:null, unlock:{sets:3,reps:15},
  m:{chest:1, triceps:.5, front_delts:.5}, tempo:'2 sec in, 1 sec press',
  setup:['Stand facing a wall about arm\'s length away with palms flat at chest height, slightly wider than shoulders.','Keep a straight line from heels to head with your abs lightly braced.'],
  cues:['Bend your elbows at a 45° angle to bring your chest smoothly toward the wall.','Press cleanly away until your arms are straight without shrugging your shoulders.'],
  feel:'Gentle, steady work across your chest and the backs of your arms with minimal wrist or joint stress.',
  avoid:['Letting your hips sag toward the wall.','Flaring your elbows straight out to shoulder level.'],
  why:'The cleanest, most joint-friendly entry step into the push-up ladder.',
  steps:['Hands on wall at chest height, body straight.','Lower chest slowly toward wall, elbows 45°, then press back.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

incline_push_up:{name:'Incline push-up', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'push_h', tier:2, prereq:'wall_push_up', unlock:{sets:3,reps:12}, paraOk:1,
  m:{chest:1, triceps:.5, front_delts:.5, abs:.25}, tempo:'2 sec down, 1 sec press',
  setup:['Place hands shoulder-width on a sturdy bench, counter, or chair edge and step your feet back into a straight plank.','Tighten your glutes and abs before bending your elbows.'],
  cues:['Lower your chest smoothly to the edge with elbows angled about 45° back.','Press back to straight arms in one solid line.'],
  feel:'Clean chest, triceps, and core bracing at an approachable angle.',
  avoid:['Hips sagging or piking up as you press.','Using a wobbly chair that can slide away.'],
  why:'Bridges the gap from wall pressing to the floor with full-body plank control.',
  steps:['Hands on sturdy bench or table, body in a straight plank.','Lower chest to edge, elbows 45°, then press back up.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

eccentric_push_up:{name:'Eccentric / knee push-up', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'push_h', tier:3, prereq:'incline_push_up', unlock:{sets:3,reps:10}, paraOk:1,
  m:{chest:1, triceps:.5, front_delts:.5, abs:.5}, tempo:'3 sec lower, steady press',
  setup:['Start in a high plank on your toes (or knees on a folded mat) with hands right under your shoulders.','Brace your ribs down and squeeze your glutes.'],
  cues:['Lower yourself smoothly to the floor over a full 3 seconds with elbows tucked 45°.','Drop gently to your knees to press back up cleanly, then reset to a tall plank.'],
  feel:'Strong chest and triceps control on the way down without losing body alignment.',
  avoid:['Dropping fast to the floor on the last few inches.','Letting your lower back dip as you press up.'],
  why:'Slow lowering builds the exact strength needed for full floor push-ups fast.',
  steps:['Start in a strong plank, hands under shoulders.','Lower slowly for 3 seconds to floor, then press back up from knees or toes.'],
  safety:_bs(['knee_pad'],{}), inc:_bi(0,0,0,1,1)},

/* Tier 4: push_up (upgraded in EX_SKILL_UPGRADES) */

deficit_push_up:{name:'Deficit push-up', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'push_h', tier:5, prereq:'push_up', unlock:{sets:3,reps:12}, paraOk:1,
  m:{chest:1, front_delts:.75, triceps:.5, abs:.5}, tempo:'2 sec down, 1 sec press',
  setup:['Place your hands on parallettes, push-up handles, or two sturdy low blocks/books about shoulder width apart.','Step back into a tight plank with ribs stacked over hips.'],
  cues:['Lower your chest smoothly past hand level until you feel a clean chest stretch.','Pause briefly at the bottom, then press smoothly back to straight arms.'],
  feel:'A deeper, stronger chest stretch than standard floor push-ups.',
  avoid:['Dropping so deep that the front of your shoulders pinches.','Bouncing quickly out of the bottom.'],
  why:'Adds extra range of motion to turn bodyweight push-ups into a serious chest builder.',
  steps:['Hands on parallettes or sturdy low blocks, tight plank.','Lower chest slightly past hands under control, then press up.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,1,1)},

/* Tier 6: diamond_push_up (upgraded in EX_SKILL_UPGRADES) */
/* Tier 7: decline_push_up (upgraded in EX_SKILL_UPGRADES) */

archer_push_up:{name:'Archer push-up', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'push_h', tier:8, prereq:'decline_push_up', unlock:{sets:3,reps:8}, uni:1, paraOk:1,
  m:{chest:1, triceps:.75, front_delts:.75, abs:.5}, tempo:'2 sec down, 1 sec press',
  setup:['Take a wide plank stance with your fingers angled slightly outward and feet wider than hips for balance.','Brace your core tight.'],
  cues:['Shift your chest smoothly over one hand as that elbow bends and the opposite arm stays long and straight.','Press back to center through your working side, keeping hips square to the floor.'],
  feel:'Heavy single-side chest and triceps loading without needing weights.',
  avoid:['Twisting your hips sideways to help lift out of the bottom.','Bending the straight assisting arm early.'],
  why:'Shifts most of your body weight onto one arm at a time for high-level calisthenics pressing.',
  steps:['Wide hands, straight plank, feet slightly wide.','Lower chest over one hand while keeping the other arm straight, then press up. Then the other side.'],
  safety:_bs(['shoulder','wrist'],{}), inc:_bi(0,1,0,0,1)},

pseudo_planche_push_up:{name:'Pseudo-planche push-up', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'push_h', tier:9, prereq:'archer_push_up', unlock:null, paraOk:1,
  m:{front_delts:1, chest:1, triceps:.75, abs:.5}, tempo:'2 sec down, 1 sec press',
  setup:['Start in a plank with hands turned out 45° (or gripping parallettes) placed closer to your ribs than your shoulders.','Lean your shoulders well forward past your wrists while keeping your body hollow.'],
  cues:['Keep that forward lean as you lower smoothly until your chest nears the floor, elbows grazing your ribs.','Press back up and protract your shoulder blades cleanly at the top.'],
  feel:'Intense front-shoulder, upper-chest, and straight-body pressing load.',
  avoid:['Shifting your shoulders back over your hands as soon as it gets hard.','Letting your lower back arch.'],
  why:'The peak bodyweight horizontal push, shifting leverage heavily onto your front delts and chest.',
  steps:['Hands turned out near ribs, lean shoulders forward past wrists.','Lower and press smoothly while holding the forward lean.'],
  safety:_bs(['wrist','shoulder'],{}), inc:_bi(0,0,0,0,1)},

/* ==================== 2A. VERTICAL PUSH (`push_v`, 5 tiers) ==================== */

elevated_pike_push_up:{name:'Hands-elevated pike push-up', cat:'Push', eq:'bw', slot:'vpush', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'push_v', tier:1, prereq:null, unlock:{sets:3,reps:12}, paraOk:1,
  m:{front_delts:1, side_delts:.75, triceps:.75}, tempo:'2 sec down, 1 sec press',
  setup:['Place your hands shoulder-width on a sturdy bench or low box and walk your feet in so your hips lift into an inverted V.','Soften your knees slightly if your hamstrings are tight.'],
  cues:['Bend your elbows at ~45° to lower your forehead smoothly forward of your hands (making a triangle).','Press cleanly back up until your ears sit between your arms.'],
  feel:'Steady overhead pressing work across your shoulders and triceps.',
  avoid:['Lowering your head straight between your hands with flared elbows.','Dropping your hips into a flat plank.'],
  why:'Introduces the vertical pike pressing groove with manageable bodyweight load.',
  steps:['Hands on sturdy bench, hips high in an inverted V.','Lower forehead just in front of hands, then press back up.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,1,1)},

/* Tier 2: pike_push_up (upgraded in EX_SKILL_UPGRADES) */

feet_elevated_pike_push_up:{name:'Feet-elevated pike push-up', cat:'Push', eq:'bw', slot:'vpush', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'push_v', tier:3, prereq:'pike_push_up', unlock:{sets:3,reps:10}, paraOk:1,
  m:{front_delts:1, side_delts:.75, triceps:.75, upper_back:.25}, tempo:'2 sec down, 1 sec press',
  setup:['Place your feet on a sturdy bench or box and walk your hands back until your torso is nearly vertical over your wrists.','Brace your core tight.'],
  cues:['Lower the crown of your head smoothly toward a spot slightly in front of your hands with elbows angled 45°.','Drive smoothly back up until your shoulders stack overhead.'],
  feel:'Heavy bodyweight overhead shoulder pressing.',
  avoid:['Letting elbows flare wide or rushing the bottom.','Placing feet on an unstable surface.'],
  why:'Stacks most of your body weight vertically to bridge straight into handstand pressing.',
  steps:['Feet on bench, hips stacked nearly over hands.','Lower head slightly forward of hands under control, then press up.'],
  safety:_bs(['shoulder','wrist'],{}), inc:_bi(0,0,0,0,1)},

wall_handstand_hold:{name:'Chest-to-wall handstand hold', cat:'Push', eq:'bw', slot:'vpush', pillar:'bodyweight', zone:'floor', portable:1, type:'time', def:{sets:3,sec:10,wt:'bw'},
  tree:'push_v', tier:4, prereq:'feet_elevated_pike_push_up', unlock:{sets:3,sec:15}, nc:1, paraOk:1,
  m:{front_delts:1, side_delts:.5, triceps:.5, abs:.5}, tempo:'Hold, steady breaths',
  setup:['Start in a push-up position with your feet against a clear wall.','Walk your feet up the wall while walking your hands closer until your body is stacked comfortably tall.'],
  cues:['Push the floor away hard through your shoulders, keep ribs tucked down, and squeeze your glutes.','Walk smoothly back down before your form breaks.'],
  feel:'Strong overhead shoulder endurance and full-body straight-line tension.',
  avoid:['Sagging into a deep banana arch in your lower back.','Holding until you collapse instead of walking down cleanly.'],
  why:'Builds overhead shoulder capacity and straight-line inversion control without distorting lifting volume.',
  steps:['Walk feet up wall and hands in until stacked tall.','Push floor away, ribs tucked, hold steady, then walk down cleanly.'],
  safety:_bs(['wrist','shoulder'],{sup:0,prn:1}), inc:_bi(0,0,0,0,1)},

wall_handstand_push_up:{name:'Wall handstand push-up', cat:'Push', eq:'bw', slot:'vpush', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:5,wt:'bw'},
  tree:'push_v', tier:5, prereq:'wall_handstand_hold', unlock:null, paraOk:1,
  m:{front_delts:1, side_delts:.75, triceps:1, upper_back:.5}, tempo:'2 sec lower, 1 sec press',
  setup:['Walk up into a controlled chest-to-wall handstand with hands just outside shoulder width and a folded mat beneath your head.','Brace your abs and glutes tight.'],
  cues:['Bend your elbows forward (~45°) to lower your head lightly to the mat slightly ahead of your hands.','Press straight back up to full overhead lockout, keeping your body tight to the wall.'],
  feel:'Peak bodyweight vertical pressing power through shoulders and triceps.',
  avoid:['Bouncing your head off the floor or arching hard into the wall.','Flaring elbows straight out sideways.'],
  why:'The capstone vertical calisthenics press for raw overhead shoulder and triceps strength.',
  steps:['Stacked chest-to-wall handstand with folded mat under head.','Lower smoothly to light touch, then press straight back up.'],
  safety:_bs(['wrist','shoulder'],{prn:1}), inc:_bi(0,0,0,0,1)},

/* ==================== 2B. DIPS (`dip`, 5 tiers) ==================== */

dip_support_hold:{name:'Dip support hold', cat:'Push', eq:'bw', slot:'triceps', pillar:'bodyweight', zone:'pull_dip', type:'time', def:{sets:3,sec:20,wt:'bw'},
  tree:'dip', tier:1, prereq:null, unlock:{sets:3,sec:30}, paraOk:1,
  m:{triceps:.75, chest:.5, front_delts:.5, abs:.5}, tempo:'Hold, shoulders pressed down',
  setup:['Grip parallel dip bars (or two heavy, rock-steady chairs/parallettes) and press yourself up to straight arms.','Keep your chest tall and legs slightly tucked or straight.'],
  cues:['Push the bars strongly away so your shoulders stay low—far from your ears.','Hold completely still with braced abs and steady breathing.'],
  feel:'Strong shoulder-girdle stability, triceps lockout, and core bracing.',
  avoid:['Slumping down so your shoulders shrug up toward your ears.','Using lightweight chairs that can tip.'],
  why:'Builds the shoulder-depression strength that makes every dip safer and stronger.',
  steps:['Press up to straight arms on dip bars or steady supports.','Keep shoulders pushed low and core braced for the full hold.'],
  safety:_bs(['wrist'],{}), inc:_bi(0,0,0,1,1)},

foot_assisted_dip:{name:'Foot / band-assisted dip', cat:'Push', eq:'bw', slot:'triceps', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'dip', tier:2, prereq:'dip_support_hold', unlock:{sets:3,reps:12},
  m:{chest:1, triceps:.75, front_delts:.5}, tempo:'2 sec down, 1 sec press',
  setup:['Set a loop band across parallel bars (or rest your toes lightly on a step behind/under you) and start in a strong support hold.','Keep shoulders pressed down and chest proud.'],
  cues:['Lower smoothly until your upper arms reach parallel with the floor, letting your feet or band take just enough weight.','Press straight back to a tall lockout.'],
  feel:'Clean chest and triceps dipping motion at a controlled, repeatable load.',
  avoid:['Letting your shoulders roll forward at the bottom.','Dropping faster than you can control.'],
  why:'Lets you practice full dip depth and posture before supporting 100% of your bodyweight.',
  steps:['Support hold with light toe or band assistance.','Lower smoothly to parallel upper arms, then press back up.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,1,1)},

eccentric_bar_dip:{name:'Eccentric parallel bar dip', cat:'Push', eq:'bw', slot:'triceps', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:4,wt:'bw'},
  tree:'dip', tier:3, prereq:'foot_assisted_dip', unlock:{sets:3,reps:5},
  m:{chest:1, triceps:.75, front_delts:.5}, tempo:'5 sec lower, step back up',
  setup:['Step or hop lightly up into a locked-out support hold on parallel bars.','Set your shoulders low and lean slightly forward.'],
  cues:['Lower yourself smoothly over a full 5 seconds until your upper arms reach parallel.','Place your feet back on the step/floor cleanly to return to the top for the next rep.'],
  feel:'Heavy eccentric chest and triceps strength building toward full bodyweight dips.',
  avoid:['Dropping past comfortable shoulder range.','Bouncing off the bottom.'],
  why:'Slow 5-second negatives build the tendon and muscle strength for strict unassisted dips.',
  steps:['Start locked out on parallel bars, shoulders down.','Lower slowly for 5 seconds to parallel, then step back to the top.'],
  safety:_bs(['shoulder','wrist'],{}), inc:_bi(0,0,0,0,1)},

parallel_bar_dip:{name:'Parallel bar dip', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'dip', tier:4, prereq:'eccentric_bar_dip', unlock:{sets:3,reps:12},
  m:{chest:1, triceps:1, front_delts:.5}, tempo:'2 sec down, 1 sec press',
  setup:['Press into a straight-arm support hold on parallel dip bars with shoulders pushed low.','Angle your torso slightly forward for chest or stay tall for triceps.'],
  cues:['Lower smoothly until your elbows bend to ~90° and upper arms reach parallel.','Drive cleanly back to full lockout without swinging your legs.'],
  feel:'Full upper-body pushing power across chest, triceps, and front shoulders.',
  avoid:['Shrugging shoulders up or kicking your legs to get out of the bottom.','Going deeper than your shoulders feel comfortable.'],
  why:'Classic calisthenics compound press for upper-body strength and muscle.',
  steps:['Locked out on parallel bars, shoulders pressed down.','Lower to ~90° elbows under control, then press cleanly back up.'],
  safety:_bs(['shoulder','wrist','elbow'],{}), inc:_bi(0,0,0,0,1)},

ring_dip:{name:'Ring dip', cat:'Push', eq:'bw', slot:'hpush', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'dip', tier:5, prereq:'parallel_bar_dip', unlock:null,
  m:{chest:1, triceps:1, front_delts:.75, abs:.5}, tempo:'2 sec down, 1 sec press',
  setup:['Hold gymnastic rings at straight arms with rings turned slightly out and hugging close to your hips.','Brace your whole body so the straps stay quiet.'],
  cues:['Lower smoothly with rings close to your ribs until your elbows reach ~90°.','Press straight back up and turn the rings slightly out at the top.'],
  feel:'Total chest, triceps, and shoulder-stabilizer activation from the free-hanging rings.',
  avoid:['Letting the rings drift wide away from your torso.','Rushing reps before your support hold is rock steady.'],
  why:'Unmatched upper-body stabilization and pressing strength once bar dips feel solid.',
  steps:['Steady support hold with rings close to hips.','Lower smoothly to ~90°, then press up and stabilize at the top.'],
  safety:_bs(['shoulder','wrist','elbow'],{}), inc:_bi(0,0,0,0,1)},

/* ==================== 3. VERTICAL PULL (`pull_v`, 9 tiers) ==================== */

dead_hang:{name:'Dead hang', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'time', def:{sets:3,sec:20,wt:'bw'},
  tree:'pull_v', tier:1, prereq:null, unlock:{sets:3,sec:30}, nc:1,
  m:{forearms:1, lats:.5, upper_back:.25}, tempo:'Hold, steady breaths',
  setup:['Grip a pull-up bar (or high rings) slightly outside shoulder width with thumbs wrapped around.','Step off cleanly so your body hangs straight without swinging.'],
  cues:['Keep a gentle bit of tension in your shoulders rather than slumping painfully into your joints.','Breathe calmly and step down smoothly when the timer ends.'],
  feel:'Forearms, grip, and lats waking up while your spine gently decompresses.',
  avoid:['Swinging back and forth or jumping down hard on tired legs.','Holding through sharp shoulder pinching.'],
  why:'Builds the grip endurance and overhead shoulder comfort every pull-up starts from.',
  steps:['Grip bar outside shoulder width, hang quietly.','Keep shoulders lightly engaged and breathe steadily for the hold.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

scapular_pull_up:{name:'Scapular pull-up', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'pull_v', tier:2, prereq:'dead_hang', unlock:{sets:3,reps:12},
  m:{upper_back:1, lats:.75, forearms:.5}, tempo:'1 sec pull, pause, 2 sec lower',
  setup:['Hang from a pull-up bar with arms completely straight and legs quiet.','Start with shoulders relaxed slightly up toward your ears.'],
  cues:['Keeping your elbows straight the whole time, pull your shoulder blades down and slightly together so your body rises an inch or two.','Pause cleanly at the top, then lower slowly back to the hang.'],
  feel:'Your lower traps and lats initiating the very first inch of a pull-up.',
  avoid:['Bending your elbows to pull higher.','Swinging your legs forward.'],
  why:'Teaches how to engage your back first so your arms and shoulders stay healthy on pull-ups.',
  steps:['Hang with arms straight.','Pull shoulder blades down without bending elbows, pause, then release slowly.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

band_assisted_pull_up:{name:'Band / box-assisted pull-up', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'pull_v', tier:3, prereq:'scapular_pull_up', unlock:{sets:3,reps:10},
  m:{lats:1, upper_back:.75, biceps:.75}, tempo:'1 sec pull, 2 sec lower',
  setup:['Loop a sturdy resistance band over the bar under one foot/knee (or place a box under the bar to assist lightly with your toes).','Grip slightly outside shoulder width with chest tall.'],
  cues:['Drive your elbows smoothly down toward your ribs until your chin clears the bar.','Lower all the way back to straight arms with full control.'],
  feel:'Clean vertical pulling through your lats and upper back.',
  avoid:['Bouncing hard off the band or box at the bottom.','Craning your chin up while shoulders roll forward.'],
  why:'Trains the complete pull-up range of motion at a smooth, repeatable difficulty.',
  steps:['Band or box set for light help, hang with straight arms.','Drive elbows down until chin clears bar, then lower slowly.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

eccentric_pull_up:{name:'Eccentric (slow negative) pull-up', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:4,wt:'bw'},
  tree:'pull_v', tier:4, prereq:'band_assisted_pull_up', unlock:{sets:3,reps:5},
  m:{lats:1, upper_back:.75, biceps:.75, forearms:.5}, tempo:'5 sec lower, step back up',
  setup:['Use a box or bench to step smoothly up until your chin is over the bar, chest tall and elbows down.','Lift your feet cleanly off the box.'],
  cues:['Lower yourself as slowly and evenly as possible over a full 5 seconds all the way to straight arms.','Step back onto the box to reset cleanly for the next rep.'],
  feel:'Deep, steady tension through your lats, upper back, and biceps on the way down.',
  avoid:['Dropping fast through the middle or bottom half.','Jumping wildly up to the bar.'],
  why:'The fastest proven bridge to your first strict chin-up and pull-up.',
  steps:['Step onto box so chin starts over bar.','Lower smoothly over 5 seconds to straight arms, then step back up.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,0,1)},

/* Tier 5: chin_up (upgraded in EX_SKILL_UPGRADES) */
/* Tier 6: pull_up (upgraded in EX_SKILL_UPGRADES) */

chest_to_bar_pull_up:{name:'Chest-to-bar pull-up', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'pull_v', tier:7, prereq:'pull_up', unlock:{sets:3,reps:8},
  m:{lats:1, upper_back:1, biceps:.75, forearms:.5}, tempo:'Crisp pull, 2 sec lower',
  setup:['Hang from a pull-up bar just outside shoulder width with a tight hollow body.','Engage your shoulder blades before bending your elbows.'],
  cues:['Pull strongly by driving elbows down and slightly back until your upper chest touches (or nearly touches) the bar.','Lower smoothly all the way to a controlled hang.'],
  feel:'Full top-end lat and mid-back squeeze beyond a standard pull-up.',
  avoid:['Kipping wildly with your legs.','Stopping at chin height.'],
  why:'Strengthens the top third of vertical pulling and builds explosive upper-back power.',
  steps:['Hang tall, set shoulder blades.','Pull smoothly until upper chest meets the bar, then lower all the way down.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,0,1)},

lsit_pull_up:{name:'L-sit pull-up', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:5,wt:'bw'},
  tree:'pull_v', tier:8, prereq:'chest_to_bar_pull_up', unlock:{sets:3,reps:6},
  m:{lats:1, abs:1, upper_back:.75, biceps:.75, forearms:.5}, tempo:'1 sec pull, 2 sec lower',
  setup:['Hang from a pull-up bar and raise your straight legs forward to hip height so your body forms an L.','Keep your toes pointed and ribs braced down.'],
  cues:['Hold the L-sit steady while pulling your chest cleanly up toward the bar.','Lower slowly back to straight arms without letting your legs drop or swing.'],
  feel:'Strict vertical back strength combined with relentless core bracing.',
  avoid:['Dropping your legs or kicking upward to finish reps.','Shortening the bottom range of motion.'],
  why:'Eliminates every trace of momentum and pairs heavy back pulling with hard ab work.',
  steps:['Hang and hold straight legs at hip height in an L.','Pull cleanly up to the bar and lower slowly while keeping legs level.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,0,1)},

archer_pull_up:{name:'Archer pull-up', cat:'Pull', eq:'bw', slot:'vpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:4,wt:'bw'},
  tree:'pull_v', tier:9, prereq:'lsit_pull_up', unlock:null, uni:1,
  m:{lats:1, upper_back:1, biceps:1, forearms:.75}, tempo:'1 sec pull, 2 sec lower',
  setup:['Grip the pull-up bar wide (or use high rings) with a solid, quiet hang.','Brace your core to prevent twisting.'],
  cues:['Pull your chest toward one hand while keeping the opposite arm straight out to the side for light balance.','Lower smoothly back to center before switching sides.'],
  feel:'Massive single-arm lat, upper-back, and bicep demand.',
  avoid:['Jerking sideways or pulling with the straight arm bent.','Letting your working shoulder roll forward at the top.'],
  why:'The premier calisthenics progression toward one-arm pulling strength.',
  steps:['Wide grip hang, body braced.','Pull toward one hand while keeping the other arm straight, then lower slowly. Then the other side.'],
  safety:_bs(['shoulder','elbow'],{}), inc:_bi(0,1,0,0,1)},

/* ==================== 4. HORIZONTAL PULL (`pull_h`, 6 tiers) ==================== */

high_inverted_row:{name:'High-angle inverted row', cat:'Pull', eq:'bw', slot:'hpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'pull_h', tier:1, prereq:null, unlock:{sets:3,reps:12},
  m:{upper_back:1, lats:.75, rear_delts:.5, biceps:.5}, tempo:'1 sec pull, 2 sec lower',
  setup:['Hold high rings, a high rack bar, or a sturdy table edge and lean back at a gentle ~45–60° angle with feet flat.','Keep your body straight from heels to shoulders.'],
  cues:['Pull your chest smoothly toward the handles by squeezing your shoulder blades together.','Lower slowly back to straight arms without letting your hips sag.'],
  feel:'Clean upper-back and mid-back engagement at an approachable bodyweight angle.',
  avoid:['Shrugging your shoulders up toward your ears.','Pulling with your hips instead of your back.'],
  why:'Approachable first step into horizontal bodyweight pulling for any fitness level.',
  steps:['Lean back at a gentle angle holding rings, bar, or sturdy table.','Pull chest up, squeeze shoulder blades, then lower slowly.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

mid_inverted_row:{name:'Mid-angle inverted row', cat:'Pull', eq:'bw', slot:'hpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'pull_h', tier:2, prereq:'high_inverted_row', unlock:{sets:3,reps:12},
  m:{upper_back:1, lats:.75, rear_delts:.5, biceps:.5}, tempo:'1 sec pull, 2 sec lower',
  setup:['Walk your feet slightly farther forward under a waist-high bar, rings, or sturdy table so your torso sits around 30–40°.','Brace your glutes and abs straight.'],
  cues:['Drive your elbows back past your ribs until your chest meets the bar or rings.','Pause briefly, then lower smoothly to full arm extension.'],
  feel:'Noticeably stronger upper-back and lat tension than the high angle.',
  avoid:['Craning your neck forward to reach the bar early.','Letting your hips drop on the last reps.'],
  why:'Smoothly increases horizontal pulling leverage as your back gets stronger.',
  steps:['Torso angled ~35° under bar, rings, or sturdy table.','Row chest smoothly to hands, pause, then lower slowly.'],
  safety:_bs([],{}), inc:_bi(0,0,0,1,1)},

/* Tier 3: inverted_row (upgraded in EX_SKILL_UPGRADES) */

feet_elevated_inverted_row:{name:'Feet-elevated inverted row', cat:'Pull', eq:'bw', slot:'hpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'pull_h', tier:4, prereq:'inverted_row', unlock:{sets:3,reps:10},
  m:{upper_back:1, lats:1, rear_delts:.75, biceps:.75}, tempo:'1 sec pull, 2 sec lower',
  setup:['Prop your heels on a sturdy bench or chair under a low bar, rings, or sturdy table so your body starts horizontal.','Brace your glutes and abs into a rigid plank.'],
  cues:['Pull your chest all the way to the bar or rings, keeping elbows angled ~45° from your torso.','Pause a beat at the top, then lower slowly to straight arms.'],
  feel:'Heavy bodyweight horizontal rowing across your entire upper back and lats.',
  avoid:['Sagging at the hips or jerking with your legs.','Stopping halfway up.'],
  why:'Elevating your feet loads horizontal bodyweight rows right alongside heavy weighted rows.',
  steps:['Heels on bench, body horizontal under bar or rings.','Pull chest all the way up, pause, then lower with control.'],
  safety:_bs([],{}), inc:_bi(0,0,0,0,1)},

archer_inverted_row:{name:'Archer inverted row', cat:'Pull', eq:'bw', slot:'hpull', pillar:'bodyweight', zone:'pull_dip', type:'reps', def:{sets:3,reps:5,wt:'bw'},
  tree:'pull_h', tier:5, prereq:'feet_elevated_inverted_row', unlock:{sets:3,reps:8}, uni:1,
  m:{lats:1, upper_back:1, rear_delts:.75, biceps:.75, obliques:.5}, tempo:'1 sec pull, 2 sec lower',
  setup:['Hang under rings or a wide bar with your body straight and heels planted firmly.','Keep your shoulders set and hips square.'],
  cues:['Row your chest toward one hand while keeping your opposite arm straight out to the side as a guide.','Lower slowly back to center while resisting torso twist.'],
  feel:'Heavy one-sided upper-back, lat, and core anti-rotation work.',
  avoid:['Twisting your shoulders steeply toward the floor.','Bending the straight assisting arm.'],
  why:'Loads one side of your back heavily using only bodyweight and leverage.',
  steps:['Wide grip under rings or bar, body straight.','Row toward one hand while keeping the other arm straight, then lower slowly. Then the other side.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,1,0,0,1)},

front_lever_tuck_hold:{name:'Front lever tuck hold', cat:'Pull', eq:'bw', slot:'hpull', pillar:'bodyweight', zone:'pull_dip', type:'time', def:{sets:3,sec:10,wt:'bw'},
  tree:'pull_h', tier:6, prereq:'archer_inverted_row', unlock:null,
  m:{lats:1, upper_back:1, abs:1, forearms:.5}, tempo:'Hold, straight arms',
  setup:['Hang from a pull-up bar or rings with straight arms and tuck your knees tightly toward your chest.','Engage your lats hard before lifting.'],
  cues:['Push down through straight arms to lift your hips until your back is flat and parallel with the floor.','Hold smoothly with locked elbows and steady breaths, then lower with control.'],
  feel:'Intense straight-arm lat, upper-back, and deep core tension.',
  avoid:['Bending your elbows to stay horizontal.','Letting your hips droop well below shoulder level.'],
  why:'Builds true straight-arm pulling strength—the foundation of high-level gymnastic back control.',
  steps:['Hang with straight arms, knees tucked tightly.','Press down through straight arms until back is flat, hold, then lower smoothly.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,0,0,0,1)},

/* ==================== 5A. SINGLE-LEG SQUAT (`squat_uni`, 7 tiers) ==================== */

assisted_split_squat:{name:'Assisted split squat', cat:'Legs', eq:'bw', slot:'single', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'squat_uni', tier:1, prereq:null, unlock:{sets:3,reps:12}, uni:1,
  m:{quads:1, glutes:.75}, tempo:'2 sec down, 1 sec stand',
  setup:['Stand in a comfortable split stance beside a wall, counter, or sturdy chair with one hand resting lightly for balance.','Keep your chest tall and front foot flat.'],
  cues:['Lower your back knee smoothly straight down toward the floor, stopping at a comfortable depth.','Drive back up through your front foot, using your hand only for light balance.'],
  feel:'Steady front-thigh and glute strength with rock-solid balance confidence.',
  avoid:['Pulling yourself up hard with your arm instead of your front leg.','Letting your front knee cave inward.'],
  why:'Safe, approachable starting point for single-leg strength and knee control.',
  steps:['Split stance with light hand support for balance.','Lower smoothly straight down, then stand through front foot. Then the other side.'],
  safety:_bs([],{}), inc:_bi(0,0,1,1,1)},

/* Tier 2: split_squat (upgraded in EX_SKILL_UPGRADES) */

cossack_squat:{name:'Cossack squat', cat:'Legs', eq:'bw', slot:'single', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'squat_uni', tier:3, prereq:'split_squat', unlock:{sets:3,reps:10}, uni:1,
  m:{quads:1, glutes:.75, adductors:1}, tempo:'2 sec down, 1 sec stand',
  setup:['Take a wide stance with toes turned slightly outward and arms out in front for counterbalance.','Keep your chest lifted and heels grounded.'],
  cues:['Shift your weight smoothly over one leg and sit down as low as your working heel stays flat while the straight leg\'s toes turn up.','Push through your working foot to stand tall before switching sides.'],
  feel:'Working quad and glute strength paired with a deep inner-thigh stretch on the straight leg.',
  avoid:['Letting your working heel peel up off the floor.','Collapsing your torso forward over your thigh.'],
  why:'Builds side-to-side hip mobility and single-leg depth needed for advanced squats.',
  steps:['Wide stance, arms forward for balance.','Sit deep onto one flat-heeled leg while the other stays straight, then drive up. Then the other side.'],
  safety:_bs(['knee'],{}), inc:_bi(0,0,1,1,1)},

shrimp_squat:{name:'Shrimp squat (elevated heel)', cat:'Legs', eq:'bw', slot:'single', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'squat_uni', tier:4, prereq:'cossack_squat', unlock:{sets:3,reps:8}, uni:1,
  m:{quads:1, glutes:1}, tempo:'2 sec down, 1 sec stand',
  setup:['Stand on one leg (elevating your standing heel slightly on a small mat/book if ankles are tight) with a folded pad behind you.','Bend your free knee behind you and hold your back ankle lightly with one hand.'],
  cues:['Lean your torso slightly forward as you lower smoothly until your back knee taps the pad lightly.','Drive straight back up through your standing foot without pushing off your back toes.'],
  feel:'Intense quad and glute control through deep single-leg range.',
  avoid:['Dropping hard onto your back knee.','Letting your standing knee wobble inward.'],
  why:'Builds full single-leg squat strength without requiring straight-leg hamstring flexibility yet.',
  steps:['Stand on one leg, hold back ankle lightly, pad behind you.','Lower smoothly to a light knee tap, then stand cleanly. Then the other side.'],
  safety:_bs(['knee','knee_pad'],{}), inc:_bi(0,0,1,0,1)},

box_pistol_squat:{name:'Box pistol squat', cat:'Legs', eq:'bw', slot:'single', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'squat_uni', tier:5, prereq:'shrimp_squat', unlock:{sets:3,reps:8}, uni:1,
  m:{quads:1, glutes:1, abs:.25}, tempo:'2 sec down, 1 sec stand',
  setup:['Stand on one foot directly in front of a sturdy bench or chair with your free leg held straight out in front of you.','Reach both arms forward for counterbalance.'],
  cues:['Sit slowly back and down onto the bench under full control—no plopping.','Tap lightly, keep your free foot off the floor, and drive smoothly back up through your standing heel.'],
  feel:'Strong single-leg quad, glute, and ankle control.',
  avoid:['Dropping fast onto the bench on the last few inches.','Rocking backward to launch yourself up.'],
  why:'Teaches exact pistol squat balance and control at a safe, repeatable depth.',
  steps:['Stand on one leg in front of bench, free leg straight ahead.','Sit slowly to a light touch, then stand cleanly. Then the other side.'],
  safety:_bs(['knee'],{}), inc:_bi(0,0,1,0,1)},

assisted_pistol_squat:{name:'Assisted pistol squat', cat:'Legs', eq:'bw', slot:'single', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  tree:'squat_uni', tier:6, prereq:'box_pistol_squat', unlock:{sets:3,reps:8}, uni:1,
  m:{quads:1, glutes:1, abs:.5}, tempo:'2 sec down, 1 sec stand',
  setup:['Hold a sturdy rack upright, doorframe, or rings lightly at waist height and stand on one foot with the free leg extended forward.','Keep your standing heel flat on the floor.'],
  cues:['Lower all the way into a full single-leg squat while using your hands only for light balance and gentle help out of the bottom.','Drive straight back to standing through your working leg.'],
  feel:'Full-depth single-leg quad and glute strength.',
  avoid:['Pulling mostly with your arms instead of pushing with your leg.','Letting your heel lift off the floor.'],
  why:'Unlocks full bottom-position pistol depth and ankle mobility cleanly.',
  steps:['Light grip on doorframe, rack, or rings; free leg straight ahead.','Squat all the way down with flat heel, then stand smoothly. Then the other side.'],
  safety:_bs(['knee'],{}), inc:_bi(0,0,1,0,1)},

pistol_squat:{name:'Full pistol squat', cat:'Legs', eq:'bw', slot:'single', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:5,wt:'bw'},
  tree:'squat_uni', tier:7, prereq:'assisted_pistol_squat', unlock:null, uni:1,
  m:{quads:1, glutes:1, hamstrings:.25, abs:.5}, tempo:'2 sec down, 1 sec stand',
  setup:['Stand tall on one foot, extend your opposite leg straight out ahead, and reach both arms forward for counterbalance.','Grip the floor with your whole standing foot.'],
  cues:['Lower smoothly all the way down until your hamstring touches your calf while keeping your heel planted.','Drive smoothly straight back up without letting your free foot touch down.'],
  feel:'Complete single-leg strength, balance, and ankle mobility working in sync.',
  avoid:['Bouncing fast out of the bottom.','Letting your standing knee collapse inward.'],
  why:'The signature bodyweight lower-body strength skill.',
  steps:['Stand on one leg, free leg and arms extended forward.','Squat smoothly all the way down with heel flat, then stand tall. Then the other side.'],
  safety:_bs(['knee'],{}), inc:_bi(0,0,1,0,1)},

/* ==================== 5B. POSTERIOR CHAIN (`hinge_bw`, 5 tiers) ==================== */

/* Tier 1: glute_bridge (upgraded in EX_SKILL_UPGRADES) */
/* Tier 2: single_leg_glute_bridge (upgraded in EX_SKILL_UPGRADES) */

feet_elevated_sl_bridge:{name:'Feet-elevated single-leg bridge', cat:'Legs', eq:'bw', slot:'hinge', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'hinge_bw', tier:3, prereq:'single_leg_glute_bridge', unlock:{sets:3,reps:12}, uni:1,
  m:{glutes:1, hamstrings:1}, tempo:'1 sec lift, pause, 2 sec lower',
  setup:['Lie on your back with one heel planted on a sturdy bench, chair, or step (knee bent ~90°) and the other knee hugged toward your chest.','Rest your arms out at your sides for stability.'],
  cues:['Drive through your elevated heel to lift your hips until torso and thigh form a straight line.','Squeeze your glute and hamstring for a beat, then lower smoothly under control.'],
  feel:'Deep glute and hamstring work with zero lower-back compression.',
  avoid:['Overarching your lower back at the top.','Pushing the bench away—brace it against a wall if needed.'],
  why:'Elevating the foot multiplies hamstring and glute leverage using only bodyweight.',
  steps:['One heel on bench, other leg tucked, arms at sides.','Drive heel to lift hips to a straight line, then lower slowly. Then the other side.'],
  safety:_bs([],{sup:1}), inc:_bi(0,0,1,1,1)},

sliding_hamstring_curl:{name:'Sliding hamstring curl', cat:'Legs', eq:'bw', slot:'hinge', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'hinge_bw', tier:4, prereq:'feet_elevated_sl_bridge', unlock:{sets:3,reps:10},
  m:{hamstrings:1, glutes:.75}, tempo:'2 sec slide out, 1 sec curl in',
  setup:['Lie on your back on a smooth floor with heels on sliders or a folded towel, knees bent and hips bridged up off the floor.','Press your arms lightly into the floor for balance.'],
  cues:['Slide your heels smoothly out until your legs are nearly straight while keeping your hips lifted.','Dig your heels down to curl them smoothly back under your knees without letting your hips drop.'],
  feel:'Serious hamstring burn matching a gym leg-curl machine at home.',
  avoid:['Letting your hips sag to the floor before curling back in.','Arching your lower back sharply.'],
  why:'Full-range eccentric and concentric bodyweight hamstring builder using just sliders or a towel.',
  steps:['Heels on sliders or towel, hips bridged up.','Slide heels out slowly keeping hips high, then curl back in.'],
  safety:_bs([],{sup:1}), inc:_bi(0,0,1,1,1)},

eccentric_nordic_curl:{name:'Eccentric Nordic hamstring curl', cat:'Legs', eq:'bw', slot:'hinge', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:5,wt:'bw'},
  tree:'hinge_bw', tier:5, prereq:'sliding_hamstring_curl', unlock:null,
  m:{hamstrings:1, glutes:.5}, tempo:'3–4 sec lower, push back up',
  setup:['Kneel on a thick folded mat with your ankles anchored securely under a heavy sofa, low bar, or partner\'s hands.','Keep your body completely straight from knees to shoulders.'],
  cues:['Lean slowly forward from your knees over 3–4 seconds, braking as hard as you can with your hamstrings.','Catch yourself softly with your hands at the bottom and push gently back to kneeling.'],
  feel:'Maximum eccentric hamstring tension down the backs of your thighs.',
  avoid:['Bending sharply at your hips to reach the floor faster.','Dropping down without braking.'],
  why:'Top-tier bodyweight hamstring resilience builder—proven to strengthen knees and posterior chain.',
  steps:['Knees padded, ankles securely anchored, hips straight.','Lower slowly for 3–4 seconds braking with hamstrings, catch softly, and push back up.'],
  safety:_bs(['knee','knee_pad'],{}), inc:_bi(0,0,0,0,0)},

/* ==================== 6A. CORE & L-SIT (`core_lsit`, 8 tiers) ==================== */

/* Tier 1: dead_bug (upgraded in EX_SKILL_UPGRADES) */

hollow_tuck_hold:{name:'Hollow body tuck hold', cat:'Core', eq:'bw', slot:'core', pillar:'bodyweight', zone:'floor', portable:1, type:'time', def:{sets:3,sec:20,wt:'bw'},
  tree:'core_lsit', tier:2, prereq:'dead_bug', unlock:{sets:3,sec:30},
  m:{abs:1, obliques:.5}, tempo:'Hold, lower back flat',
  setup:['Lie on your back, tuck your knees over your hips, and press your lower back firmly into the floor.','Reach your arms straight forward beside your hips and lift your shoulder blades just off the mat.'],
  cues:['Keep your lower back glued flat to the floor—zero gap—while taking calm, steady breaths.','Lower cleanly if your lower back starts to peel up.'],
  feel:'Deep, steady tension across your entire front core with zero neck or back strain.',
  avoid:['Letting your lower back arch off the mat.','Pulling on your neck with your hands.'],
  why:'Builds the foundational hollow-body brace used across every calisthenics skill.',
  steps:['On back, knees tucked, lower back glued flat, shoulder blades lifted.','Hold smoothly with steady breaths.'],
  safety:_bs([],{sup:1}), inc:_bi(0,0,0,1,1)},

/* Tier 3: hollow_hold (upgraded in EX_SKILL_UPGRADES) */

seated_compression_lift:{name:'Seated compression lift', cat:'Core', eq:'bw', slot:'core', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  tree:'core_lsit', tier:4, prereq:'hollow_hold', unlock:{sets:3,reps:12},
  m:{abs:1, quads:.5}, tempo:'1 sec lift, pause, 1 sec lower',
  setup:['Sit tall on the floor with legs straight out in front of you and hands pressed lightly on the floor beside your thighs (farther forward is harder).','Keep your knees completely straight and toes pointed.'],
  cues:['Lean slightly into your fingertips and lift both straight legs smoothly off the floor using your lower abs and hip flexors.','Hold a crisp beat at the top, then lower softly without leaning backward.'],
  feel:'Strong lower-ab and front-hip compression working hard together.',
  avoid:['Leaning way back to swing your legs up.','Bending your knees to gain height.'],
  why:'Directly builds the hip-flexor and ab compression required to lift into an L-sit.',
  steps:['Sit tall, legs straight, hands on floor beside thighs.','Lift straight legs smoothly without leaning back, pause, then lower softly.'],
  safety:_bs([],{}), inc:_bi(1,0,0,1,1)},

tuck_l_sit:{name:'Floor / parallette tuck L-sit', cat:'Core', eq:'bw', slot:'core2', pillar:'bodyweight', zone:'floor', portable:1, type:'time', def:{sets:3,sec:10,wt:'bw'},
  tree:'core_lsit', tier:5, prereq:'seated_compression_lift', unlock:{sets:3,sec:15}, paraOk:1,
  m:{abs:1, triceps:.5, front_delts:.5}, tempo:'Hold, shoulders pushed down',
  setup:['Sit on the floor or between parallettes/push-up handles with hands planted right beside your hips and fingers pointing forward.','Push the floor firmly away with straight arms so your shoulders drop down away from your ears.'],
  cues:['Lift your hips and tucked knees cleanly off the floor, holding your thighs tight toward your chest.','Keep arms locked straight and breathe steadily for the hold.'],
  feel:'Intense ab compression paired with strong straight-arm shoulder depression.',
  avoid:['Shrugging your shoulders up around your neck.','Bending your elbows.'],
  why:'First full airborne L-sit milestone—works equally well on parallettes or the floor.',
  steps:['Hands beside hips on floor or parallettes, arms locked straight.','Push shoulders down and lift hips and tucked knees off the floor.'],
  safety:_bs(['wrist'],{}), inc:_bi(1,0,0,0,1)},

one_leg_l_sit:{name:'One-leg extended L-sit', cat:'Core', eq:'bw', slot:'core2', pillar:'bodyweight', zone:'floor', portable:1, type:'time', def:{sets:3,sec:10,wt:'bw'},
  tree:'core_lsit', tier:6, prereq:'tuck_l_sit', unlock:{sets:3,sec:15}, uni:1, paraOk:1,
  m:{abs:1, quads:.5, triceps:.5, front_delts:.5}, tempo:'Hold, switch sides halfway',
  setup:['Press up into a crisp tuck L-sit on parallettes or the floor with shoulders pushed low and elbows straight.','Brace your abs tight.'],
  cues:['Extend one leg straight out horizontal while keeping the other knee tucked close to your chest.','Hold steadily with tall shoulders, then switch legs cleanly.'],
  feel:'Heavy abdominal compression and front-thigh tension on the extended side.',
  avoid:['Letting your hips sink backward between your hands.','Rounding your shoulders up toward your ears.'],
  why:'Smoothly bridges the jump from a tucked L-sit to a full straight-leg L-sit.',
  steps:['Press into a tuck L-sit on floor or parallettes.','Extend one leg straight ahead and hold, then switch sides.'],
  safety:_bs(['wrist'],{}), inc:_bi(1,0,0,0,1)},

floor_l_sit:{name:'Full floor / parallette L-sit', cat:'Core', eq:'bw', slot:'core2', pillar:'bodyweight', zone:'floor', portable:1, type:'time', def:{sets:3,sec:10,wt:'bw'},
  tree:'core_lsit', tier:7, prereq:'one_leg_l_sit', unlock:{sets:3,sec:15}, paraOk:1,
  m:{abs:1, quads:.5, triceps:.5, front_delts:.5}, tempo:'Hold, legs locked straight',
  setup:['Sit with legs straight on the floor or between parallettes, hands flat beside your upper thighs.','Lock your elbows and depress your shoulders strongly.'],
  cues:['Press down hard to lift your hips and both straight legs cleanly off the floor, forming a crisp L.','Keep your toes pointed and hold smoothly without shrugging.'],
  feel:'Total front-core, hip-flexor, and shoulder-girdle tension.',
  avoid:['Bending your knees or dropping your heels onto the floor.','Forcing wrists on the floor if parallettes feel better.'],
  why:'Iconic calisthenics core hold demonstrating real compression and straight-arm strength.',
  steps:['Hands beside hips on floor or parallettes, arms straight.','Push shoulders down and lift hips and both straight legs into an L.'],
  safety:_bs(['wrist'],{}), inc:_bi(1,0,0,0,1)},

dragon_flag_negative:{name:'Dragon flag negative', cat:'Core', eq:'bw', slot:'core', pillar:'bodyweight', zone:'floor', type:'reps', def:{sets:3,reps:4,wt:'bw'},
  tree:'core_lsit', tier:8, prereq:'floor_l_sit', unlock:null,
  m:{abs:1, obliques:.75, lats:.5}, tempo:'5 sec lower, tuck to reset',
  setup:['Lie on a sturdy bench (or floor holding a heavy anchor behind your head) and grip the sides behind your ears.','Keep your weight strictly on your upper back and shoulder blades—never on your neck.'],
  cues:['Lift into a candle position, brace your glutes and abs into a completely straight line, and lower slowly over 5 seconds without letting your hips bend.','Tuck your knees smoothly back up to reset cleanly.'],
  feel:'Relentless full-body anti-extension core tension from shoulders to toes.',
  avoid:['Piking at your hips or letting your lower back sag.','Loading your cervical neck instead of your upper back.'],
  why:'The pinnacle bodyweight anti-extension core progression.',
  steps:['Grip bench behind head, weight on shoulder blades.','Lower your straight body slowly over 5 seconds, then tuck back up to reset.'],
  safety:_bs(['back'],{sup:1,bone:1}), inc:_bi(0,0,0,0,0)},

/* ==================== 6B. ROTATION & BALANCE (`balance`, 2 tiers) ==================== */

side_plank_reach:{name:'Side plank reach-through', cat:'Core', eq:'bw', slot:'core2', pillar:'bodyweight', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:8,wt:'bw'},
  tree:'balance', tier:1, prereq:null, unlock:{sets:3,reps:10}, uni:1,
  m:{obliques:1, abs:.75, side_delts:.25}, tempo:'2 sec reach, 1 sec open',
  setup:['Set up in a strong forearm side plank with your elbow stacked right under your shoulder and hips lifted straight.','Reach your top arm toward the ceiling.'],
  cues:['Thread your top arm smoothly underneath your ribs, rotating your upper back while keeping your hips high.','Unwind cleanly back to the ceiling with control.'],
  feel:'Your bottom oblique bracing hard while your upper back rotates smoothly.',
  avoid:['Letting your bottom hip sag toward the floor.','Rushing the rotation with momentum.'],
  why:'Combines lateral core stability with controlled upper-back rotation.',
  steps:['Forearm side plank, hips lifted, top arm up.','Thread top arm smoothly under ribs, then open back up. Then the other side.'],
  safety:_bs(['shoulder'],{}), inc:_bi(0,1,0,1,1)},

crow_pose:{name:'Crow pose balance hold', cat:'Core', eq:'bw', slot:'core2', pillar:'bodyweight', zone:'floor', portable:1, type:'time', def:{sets:3,sec:10,wt:'bw'},
  tree:'balance', tier:2, prereq:'side_plank_reach', unlock:null, nc:1, paraOk:1,
  m:{abs:.75, forearms:.75, front_delts:.5, triceps:.5}, tempo:'Hold, eyes forward',
  setup:['Squat low with hands planted shoulder-width on the floor (or parallettes), fingers spread wide and a folded pillow ahead for confidence.','Nestle your knees high against the backs of your upper arms and look forward—not straight down.'],
  cues:['Shift your weight slowly forward into your fingertips until one foot, then both feet, float lightly off the floor.','Press your fingers into the floor to catch tiny balance shifts and breathe calmly.'],
  feel:'Focused core tuck, shoulder stacking, and fingertip balance control.',
  avoid:['Jumping your feet up instead of leaning smoothly forward.','Looking straight down between your hands (makes you tip forward).'],
  why:'Classic entry hand-balance skill that trains wrist control, core tuck, and body awareness without distorting lifting volume.',
  steps:['Hands flat, fingers wide, knees against backs of upper arms, eyes ahead.','Lean gently forward until toes float lightly and balance steadily.'],
  safety:_bs(['wrist'],{}), inc:_bi(0,0,0,0,1)}
};

/* ---------- Equipment requirements for new Pack B moves ---------- */
const NEED_SKILLS = {
  // Horizontal Push
  wall_push_up:{},
  incline_push_up:{need:[['bench','chair','table','step']]},
  eccentric_push_up:{},
  deficit_push_up:{},
  archer_push_up:{},
  pseudo_planche_push_up:{},
  // Vertical Push
  elevated_pike_push_up:{need:[['bench','chair','step']]},
  feet_elevated_pike_push_up:{need:[['bench','chair','step']]},
  wall_handstand_hold:{},
  wall_handstand_push_up:{},
  // Dips
  dip_support_hold:{need:[['dip_bar','chair','parallettes']]},
  foot_assisted_dip:{need:[['dip_bar','chair','bands']]},
  eccentric_bar_dip:{need:[['dip_bar','chair']]},
  parallel_bar_dip:{need:[['dip_bar']]},
  ring_dip:{need:[['rings']]},
  // Vertical Pull
  dead_hang:{need:[['pullup','rings']]},
  scapular_pull_up:{need:[['pullup','rings']]},
  band_assisted_pull_up:{need:[['pullup','rings'],['bands','step','chair','bench']]},
  eccentric_pull_up:{need:[['pullup','rings']]},
  chest_to_bar_pull_up:{need:[['pullup','rings']]},
  lsit_pull_up:{need:[['pullup','rings']]},
  archer_pull_up:{need:[['pullup','rings']]},
  // Horizontal Pull
  high_inverted_row:{need:[['rings','table','pullup','rack']]},
  mid_inverted_row:{need:[['rings','table','pullup','rack']]},
  feet_elevated_inverted_row:{need:[['pullup','table','rings','rack'],['bench','chair','step']]},
  archer_inverted_row:{need:[['rings','pullup','rack']]},
  front_lever_tuck_hold:{need:[['pullup','rings']]},
  // Single-Leg Squat
  assisted_split_squat:{},
  cossack_squat:{},
  shrimp_squat:{},
  box_pistol_squat:{need:[['bench','chair','step']]},
  assisted_pistol_squat:{},
  pistol_squat:{},
  // Posterior Chain
  feet_elevated_sl_bridge:{need:[['bench','chair','step']]},
  sliding_hamstring_curl:{need:[['sliders']]},
  eccentric_nordic_curl:{},
  // Core & L-Sit
  hollow_tuck_hold:{},
  seated_compression_lift:{},
  tuck_l_sit:{},
  one_leg_l_sit:{},
  floor_l_sit:{},
  dragon_flag_negative:{need:[['bench','table']]},
  // Balance
  side_plank_reach:{},
  crow_pose:{}
};

/* ---------- Upgrade 12 existing moves into unbroken skill trees (zero duplicates!) ---------- */
const EX_SKILL_UPGRADES = {
  push_up:{tree:'push_h', tier:4, prereq:'eccentric_push_up', unlock:{sets:3,reps:15}, paraOk:1, pillar:'bodyweight'},
  diamond_push_up:{tree:'push_h', tier:6, prereq:'deficit_push_up', unlock:{sets:3,reps:12}, pillar:'bodyweight'},
  decline_push_up:{tree:'push_h', tier:7, prereq:'diamond_push_up', unlock:{sets:3,reps:12}, paraOk:1, pillar:'bodyweight'},
  pike_push_up:{tree:'push_v', tier:2, prereq:'elevated_pike_push_up', unlock:{sets:3,reps:10}, paraOk:1, pillar:'bodyweight'},
  chin_up:{tree:'pull_v', tier:5, prereq:'eccentric_pull_up', unlock:{sets:3,reps:8}, pillar:'bodyweight'},
  pull_up:{tree:'pull_v', tier:6, prereq:'chin_up', unlock:{sets:3,reps:10}, pillar:'bodyweight'},
  inverted_row:{tree:'pull_h', tier:3, prereq:'mid_inverted_row', unlock:{sets:3,reps:12}, pillar:'bodyweight'},
  split_squat:{tree:'squat_uni', tier:2, prereq:'assisted_split_squat', unlock:{sets:3,reps:12}, pillar:'bodyweight'},
  glute_bridge:{tree:'hinge_bw', tier:1, prereq:null, unlock:{sets:3,reps:15}, pillar:'bodyweight'},
  single_leg_glute_bridge:{tree:'hinge_bw', tier:2, prereq:'glute_bridge', unlock:{sets:3,reps:12}, pillar:'bodyweight'},
  dead_bug:{tree:'core_lsit', tier:1, prereq:null, unlock:{sets:3,reps:12}, pillar:'bodyweight'},
  hollow_hold:{tree:'core_lsit', tier:3, prereq:'hollow_tuck_hold', unlock:{sets:3,sec:30}, pillar:'bodyweight'}
};
const NEED_SKILL_UPGRADES = {
  chin_up:{need:[['pullup','rings']]},
  pull_up:{need:[['pullup','rings']]},
  inverted_row:{need:[['pullup','table','rings','rack']]}
};

/* ---------- Slot additions & family dedup groups ---------- */
const SLOT_SKILLS = {
  hpush:['incline_push_up','wall_push_up','eccentric_push_up','deficit_push_up','archer_push_up','pseudo_planche_push_up','parallel_bar_dip','ring_dip'],
  vpush:['elevated_pike_push_up','feet_elevated_pike_push_up','wall_handstand_hold','wall_handstand_push_up'],
  triceps:['dip_support_hold','foot_assisted_dip','eccentric_bar_dip','parallel_bar_dip','ring_dip'],
  vpull:['scapular_pull_up','band_assisted_pull_up','eccentric_pull_up','chest_to_bar_pull_up','lsit_pull_up','archer_pull_up','dead_hang'],
  hpull:['mid_inverted_row','high_inverted_row','feet_elevated_inverted_row','archer_inverted_row','front_lever_tuck_hold'],
  squat:['assisted_split_squat','cossack_squat','shrimp_squat','box_pistol_squat','assisted_pistol_squat','pistol_squat'],
  single:['assisted_split_squat','cossack_squat','shrimp_squat','box_pistol_squat','assisted_pistol_squat','pistol_squat'],
  hinge:['feet_elevated_sl_bridge','sliding_hamstring_curl','eccentric_nordic_curl'],
  glutes:['feet_elevated_sl_bridge'],
  core:['hollow_tuck_hold','seated_compression_lift','tuck_l_sit','one_leg_l_sit','floor_l_sit','dragon_flag_negative'],
  core2:['side_plank_reach','hollow_tuck_hold','tuck_l_sit','one_leg_l_sit','floor_l_sit','crow_pose']
};

const FAM_SKILLS = {
  wall_push_up:'pushup', incline_push_up:'pushup', eccentric_push_up:'pushup', push_up:'pushup', deficit_push_up:'pushup',
  diamond_push_up:'pushup', decline_push_up:'pushup', archer_push_up:'pushup', pseudo_planche_push_up:'pushup',
  elevated_pike_push_up:'pike', pike_push_up:'pike', feet_elevated_pike_push_up:'pike', wall_handstand_hold:'pike', wall_handstand_push_up:'pike',
  dip_support_hold:'dip', foot_assisted_dip:'dip', eccentric_bar_dip:'dip', parallel_bar_dip:'dip', ring_dip:'dip',
  dead_hang:'pullup', scapular_pull_up:'pullup', band_assisted_pull_up:'pullup', eccentric_pull_up:'pullup',
  chest_to_bar_pull_up:'pullup', lsit_pull_up:'pullup', archer_pull_up:'pullup',
  high_inverted_row:'invrow', mid_inverted_row:'invrow', inverted_row:'invrow', feet_elevated_inverted_row:'invrow', archer_inverted_row:'invrow', front_lever_tuck_hold:'invrow',
  assisted_split_squat:'pistol', split_squat:'pistol', cossack_squat:'pistol', shrimp_squat:'pistol', box_pistol_squat:'pistol', assisted_pistol_squat:'pistol', pistol_squat:'pistol',
  feet_elevated_sl_bridge:'thr', sliding_hamstring_curl:'lcurl', eccentric_nordic_curl:'lcurl',
  hollow_tuck_hold:'hollow', hollow_hold:'hollow',
  tuck_l_sit:'lsit', one_leg_l_sit:'lsit', floor_l_sit:'lsit'
};

if(typeof EX!=='undefined'){
  for(const [k,u] of Object.entries(EX_SKILL_UPGRADES)) if(EX[k]) Object.assign(EX[k], u);
  Object.assign(EX, EX_SKILLS);
}
if(typeof NEED_MORE!=='undefined'){
  for(const [k,u] of Object.entries(NEED_SKILL_UPGRADES)) NEED_MORE[k]=Object.assign({}, NEED_MORE[k]||{}, u);
  Object.assign(NEED_MORE, NEED_SKILLS);
}
