/* ---------- next exercises: the "Moves coming later" groups ----------
   52 beginner-friendly moves for six groups, using bodyweight or common home gear:
     1. Yoga and Pilates (10 moves)              -> DISC.yoga
     2. Dance, ballet and barre (9 moves)        -> DISC.dance
     3. Athletic power and agility (9 moves)     -> DISC.athletic
     4. Upper-back rotation for golf (8 moves)   -> TRAIT.trot
     5. Rotational power for tennis (8 moves)    -> TRAIT.rotpow (also fits rotcore)
     6. Landing softly for court sports (8 moves)-> TRAIT.landing

   Same fields and calm, plain coaching tone as src/data.js and src/data_rec.js.
   - 3D poses (anim) are skipped here; add them when wiring into src/fig3d.js and build.py.
   - Holds, yoga poses, mobility drills, balance work and agility cardio use warm:1 and m:{}
     so they never inflate weekly muscle hard-set counts (per data/v2/IMPORT-NOTES.md).
   - NEED_NEXT uses only existing EQUIP keys from src/app/core.js.
   - pw:1 marks power and landing work: short, crisp sets of 5 to 8 that don't climb toward 15 or 20 reps (presc in auto.js).
     nc:1 marks moves that don't count toward weekly muscle set targets (jumps and landing drills), so they never take lifting volume.
   - risk flags knee, back and preg notes per move; RISK_NEXT collects IDs for LIMITS (core.js)
     and SUPINE / PRONE / JUMPS / PREG_CARE (stage.js). */

const EX_NEXT = {

/* ==================== 1. YOGA AND PILATES (10) ==================== */

yog_cat_cow:{name:'Cat-cow', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', type:'reps', def:{sets:1,reps:8,wt:'bw'},
  m:{}, hm:{lower_back:.5, upper_back:.5, abs:.25}, wk:['Spine','Upper back'], tempo:'Slow, with your breath',
  setup:['Start on your hands and knees: hands under shoulders, knees under hips.','Put a folded towel under your knees if the floor is hard.'],
  cues:['Breathe in, drop your belly gently, and lift your chest and gaze.','Breathe out, press the floor away, and round your back toward the ceiling.','Move slowly through the whole spine, one breath per shape.'],
  feel:'Your back and ribs loosening up smoothly.',
  avoid:['Forcing your lower back into a sharp arch.','Shrugging your shoulders up toward your ears.'],
  why:'Warms up your spine and pairs easy movement with slow breathing.',
  steps:['Hands and knees, back flat.','Breathe in and lift your chest gently.','Breathe out and round your back toward the ceiling.'],
  risk:{knee:'Kneeling on the floor can bother sore knees. Pad your knees or do this seated.'}},

yog_downward_dog:{name:'Downward dog', cat:'Stretch', ph:'warm', warm:1, eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:0,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'time', def:{sets:1,sec:30,wt:'bw'},
  m:{}, hm:{hamstrings:1, calves:.5, lats:.5, front_delts:.25}, wk:['Hamstrings','Shoulders and calves'], tempo:'Hold, breathe slowly',
  setup:['Start on your hands and knees, hands shoulder width and fingers spread wide.','Tuck your toes under.'],
  cues:['Lift your hips up and back so your body makes an upside-down V.','Press the floor away with your hands and let your head hang between your arms.','Keep your knees bent a little if your heels don\'t reach the floor.'],
  feel:'A long stretch down the back of your legs and through your shoulders.',
  avoid:['Locking your knees if it makes your back round.','Letting your shoulders slump toward your hands.'],
  why:'Opens your calves, hamstrings and shoulders all at once.',
  steps:['Hands flat, toes tucked.','Lift your hips up and back into an upside-down V, knees soft.'],
  risk:{preg:'Head-below-heart holds can cause dizziness or heartburn later in pregnancy. Rest your hands on a sturdy chair or wall instead.'}},

yog_warrior_1:{name:'Warrior I', cat:'Stretch', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'time', def:{sets:1,sec:30,wt:'bw'},
  m:{}, hm:{quads:1, glutes:.5, calves:.25}, wk:['Legs','Front of the hip'], tempo:'Hold, breathe slowly',
  setup:['Step one foot forward into a comfortable lunge stance.','Turn your back foot out slightly and press the whole back heel into the floor.'],
  cues:['Bend your front knee until it sits over your ankle.','Reach both arms overhead with your shoulders relaxed down.','Keep your ribs over your hips instead of leaning back.'],
  feel:'Your front thigh working and a stretch at the front of your back hip.',
  avoid:['Front knee caving inward.','Arching your lower back to reach higher.'],
  why:'Builds steady leg strength while opening the front of your hips and chest.',
  steps:['Lunge stance, back heel down, front knee over ankle.','Reach both arms overhead, shoulders relaxed. Then the other side.'],
  risk:{knee:'Holding a bent front knee can bother sore knees. Use a shorter, higher stance.', back:'Reaching overhead with tight hips can arch the lower back. Keep your ribs down.'}},

yog_warrior_2:{name:'Warrior II', cat:'Stretch', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'time', def:{sets:1,sec:30,wt:'bw'},
  m:{}, hm:{quads:1, adductors:.5, glutes:.5, side_delts:.25}, wk:['Legs','Inner thighs'], tempo:'Hold, breathe slowly',
  setup:['Take a wide stance with your front toes pointing straight ahead and your back foot turned out to the side.','Raise your arms out to shoulder height, palms down.'],
  cues:['Bend your front knee so it tracks straight over your middle toes.','Keep your torso tall right over your hips, not leaning forward.','Look softly over your front hand and breathe steadily.'],
  feel:'Your front thigh and inner thighs working, with your hips opening.',
  avoid:['Front knee rolling inward.','Shrugging your shoulders up.'],
  why:'Opens your hips and builds steady lower-body endurance.',
  steps:['Wide stance, front knee bent over your ankle, back leg straight.','Arms out to shoulder height, torso tall. Then the other side.'],
  risk:{knee:'Holding a bent front knee can irritate sore knees. Shorten your stance and don\'t sink as low.'}},

yog_tree_pose:{name:'Tree pose', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'time', def:{sets:1,sec:30,wt:'bw'},
  m:{}, hm:{glutes:.5, calves:.5, abs:.25}, wk:['Balance','Hips and ankles'], tempo:'Hold, steady breath',
  setup:['Stand tall near a wall or chair in case you need a light touch for balance.','Shift your weight onto one foot.'],
  cues:['Rest your other foot against your standing ankle with toes on the floor, or higher on your calf.','Never press your foot against the side of your knee joint.','Bring your hands to your chest and look at one still spot ahead.'],
  feel:'Your standing ankle, foot and outer hip making small adjustments to keep you steady.',
  avoid:['Pushing your foot into your knee.','Letting your standing hip jut out to the side.'],
  why:'Trains quiet single-leg balance and ankle steadiness.',
  steps:['Stand on one leg, other foot on your ankle or calf, never on your knee.','Hands at your chest, eyes on one still spot. Then the other side.'],
  risk:{preg:'Balance shifts as pregnancy progresses. Keep a hand near a wall or chair and keep your toes lightly on the floor.'}},

yog_supine_twist:{name:'Lying spinal twist', cat:'Stretch', ph:'cool', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'time', def:{sets:1,sec:30,wt:'bw'},
  m:{}, hm:{lower_back:1, obliques:.5, glutes:.5}, wk:['Lower back','Hips'], tempo:'Hold, breathe slowly',
  setup:['Lie on your back with your knees bent and feet flat on the floor.','Open your arms out to the sides like a T.'],
  cues:['Let both knees drop slowly together to one side.','Keep both shoulder blades heavy on the floor.','Breathe out slowly and let your hips settle.'],
  feel:'A gentle stretch along your lower back, side and outer hip.',
  avoid:['Forcing your knees to the floor if your opposite shoulder lifts.','Twisting into sharp back pain.'],
  why:'A calm way to unwind your back and hips at the end of a session.',
  steps:['On your back, arms out wide, knees bent.','Drop both knees gently to one side, shoulders flat. Then the other side.'],
  risk:{back:'End-range twisting can irritate a sensitive lower back. Put a pillow under your knees or skip if it pinches.', preg:'Done flat on your back with a deep twist. Skip from 20 weeks pregnant.'}},

yog_low_lunge:{name:'Low lunge', cat:'Stretch', ph:'cool', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'time', def:{sets:1,sec:30,wt:'bw'},
  m:{}, hm:{quads:1, glutes:.5}, wk:['Front of the hip','Thighs'], tempo:'Hold, breathe slowly',
  setup:['Kneel on one knee with your other foot flat in front of you, knee over ankle.','Put a folded towel under your back knee for comfort.'],
  cues:['Rest your hands on your front thigh or reach your arms gently up.','Squeeze your back glute and let your hips ease forward a little.','Keep your chest tall and breathe slowly.'],
  feel:'A stretch across the front of your back hip and thigh.',
  avoid:['Sinking so far forward that your lower back pinches.','Letting your front heel lift.'],
  why:'Opens tight hips from sitting, walking or running.',
  steps:['Back knee padded, front foot flat.','Ease your hips gently forward with your chest tall. Then the other side.'],
  risk:{knee:'Kneeling on the back knee and bending the front knee can bother sore knees. Pad well or do a standing split-stance stretch.'}},

pil_side_lying_leg:{name:'Side-lying leg lift', cat:'Legs', eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{glutes:1, adductors:.25, obliques:.25}, tempo:'1 sec up, pause, 2 sec down',
  setup:['Lie on your side with your bottom arm under your head and your top hand on the floor in front of you.','Bend your bottom knee slightly for balance and straighten your top leg in line with your body.'],
  cues:['Lift your top leg about hip height with your toes pointing straight ahead.','Pause a second at the top, then lower slowly without resting all the way down.','Keep your hips stacked straight up, not rolling backward.'],
  feel:'The side of your upper glute working steadily.',
  avoid:['Turning your toes toward the ceiling to lift higher.','Letting your waist collapse or your hips rock back.'],
  why:'Builds the outer hip muscles that steady your pelvis and knees with zero joint impact.',
  steps:['On your side, bottom knee bent, top leg straight.','Lift the top leg to hip height, toes forward, then lower slowly.']},

pil_hundred:{name:'Pilates hundred', cat:'Core', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'time', def:{sets:2,sec:45,wt:'bw'},
  m:{abs:1, obliques:.5}, tempo:'Small arm pulses, steady breath',
  setup:['Lie on your back with your knees bent over your hips (tabletop), or keep your feet flat on the floor to make it easier.','Rest your arms straight by your sides just above the floor.'],
  cues:['Curl your head and shoulder blades lightly off the floor, or keep your head down if your neck tires.','Pump your straight arms up and down in small, crisp pulses.','Breathe in for five pulses and out for five pulses while keeping your lower back pressed gently down.'],
  feel:'Deep steadiness across your whole stomach.',
  avoid:['Lower back lifting off the floor.','Straining your neck forward.'],
  why:'Builds deep core endurance while teaching you to breathe under tension.',
  steps:['On your back, knees in tabletop, shoulders lightly curled up.','Pump straight arms softly while breathing in for 5 and out for 5.'],
  risk:{back:'Holding the legs up can arch and strain a sensitive lower back. Keep your feet flat on the floor if your back lifts.', preg:'Lying on your back and curling up can cause belly doming and reduce blood flow from 20 weeks. Skip during pregnancy.'}},

pil_heel_slides:{name:'Pilates heel slides', cat:'Core', eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  m:{abs:1, obliques:.25}, tempo:'2 sec out, 2 sec back',
  setup:['Lie on your back with knees bent, feet flat and hip width apart.','Rest your hands lightly on your lower ribs or by your sides.'],
  cues:['Press your lower back gently into the floor and brace your stomach.','Breathe out and slide one heel slowly away until that leg is nearly straight.','Breathe in and draw the heel back in without letting your back arch or your hips shift.'],
  feel:'Quiet, steady work low in your stomach.',
  avoid:['Letting your lower back lift as the leg straightens.','Rushing the slide.'],
  why:'A gentle way to train deep core control before harder ab moves.',
  steps:['On your back, knees bent, lower back gently pressed down.','Slide one heel out slowly as you breathe out, then draw it back in.'],
  risk:{preg:'Done flat on your back. Skip from 20 weeks pregnant.'}},

/* ==================== 2. DANCE, BALLET AND BARRE (9) ==================== */

bal_barre_plie:{name:'Barre plié', cat:'Legs', eq:'bw', zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:12,wt:'bw'},
  m:{quads:1, adductors:.5, glutes:.5, calves:.25}, tempo:'2 sec down, 1 sec up',
  setup:['Stand side-on to a sturdy chair back or counter with one hand resting lightly on it.','Place your heels together and turn your toes out to a comfortable V, or take a wider stance.'],
  cues:['Keep your torso straight up and down as if sliding along a wall.','Bend your knees straight out over your middle toes while keeping your heels down.','Press through your whole foot and zip your inner thighs together as you stand.'],
  feel:'Your thighs, inner thighs and glutes working smoothly.',
  avoid:['Forcing your feet turned out further than your hips allow.','Letting your knees collapse inward or your heels lift.'],
  why:'Builds controlled leg strength, turnout and upright posture.',
  steps:['Light hand on a chair, heels together, toes turned out comfortably.','Bend your knees over your toes with a tall back, then stand smoothly.'],
  risk:{knee:'Turned-out knee bends can irritate sore knees. Use a smaller turnout and stop halfway down.'}},

bal_barre_squat_pulse:{name:'Wide plié hold and pulse', cat:'Legs', eq:'one', zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'time', def:{sets:3,sec:30,wt:'bw'},
  m:{quads:1, adductors:1, glutes:.5}, tempo:'Small, smooth pulses',
  setup:['Take a wide stance with your toes turned out comfortably.','Rest a hand lightly on a chair back, or hold one light dumbbell at your chest if you have one.'],
  cues:['Sit straight down until your thighs feel working, knees pointing over your toes.','Stay tall through your chest and ribs.','Move up and down just an inch or two in slow, controlled pulses.'],
  feel:'A deep burn in your inner thighs and the front of your thighs.',
  avoid:['Bouncing fast at the bottom.','Leaning your chest forward.'],
  why:'Builds inner-thigh and quad endurance with light weight or none.',
  steps:['Wide turned-out stance, knees over toes, torso tall.','Hold low and pulse smoothly an inch or two.'],
  risk:{knee:'Sustained bent-knee pulsing can bother sore knees. Stand higher or swap for straight-leg work.'}},

bal_releve_pointe_prep:{name:'Barre heel raise', cat:'Legs', eq:'bw', zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{calves:1}, tempo:'1 sec up, pause 1, 2 sec down',
  setup:['Face a sturdy chair back or counter with both hands resting lightly on it.','Stand tall with your feet hip width and parallel, or heels together with toes turned out slightly.'],
  cues:['Rise smoothly onto the balls of your feet, weight centered over your big and second toes.','Keep your ankles straight so they don\'t roll outward.','Pause a second at the top, then lower slowly all the way down.'],
  feel:'Your calves and the small muscles of your feet and ankles.',
  avoid:['Rolling out onto your pinky toes.','Dropping back down fast.'],
  why:'Strengthens your calves and ankles for steady balance and graceful movement.',
  steps:['Light hands on a chair, stand tall.','Rise smoothly onto the balls of your feet, pause, then lower slowly.']},

bal_tendu_degage:{name:'Barre foot slide', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:10,wt:'bw'},
  m:{}, hm:{calves:.5, adductors:.5, quads:.25}, wk:['Feet and ankles','Inner thighs'], tempo:'Smooth out, smooth back',
  setup:['Stand side-on to a sturdy chair back or counter with one hand resting lightly on it.','Stand tall with your heels close and toes turned out slightly.'],
  cues:['Slide your outside foot smoothly along the floor straight ahead until your toes point lightly on the floor.','Keep your standing leg tall and your hips level.','Draw the foot smoothly back to the start, then repeat to the side if you like.'],
  feel:'The arch of your foot, your inner thighs and your standing hip working quietly.',
  avoid:['Sinking your weight into your standing hip.','Gripping the chair hard.'],
  why:'Wakes up your feet, ankles and hip control without any impact.',
  steps:['Light hand on a chair, stand tall.','Slide one foot smoothly out along the floor to a light toe point, then draw it back.']},

bal_rond_de_jambe:{name:'Barre leg circles', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:8,wt:'bw'},
  m:{}, hm:{glutes:.5, adductors:.5, quads:.25}, wk:['Hips','Inner thighs'], tempo:'Slow and smooth',
  setup:['Stand side-on to a sturdy chair back or counter with one hand resting lightly on it.','Stand tall on your inside leg with a soft, unlocked knee.'],
  cues:['Slide your outside foot forward along the floor, then trace a smooth half-circle out to the side and behind you.','Bring it gently back to the middle without letting your hips twist.','Keep the circle small and steady.'],
  feel:'Your hip joint moving smoothly and your standing glute holding you upright.',
  avoid:['Swinging your torso to make the circle bigger.','Leaning heavily on the chair.'],
  why:'Builds smooth hip mobility and standing stability.',
  steps:['Light hand on a chair, tall on your inside leg.','Trace a smooth half-circle on the floor with your outside toes, front to side to back.']},

bal_arabesque_lift:{name:'Standing barre glute lift', cat:'Legs', eq:'bw', uni:1, zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{glutes:1, hamstrings:.5, lower_back:.25}, tempo:'1 sec up, squeeze 1, 2 sec down',
  setup:['Face a sturdy chair back or counter with both hands resting lightly on it.','Stand tall with a slight bend in your standing knee and extend your other leg straight behind you, toes touching the floor.'],
  cues:['Squeeze your glute to lift the straight back leg a few inches off the floor.','Keep your torso tall and your lower back still.','Pause a second, then lower until your toes lightly tap the floor.'],
  feel:'Your glute and the back of your lifted leg, plus your standing hip.',
  avoid:['Arching your lower back to lift the leg higher.','Twisting your hips open to the side.'],
  why:'Targets your glutes and posture with a small, controlled movement.',
  steps:['Hands light on a chair, one leg straight behind you.','Lift the back leg a few inches by squeezing your glute, then lower slowly.'],
  risk:{back:'Lifting too high arches the lower back. Keep the lift small and stop before your waist moves.'}},

bal_turnout_clamshell:{name:'Turnout clamshell', cat:'Legs', eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{glutes:1, adductors:.25}, tempo:'1 sec up, pause 1, 2 sec down',
  setup:['Lie on your side with your hips and knees bent about 45 degrees and your feet stacked together.','Add a light loop band just above your knees later if you want more challenge.'],
  cues:['Keep your heels touching and lift your top knee open like a clamshell.','Stop before your top hip rolls backward.','Pause a second at the top, then lower slowly.'],
  feel:'Deep in the back and outer part of your top hip.',
  avoid:['Rolling your whole pelvis backward to open wider.','Rushing through the reps.'],
  why:'Strengthens the deep hip rotators behind healthy turnout and steady knees.',
  steps:['On your side, knees bent and feet together.','Open your top knee without rolling your hips back, pause, then lower.']},

bal_center_balance:{name:'Passé balance hold', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'time', def:{sets:1,sec:25,wt:'bw'},
  m:{}, hm:{calves:.5, glutes:.5, abs:.25}, wk:['Balance','Ankles and hips'], tempo:'Hold, steady breath',
  setup:['Stand tall near a chair or wall with your arms softly curved in front of your ribs.','Shift your weight cleanly onto one foot.'],
  cues:['Slide your other toes lightly up to your standing ankle or just below your knee, knee pointing gently out.','Grow tall through the crown of your head and tighten your standing glute.','Touch the chair lightly whenever you need to reset.'],
  feel:'Your standing ankle, glute and core working quietly to keep you tall.',
  avoid:['Sinking down into your standing hip.','Holding your breath.'],
  why:'Builds calm center balance and upright posture.',
  steps:['Stand tall on one leg, other toes resting lightly by your ankle or calf.','Arms softly curved, hold steady. Then the other side.'],
  risk:{preg:'Balance shifts during pregnancy. Keep a hand resting lightly on a chair or wall.'}},

bal_foot_doming:{name:'Arch lift', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:10,wt:'bw'},
  m:{}, hm:{calves:.5}, wk:['Feet','Ankles'], tempo:'Hold 3 sec, relax',
  setup:['Sit in a chair (or stand tall) with bare or socked feet flat on the floor.'],
  cues:['Keep your toes long and flat on the floor without curling them.','Gently draw the ball of your foot toward your heel so your arch lifts slightly like a small dome.','Hold for 3 seconds, then relax completely.'],
  feel:'A gentle tightening along the underside of your foot.',
  avoid:['Scrunching or gripping the floor with your toes.','Lifting your heel or rolling onto the outside edge of your foot.'],
  why:'Wakes up the small muscles that support your arch, ankles and balance.',
  steps:['Foot flat on the floor, toes relaxed and long.','Gently lift your arch without curling your toes, hold 3 seconds, then relax.']},

/* ==================== 3. ATHLETIC POWER AND AGILITY (9) ==================== */

ply_squat_jump:{pw:1, nc:1, name:'Squat jump', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  m:{quads:1, glutes:1, calves:.5}, tempo:'Explosive up, soft landing, reset',
  setup:['Stand with your feet about shoulder width apart, arms relaxed by your sides.'],
  cues:['Drop into a quick quarter-to-half squat as your arms swing back.','Drive up fast through your feet and swing your arms overhead into a comfortable jump.','Land quietly on the balls of your feet, let your heels down, bend your knees and hips, then pause a second before the next rep.'],
  feel:'Quick power through your thighs, glutes and calves.',
  avoid:['Landing stiff-legged or loud.','Letting your knees cave inward on takeoff or landing.'],
  why:'Builds lower-body spring and power using just your bodyweight.',
  steps:['Quarter squat, arms back.','Jump straight up, then land softly with bent knees and reset.'],
  risk:{knee:'Jumping and landing load the knees. Keep jumps low or swap for quick step-ups if knees ache.', back:'Hard, stiff landings send shock up the lower back.', preg:'Jumping exercise. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

ply_broad_jump:{pw:1, nc:1, name:'Standing broad jump', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:5,wt:'bw'},
  m:{glutes:1, quads:1, hamstrings:.5, calves:.5}, tempo:'Explosive out, stick landing, reset',
  setup:['Stand tall with your feet hip width apart and clear floor space in front of you.'],
  cues:['Push your hips back into a quarter squat and swing your arms behind you.','Jump forward a comfortable distance (start small while you learn), swinging your arms ahead.','Land softly on both feet with knees bent and hips back, freeze for a second, then stand and walk back.'],
  feel:'Your glutes and legs driving you forward, then catching you smoothly.',
  avoid:['Jumping so far you stumble forward on landing.','Knees collapsing inward when you catch yourself.'],
  why:'Builds forward athletic power from your hips and legs.',
  steps:['Hips back, arms swung behind you.','Jump forward comfortably, land quietly with hips back, and freeze.'],
  risk:{knee:'Forward landing puts braking force on the knees.', back:'Fast hip drive and landing shock can irritate a sore lower back.', preg:'Jumping exercise. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

ply_lateral_skater:{pw:1, nc:1, name:'Skater hop', cat:'Legs', eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:8,wt:'bw'},
  m:{glutes:1, quads:.5, calves:.5, adductors:.25}, tempo:'Hop, stick 1 sec, switch',
  setup:['Stand with knees slightly bent and room to step or hop side to side.'],
  cues:['Push off your right foot to hop sideways onto your left foot, swinging your arms naturally.','Land softly with a bent knee and hips back, letting your trailing foot tap behind you for balance if needed.','Hold steady for a second before hopping back to the other side.'],
  feel:'Your outer glutes and legs pushing sideways and catching your balance.',
  avoid:['Rushing side to side without control.','Knee caving inward as you land.'],
  why:'Trains side-to-side power and single-leg stability.',
  steps:['Soft knees, push off sideways onto the other foot.','Land quietly, steady yourself for a second, then hop back.'],
  risk:{knee:'Side-to-side single-leg landings challenge knee stability. Step instead of hop if knees feel sore.', preg:'Jumping and lateral impact. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

ply_box_jump:{pw:1, nc:1, name:'Low step jump', cat:'Legs', eq:'bw', zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:5,wt:'bw'},
  m:{quads:1, glutes:1, calves:.5}, tempo:'Explosive up, step down',
  setup:['Stand facing a sturdy low step or box (about 6 to 12 inches to start), a short step back.'],
  cues:['Dip into a quarter squat and swing your arms back.','Jump smoothly onto the center of the step with both feet.','Land softly in a partial squat, stand tall, and always step back down one foot at a time.'],
  feel:'Spring in your legs with a gentler landing than jumping on flat ground.',
  avoid:['Jumping backward off the step.','Using a box so high you have to tuck your knees to your chest.'],
  why:'Builds vertical jump power while keeping landing impact lower.',
  steps:['Face a low sturdy step, quarter squat.','Jump up onto the center of the step, land softly, then step down.'],
  risk:{knee:'Explosive takeoff and landing can aggravate sore knees.', preg:'Jumping and trip risk on a step. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

ath_pogo_hop:{pw:1, nc:1, name:'Mini pogo hops', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:12,wt:'bw'},
  m:{calves:1, quads:.25}, tempo:'Quick, light bounces',
  setup:['Stand tall with feet hip width, knees almost straight (not locked), hands on hips or arms loose.'],
  cues:['Make tiny, quick hops straight up and down from your ankles, just an inch or two off the floor.','Stay on the balls of your feet and keep your landings quiet and springy.','Keep your torso tall without folding at the waist.'],
  feel:'Elastic spring in your calves and feet.',
  avoid:['Letting your heels slam down between hops.','Bending deeply into a squat each rep.'],
  why:'Trains springy calves and ankles for running, jumping and quick cuts.',
  steps:['Stand tall, knees soft.','Make tiny, light hops from your ankles, staying quiet on the balls of your feet.'],
  risk:{knee:'Repeated bouncing impact can bother sore knees.', preg:'Jumping exercise. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

ath_lateral_shuffle:{name:'Side shuffle', cat:'Cardio', ph:'cardio', warm:1, cardio:1, lo:1, kind:'int', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'time', def:{sets:4,sec:30,wt:'bw'},
  m:{}, hm:{quads:.5, glutes:.5, adductors:.5, calves:.5}, wk:['Agility','Legs'], tempo:'Quick steps, stay low',
  setup:['Clear 6 to 10 feet of space side to side.','Stand in a light athletic stance: knees soft, hips back slightly, hands up.'],
  cues:['Push off your outside foot and take two or three quick side steps without crossing your feet.','Plant softly, then shuffle back the other way.','Stay at a steady, low height instead of bobbing up and down.'],
  feel:'Your legs, outer hips and breathing picking up quickly.',
  avoid:['Crossing one foot over the other.','Clicking your heels together or standing straight up.'],
  why:'Builds side-to-side footwork and quick direction changes with low impact.',
  steps:['Light athletic stance, knees bent.','Shuffle two or three quick steps to one side, then back, without crossing your feet.'],
  risk:{knee:'Quick side-to-side stopping can bother sore or unstable knees. Slow the pace down if needed.', preg:'Keep the pace smooth and conversational rather than all-out bursts, or swap for brisk walking.'}},

ath_fast_feet:{name:'Quick feet', cat:'Cardio', ph:'cardio', warm:1, cardio:1, kind:'int', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'time', def:{sets:4,sec:20,wt:'bw'},
  m:{}, hm:{calves:.5, quads:.5}, wk:['Footwork','Heart and lungs'], tempo:'Fast, light steps',
  setup:['Stand in a light athletic stance with feet hip width and knees slightly bent.'],
  cues:['Run in place with tiny, fast steps on the balls of your feet, lifting each foot just an inch off the floor.','Pump your arms gently in rhythm.','Stay light and quiet, keeping your hips steady.'],
  feel:'Your calves firing fast and your heart rate climbing right away.',
  avoid:['Stomping loudly on the floor.','Holding your breath.'],
  why:'Trains quick footwork and fast reaction speed in a tiny space.',
  steps:['Light athletic stance, knees soft.','Take tiny, fast steps in place on the balls of your feet.'],
  risk:{knee:'Fast repeated impact can bother sore knees.', preg:'Hard interval bursts and quick bouncing. Swap for brisk marching in place during pregnancy and early postpartum.'}},

ath_explosive_step_up:{pw:1, nc:1, name:'Quick step-up', cat:'Legs', eq:'bw', uni:1, zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:8,wt:'bw'},
  m:{quads:1, glutes:1, calves:.5}, tempo:'Fast drive up, controlled step down',
  setup:['Stand facing a sturdy low step or bench and place your whole right foot flat on top.'],
  cues:['Drive firmly through your top foot to stand up quickly, bringing your other knee up to hip height.','Stay balanced on the top foot (no need to leave the step).','Step back down slowly with control and reset before the next rep.'],
  feel:'Your front thigh and glute driving you upward with speed.',
  avoid:['Pushing hard off the floor foot instead of the top leg.','Top knee caving inward.'],
  why:'A lower-impact way to build single-leg power without jumping.',
  steps:['Whole foot on a sturdy step.','Drive up fast to bring the other knee high, then step down slowly.'],
  risk:{knee:'Forceful pushing through a bent knee can bother sore knees. Use a lower step.', preg:'Keep your standing foot planted without hopping and stay near a wall for balance.'}},

ath_db_push_press:{pw:1, name:'Dumbbell push press', cat:'Push', eq:'pair', zone:'db', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:8,wt:'15'},
  m:{front_delts:1, side_delts:.5, triceps:.5, quads:.5, glutes:.25}, tempo:'Quick dip and drive, 2 sec down',
  setup:['Stand tall with feet hip width, holding a pair of dumbbells at shoulder height, palms facing in or slightly forward.','Brace your stomach and keep your ribs down.'],
  cues:['Make a quick, shallow dip of a few inches with your knees, torso upright.','Drive straight up through your legs and use that momentum to press the dumbbells overhead.','Lower the weights smoothly back to your shoulders and reset before the next rep.'],
  feel:'Your legs starting the drive and your shoulders finishing the press.',
  avoid:['Leaning back as the weights go up.','Dropping into a deep squat instead of a crisp shallow dip.'],
  why:'Connects lower-body power to an overhead press so your whole body moves together.',
  steps:['Dumbbells at shoulders, stand tall.','Quick shallow knee dip, drive up to press overhead, then lower slowly.'],
  risk:{knee:'The quick dip-and-drive loads the knees slightly.', back:'Driving weight overhead can arch the lower back if your core relaxes.', preg:'Fast overhead momentum; from 20 weeks keep weights steady or swap to a controlled seated press.'}},

/* ==================== 4. UPPER-BACK ROTATION FOR GOLF (8) ==================== */

mob_thoracic_open_book:{name:'Open book', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:8,wt:'bw'},
  m:{}, hm:{upper_back:1, chest:.5, obliques:.25}, wk:['Upper back','Chest'], tempo:'Slow open, pause, return',
  setup:['Lie on your side with your knees bent up to hip height and stacked together.','Reach both arms straight out in front of your chest, palms together.'],
  cues:['Keep your knees pressed together on the floor (a pillow between them helps).','Lift your top arm and sweep it up and across toward the floor behind you, letting your chest and eyes follow.','Breathe out in the open stretch for a second, then close back smoothly.'],
  feel:'Your upper back rotating and your chest opening wide.',
  avoid:['Letting your top knee slide back off the bottom knee.','Forcing your hand to touch the floor if your shoulder pulls.'],
  why:'Frees up upper-back turn while keeping your lower back still, which helps a smooth golf backswing.',
  steps:['On your side, knees bent and stacked, arms straight ahead.','Sweep your top arm open behind you while keeping your knees together, then return.']},

mob_golf_hip_tspine:{name:'Golf-stance torso turns', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:10,wt:'bw'},
  m:{}, hm:{upper_back:1, obliques:.5, glutes:.25}, wk:['Upper back','Hips'], tempo:'Smooth and controlled',
  setup:['Stand with feet shoulder width, knees soft, and cross your arms over your chest.','Hinge slightly forward from your hips into an easy golf posture with a flat back.'],
  cues:['Keep your hips as quiet as you can and turn your chest smoothly to one side, then the other.','Let your head stay steady, eyes looking down toward an imaginary ball.','Turn only as far as your upper back allows without rounding.'],
  feel:'Your upper back and ribcage turning smoothly above steady hips.',
  avoid:['Swaying your hips side to side.','Rounding your lower back.'],
  why:'Trains upper-back turn right in the posture you use on the course.',
  steps:['Slight hip hinge, arms crossed on chest.','Turn your chest smoothly side to side while keeping your hips quiet.'],
  risk:{back:'Holding a forward hinge while turning can bother a sore lower back. Stand taller if your back pulls.'}},

mob_worlds_greatest:{name:'Lunge with reach', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, inc:{seated_ok:0,one_arm_ok:0,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:5,wt:'bw'},
  m:{}, hm:{glutes:.5, hamstrings:.5, upper_back:.5, chest:.25}, wk:['Hips','Upper back'], tempo:'Slow and unhurried',
  setup:['Step one foot forward into a long lunge and place your opposite hand on the floor (or on a sturdy chair or bench) inside your front foot.','Rest your back knee on a folded towel if that feels better.'],
  cues:['Keep your back long and turn your chest toward your front leg.','Reach your free hand straight up toward the ceiling, eyes following your hand.','Pause a breath at the top, bring your hand back down, and repeat.'],
  feel:'Your hips opening and your upper back turning cleanly.',
  avoid:['Forcing your hand to the floor if it makes your back round. Use a chair or bench instead.','Rushing the twist.'],
  why:'Opens your hips and upper back together before swinging or training.',
  steps:['Long lunge, inside hand planted on the floor or a chair.','Turn your chest toward your front knee and reach the other arm up.'],
  risk:{knee:'Deep lunge position can bother sore knees. Put your back knee on a pad or use a higher hand support.', preg:'Deep closed lunge and twisting can crowd the belly later in pregnancy. Swap for open book or seated turns.'}},

rot_thread_the_needle:{name:'Thread the needle', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, inc:{seated_ok:0,one_arm_ok:0,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:6,wt:'bw'},
  m:{}, hm:{upper_back:1, rear_delts:.5, lats:.25}, wk:['Upper back','Shoulders'], tempo:'Slow, with your breath',
  setup:['Start on your hands and knees with hands under shoulders and knees under hips.','Pad your knees with a folded towel if the floor is hard.'],
  cues:['Slide one hand palm-up along the floor under your other arm, letting your shoulder and temple lower toward the mat.','Breathe out into the gentle stretch across your upper back.','Press through your planted hand to come back up, then repeat.'],
  feel:'A gentle unwinding across your upper back and the back of your shoulder.',
  avoid:['Shifting your hips far to the side.','Forcing your shoulder to the floor if it feels tight.'],
  why:'Loosens a stiff upper back and shoulder blades with very little strain.',
  steps:['Hands and knees, hips steady.','Slide one arm under your chest, lower your shoulder gently, then return.'],
  risk:{knee:'Kneeling on hands and knees can bother sore knees. Pad under your knees or do seated turns.'}},

rot_quadruped_twist:{name:'Hands-and-knees upper-back twist', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:0,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:8,wt:'bw'},
  m:{}, hm:{upper_back:1, obliques:.5}, wk:['Upper back','Rotation'], tempo:'2 sec up, pause, 2 sec down',
  setup:['Start on your hands and knees, then sit your hips halfway back toward your heels so your lower back stays locked.','Place one hand lightly behind your head.'],
  cues:['Press your planted hand gently into the floor.','Rotate your chest and lifted elbow up toward the ceiling as far as your upper back goes comfortably.','Lower your elbow back toward your planted wrist and repeat.'],
  feel:'Your mid and upper back turning while your hips stay completely still.',
  avoid:['Pulling on your neck with your hand.','Letting your hips twist along with your shoulders.'],
  why:'Locks out your lower back so every degree of turn comes from your upper back.',
  steps:['Hands and knees, hips slightly back, one hand behind your head.','Turn your chest and elbow smoothly toward the ceiling, then lower back.'],
  risk:{knee:'Sitting back on bent knees can bother sore knees. Keep hips over knees with a pad, or do seated turns.'}},

rot_seated_chair_twist:{name:'Seated upper-back turn', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:8,wt:'bw'},
  m:{}, hm:{upper_back:1, obliques:.5}, wk:['Upper back','Rotation'], tempo:'Smooth, pause 1 sec',
  setup:['Sit tall near the front of a sturdy chair or bench with feet flat and knees squeezed lightly together (a pillow between your knees helps).','Cross your arms over your chest.'],
  cues:['Keep your knees completely even so neither one slides forward.','Breathe out and turn your chest and shoulders smoothly to one side.','Pause for a second, return to the middle, and repeat.'],
  feel:'A clean turn through your upper back and ribs.',
  avoid:['Slumping as you turn.','Letting one knee slide ahead of the other.'],
  why:'An easy, knee-friendly way to build upper-back rotation anywhere.',
  steps:['Sit tall, knees together, arms crossed over your chest.','Turn your chest smoothly to one side without letting your knees shift, then return.']},

rot_wall_open_book:{name:'Standing wall windmill', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:1,reps:6,wt:'bw'},
  m:{}, hm:{upper_back:1, chest:.5, front_delts:.25}, wk:['Upper back','Shoulders'], tempo:'Slow big arc',
  setup:['Stand side-on about a foot from a wall, feet hip width, with both arms reaching straight ahead at shoulder height.'],
  cues:['Keep your inside hip gently steady and your knees soft.','Sweep your inside arm up along the wall, overhead and behind you in a big smooth arc, turning your chest to follow it.','Trace the same arc slowly back to the start.'],
  feel:'Your upper back, ribs and front shoulder opening together.',
  avoid:['Turning your hips away from the front.','Forcing your arm against the wall if your shoulder pinches. Step slightly further out.'],
  why:'Builds overhead reach and upper-back rotation standing up, with zero floor kneeling.',
  steps:['Stand side-on to a wall, arms straight ahead.','Sweep your inside arm up and back along the wall as your chest turns, then return.']},

rot_band_archer:{name:'Band archer pull', cat:'Pull', eq:'band', uni:1, zone:'floor', portable:1, inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:12,wt:'bw'},
  m:{upper_back:1, rear_delts:.5, obliques:.5, lats:.25}, tempo:'1 sec pull, pause 1, 2 sec return',
  setup:['Stand tall holding a light resistance band in front of your chest with straight arms, hands shoulder width.'],
  cues:['Keep your lead arm straight and steady in front of you.','Pull the other hand back like drawing a bowstring, letting your chest and upper back rotate smoothly with the elbow.','Keep your hips facing forward, pause a second, then return slowly.'],
  feel:'Between your shoulder blades, the back of your pulling shoulder and your upper-back muscles.',
  avoid:['Shrugging your shoulders up.','Twisting your hips instead of your upper back.'],
  why:'Adds light strength to your upper-back turn so you keep that mobility under load.',
  steps:['Hold a light band straight in front of your chest.','Draw one elbow back like a bowstring as your chest turns, hips forward, then return.']},

/* ==================== 5. ROTATIONAL POWER FOR TENNIS (8) ==================== */

rot_shadow_swing:{name:'Shadow swing drive', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:2,reps:10,wt:'bw'},
  m:{}, hm:{obliques:1, glutes:.5, front_delts:.25}, wk:['Rotation','Hips and core'], tempo:'Smooth load, crisp turn',
  setup:['Stand in an athletic side-on stance with knees soft and hands clasped loosely in front of your back hip.'],
  cues:['Push off your back foot, let your back heel pivot, and turn your hips first.','Let your chest and arms follow smoothly across your body like an easy forehand swing.','Reset with control before the next rep.'],
  feel:'Power starting in your legs and hips and flowing through your waist.',
  avoid:['Keeping your back foot glued flat so your knee or lower back twists alone.','Swinging wildly off balance.'],
  why:'Teaches the ground-up hip-to-torso timing behind a crisp racquet swing.',
  steps:['Side-on athletic stance, hands by your back hip.','Pivot your back heel, turn your hips, and sweep your hands smoothly across.'],
  risk:{back:'Snappy twisting can bother a sore lower back. Slow down and let your back foot pivot freely.', preg:'Keep the turn smooth and moderate rather than sharp and explosive.'}},

rot_step_pivot_drive:{pw:1, name:'Step-and-pivot drive', cat:'Core', eq:'one', uni:1, zone:'db', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:8,wt:'10'},
  m:{obliques:1, glutes:.5, quads:.5, abs:.5}, tempo:'Quick drive, controlled return',
  setup:['Stand tall holding one light dumbbell with both hands at chest height (or clasp your hands with no weight).'],
  cues:['Take a short step slightly forward onto your lead foot, loading that hip.','Pivot your back foot and turn your hips and chest briskly toward the lead side, pressing your hands slightly forward.','Stop smoothly with your core braced, then step back and reset.'],
  feel:'Your hips, glutes and obliques working together to start and stop the turn.',
  avoid:['Twisting your knee while your back foot stays planted.','Letting the weight pull you off balance.'],
  why:'Trains both generating and braking rotational power on your feet.',
  steps:['Hold one light weight at your chest.','Step, pivot your back foot, and turn briskly through your hips and core, then reset.'],
  risk:{knee:'Pivoting requires the back foot to turn freely so the knee doesn\'t torque.', back:'Loaded twisting can irritate a sore lower back. Brace your core and use light weight.', preg:'Fast loaded twisting; from 20 weeks slow down and keep weight light or bodyweight.'}},

rot_db_chop:{pw:1, name:'Dumbbell high-to-low chop', cat:'Core', eq:'one', uni:1, zone:'db', inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'10'},
  m:{obliques:1, abs:.5, lats:.25, glutes:.5}, tempo:'Crisp chop down, 2 sec return',
  setup:['Stand with feet wider than hip width, holding one light dumbbell with both hands (or no weight).','Start with the weight raised outside one shoulder, arms mostly straight.'],
  cues:['Brace your stomach and pull the weight diagonally down across your body toward your opposite outer hip.','Bend your knees a little and pivot your back foot as you turn.','Control the weight back up to the starting shoulder without arching your back.'],
  feel:'Your obliques, abs and hips driving the diagonal chop.',
  avoid:['Rounding your lower back at the bottom.','Using a weight so heavy your arms yank your back around.'],
  why:'Builds diagonal rotational power for serves, overheads and high balls.',
  steps:['Hold one light weight outside one shoulder.','Chop diagonally down across to the opposite hip while pivoting your back foot, then return.'],
  risk:{back:'Loaded diagonal bending and twisting can aggravate a sore lower back. Keep your back flat and weight light.', preg:'Loaded trunk twisting; keep turns gentle, slow and light from 20 weeks.'}},

rot_db_lift:{pw:1, name:'Dumbbell low-to-high lift', cat:'Core', eq:'one', uni:1, zone:'db', inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'10'},
  m:{obliques:1, glutes:.5, front_delts:.5, abs:.5}, tempo:'Crisp drive up, 2 sec lower',
  setup:['Stand with feet wider than hip width, holding one light dumbbell with both hands (or no weight).','Hinge slightly with soft knees and start with the weight outside one hip.'],
  cues:['Push through your legs, pivot your back foot, and swing the weight smoothly up and across to above your opposite shoulder.','Stand tall at the top with your ribs down and glutes squeezed.','Lower back down across your body with control.'],
  feel:'Your hips, obliques and shoulders working from low to high.',
  avoid:['Leaning backward at the top.','Twisting from your lower back instead of pivoting your feet and hips.'],
  why:'Mirrors the low-to-high hip drive of a tennis forehand or backhand.',
  steps:['Slight hip hinge, one light weight outside one hip.','Pivot and drive it smoothly up and across past your opposite shoulder, then lower slowly.'],
  risk:{back:'Twisting up from a hinge under load can irritate a sore lower back.', preg:'Fast loaded twisting; slow the tempo and keep weight light or steady from 20 weeks.'}},

rot_half_kneel_chop:{pw:1, name:'Half-kneeling chop', cat:'Core', eq:'one', uni:1, zone:'db', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'10'},
  m:{obliques:1, abs:.5, front_delts:.25}, tempo:'1 sec across, 2 sec return',
  setup:['Kneel on one knee (pad it with a folded towel) with your other foot flat in front of you.','Hold one light dumbbell with both hands outside your upper shoulder on the front-leg side (or use no weight).'],
  cues:['Squeeze the glute of your back leg so your hips stay facing straight ahead.','Pull the weight diagonally down across your body toward your opposite hip.','Return smoothly to the top without letting your torso wobble.'],
  feel:'Your obliques and abs working hard while your hips stay locked in place.',
  avoid:['Swaying side to side.','Arching your lower back.'],
  why:'Teaches clean core rotation when your hips can\'t cheat.',
  steps:['Half-kneeling, hips square, weight outside the front-leg shoulder.','Pull diagonally down to the opposite hip, then return slowly.'],
  risk:{knee:'Kneeling on one knee can bother sore knees. Pad the knee well or do the standing chop.', back:'Loaded twisting; keep the weight light and your spine tall.', preg:'Loaded twisting; keep the turn smooth and modest from 20 weeks.'}},

rot_band_chop:{name:'Quick band chop', cat:'Core', eq:'band', uni:1, zone:'floor', portable:1, inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  m:{obliques:1, abs:.5, lats:.25, glutes:.25}, tempo:'Crisp pull, 2 sec return',
  setup:['Anchor a resistance band above shoulder height (top of a closed door or high post) and stand side-on to it.','Hold the band with both hands, arms long, stepping out until there is light tension.'],
  cues:['Keep your arms mostly straight and turn your hips and chest briskly to pull the band diagonally down across your body.','Pivot your back heel so your hips turn smoothly with you.','Control the band slowly back to the start without letting it snap you back.'],
  feel:'Your obliques and core driving the pull and braking the return.',
  avoid:['Pulling only with your arms while your torso stays frozen.','Letting the band yank your shoulders back.'],
  why:'Lets you train crisp rotational speed safely with elastic tension.',
  steps:['High band anchor, stand side-on with arms long.','Pivot and pull diagonally down across your body, then return slowly.'],
  risk:{back:'Fast rotation under tension can bother a sore lower back. Pivot your feet and brace your abs.', preg:'Fast twisting; slow down to a steady pace during pregnancy.'}},

rot_band_lift:{name:'Quick band low-to-high swing', cat:'Core', eq:'band', uni:1, zone:'floor', portable:1, inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  m:{obliques:1, glutes:.5, front_delts:.5, abs:.5}, tempo:'Crisp drive up, 2 sec return',
  setup:['Anchor a resistance band low (bottom of a closed door or sturdy chair leg) and stand side-on to it.','Hold the band with both hands near your outside hip, knees soft.'],
  cues:['Push off your back foot, pivot your hips, and sweep your hands smoothly up and across past your far shoulder.','Finish tall with your core braced.','Return slowly back toward your starting hip.'],
  feel:'Your hips, waist and shoulders driving up in one connected chain.',
  avoid:['Arching your lower back at the top.','Keeping your feet locked while twisting your spine.'],
  why:'Trains the exact low-to-high rotational power of groundstrokes.',
  steps:['Low band anchor, stand side-on, hands near your hip.','Pivot and sweep smoothly up and across past your opposite shoulder, then return slowly.'],
  risk:{back:'Fast loaded twisting can irritate a sore lower back. Keep tension light and drive from the hips.', preg:'Fast twisting; keep movement smooth and controlled during pregnancy.'}},

rot_band_punch:{name:'Band rotational punch', cat:'Core', eq:'band', uni:1, zone:'floor', portable:1, inc:{seated_ok:1,one_arm_ok:1,one_leg_ok:1,senior_ok:1,teen_ok:1}, type:'reps', def:{sets:3,reps:10,wt:'bw'},
  m:{obliques:1, chest:.5, front_delts:.5, glutes:.5}, tempo:'Crisp punch, 2 sec return',
  setup:['Anchor a resistance band at chest height behind you (doorknob or door anchor).','Hold one end in your back hand at your chest, standing in a split stance facing away from the anchor.'],
  cues:['Push through your back foot, pivot your hips forward, and punch your hand straight out ahead.','Let your chest rotate naturally into the punch without leaning way forward.','Return slowly with control to your chest.'],
  feel:'Your obliques, hip and shoulder snapping together cleanly.',
  avoid:['Locking your elbow hard at the end of the punch.','Letting the band twist your shoulder backward on the return.'],
  why:'Builds fast one-arm rotational drive from the ground up.',
  steps:['Split stance facing away from a chest-high band, hand at chest.','Pivot your back hip and punch smoothly forward, then return slowly.'],
  risk:{back:'Fast twisting under tension can irritate a sore lower back. Keep your core braced and feet pivoting.', preg:'Fast rotational work; slow the tempo and keep resistance light during pregnancy.'}},

/* ==================== 6. LANDING SOFTLY FOR COURT SPORTS (8) ==================== */

lnd_snap_down:{name:'Tall-to-short snap-down', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:2,reps:8,wt:'bw'},
  m:{}, hm:{quads:.5, glutes:.5, calves:.5}, wk:['Landing control','Legs'], tempo:'Quick drop, freeze 2 sec',
  setup:['Stand tall with feet hip width, rise up onto the balls of your feet and reach your arms overhead.'],
  cues:['Quickly pull your arms down beside your hips and drop into an athletic quarter-squat with your heels down.','Make your feet as quiet as possible and keep your knees lined up over your middle toes.','Freeze completely still for 2 seconds before standing back up.'],
  feel:'Your legs and hips catching your weight smoothly without leaving the floor.',
  avoid:['Knees caving inward.','Landing upright with stiff knees.'],
  why:'Teaches soft, quiet landing posture before you ever add a jump.',
  steps:['Rise tall on your toes, arms overhead.','Drop quickly into a quiet quarter-squat, knees over toes, and freeze 2 seconds.'],
  risk:{knee:'Quick squat braking loads the knees slightly; slow the drop down if knees ache.'}},

lnd_single_leg_snap:{name:'One-leg snap-down', cat:'Warm-up', ph:'warm', warm:1, eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:2,reps:6,wt:'bw'},
  m:{}, hm:{glutes:.5, quads:.5, calves:.5}, wk:['One-leg landing','Balance'], tempo:'Quick drop, freeze 2 sec',
  setup:['Stand tall on both feet, rise onto your toes and reach your arms overhead.'],
  cues:['Drop quickly into a quiet quarter-squat on one leg, lifting the other foot just off the floor.','Sit your hip slightly back and keep your standing knee pointing straight over your toes.','Freeze steady for 2 seconds without wobbling, then reset.'],
  feel:'Your standing glute, thigh and ankle locking in smoothly.',
  avoid:['Standing knee diving inward.','Falling onto your toes with your heel off the floor.'],
  why:'Prepares your knees and ankles for single-leg court landings with almost no jump impact.',
  steps:['Tall on both toes, arms overhead.','Drop quietly onto one bent leg, knee over toes, and freeze 2 seconds.'],
  risk:{knee:'Catching your body weight on one bent knee challenges knee control.', preg:'Quick single-leg balance catch; hold near a wall or skip later in pregnancy.'}},

lnd_step_off_stick:{pw:1, nc:1, name:'Low step-off and stick', cat:'Legs', eq:'bw', zone:'floor', inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  m:{quads:1, glutes:.5, calves:.5}, tempo:'Step off, land quietly, freeze 2 sec',
  setup:['Stand near the front edge of a low sturdy step or bottom stair (about 4 to 8 inches high).'],
  cues:['Step one foot slightly forward off the edge and let yourself drop smoothly, without jumping up.','Land quietly on both feet at the same time, balls of feet then heels, hips sitting back into a quarter-squat.','Keep your knees aligned over your toes and freeze completely for 2 seconds.'],
  feel:'Your thighs, glutes and calves soaking up the landing like springs.',
  avoid:['Landing loudly on stiff legs.','Stepping off a box that is too tall while learning.'],
  why:'Builds calm, quiet shock absorption from a controlled drop.',
  steps:['Stand on a low step, step smoothly off the edge.','Land quietly on both feet in a quarter-squat and freeze 2 seconds.'],
  risk:{knee:'Drop landings load the knees; start on the lowest step.', back:'Stiff landings jar the lower back.', preg:'Drop-landing impact. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

lnd_mini_jump_stick:{pw:1, nc:1, name:'Small jump and stick', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  m:{quads:1, glutes:1, calves:.5}, tempo:'Small jump, quiet landing, freeze 2 sec',
  setup:['Stand with feet hip width, knees soft.'],
  cues:['Make a small, easy vertical jump. Height doesn\'t matter here.','Land as quietly as you can: balls of feet first, heels down, hips sitting back, knees over toes.','Freeze completely still in your athletic stance for 2 seconds before standing up.'],
  feel:'Soft, quiet absorption through your ankles, knees and hips.',
  avoid:['Jumping high and losing control of the landing.','Knees knocking inward.'],
  why:'Turns soft landing mechanics into a habit for rebounds and jump shots.',
  steps:['Make a small vertical jump.','Land quietly with hips back and knees over toes, and freeze 2 seconds.'],
  risk:{knee:'Jump landing impact on knees.', back:'Stiff landings can jar a sore lower back.', preg:'Jumping exercise. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

lnd_broad_hop_stick:{pw:1, nc:1, name:'Short forward hop and stick', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  m:{glutes:1, quads:1, calves:.5}, tempo:'Short hop, stick 2 sec',
  setup:['Stand with feet hip width and a few feet of clear space ahead.'],
  cues:['Hop forward a short, comfortable distance (just a foot or two at first) from both feet.','Land quietly on both feet, sit your hips back to brake your momentum, and keep knees over toes.','Stick the landing for 2 seconds without taking an extra step.'],
  feel:'Your glutes and thighs braking your forward speed cleanly.',
  avoid:['Hopping so far that you stumble forward.','Landing on your heels with straight knees.'],
  why:'Teaches your legs to brake cleanly after moving forward on court.',
  steps:['Hop forward a short distance off both feet.','Land softly, hips back, and freeze 2 seconds without stepping forward.'],
  risk:{knee:'Forward braking puts load on the front of the knees.', preg:'Jumping exercise. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

lnd_lateral_hop_stick:{pw:1, nc:1, name:'Side hop and stick', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  m:{glutes:1, quads:.5, calves:.5, adductors:.25}, tempo:'Side hop, stick 2 sec',
  setup:['Stand tall beside an imaginary line on the floor, knees slightly bent.'],
  cues:['Make a small hop sideways over the line, taking off and landing on both feet together.','Land quietly with bent knees, hips back and knees tracking over your toes.','Freeze for 2 seconds before hopping back the other way.'],
  feel:'Your outer hips and thighs catching your sideways momentum cleanly.',
  avoid:['Letting your knees drift inward as you stop.','Making the hop too wide to control.'],
  why:'Builds safe side-to-side stopping before moving up to single-leg cuts.',
  steps:['Hop sideways over an imaginary line on both feet.','Land quietly with knees over toes and freeze 2 seconds, then hop back.'],
  risk:{knee:'Sideways braking challenges knee alignment.', preg:'Jumping exercise. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

lnd_single_leg_hop_stick:{pw:1, nc:1, name:'One-leg hop and stick', cat:'Legs', eq:'bw', uni:1, zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:1,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:5,wt:'bw'},
  m:{quads:1, glutes:1, calves:.5}, tempo:'Tiny hop, freeze 2 sec',
  setup:['Stand on one leg with a soft knee and clear space in front of you.'],
  cues:['Make a tiny, controlled hop forward (just a few inches) and land back on the same foot.','Absorb the landing quietly with a bent knee and your hip sitting slightly back.','Keep your knee lined up over your middle toes and freeze for 2 seconds without putting the other foot down.'],
  feel:'Your ankle, thigh and outer hip working together to keep your knee steady.',
  avoid:['Hopping too far and letting your knee cave in.','Landing with a straight, locked knee.'],
  why:'Protects your knees and ankles during real one-leg landings in basketball and court sports.',
  steps:['Balance on one leg and make a tiny hop forward onto the same foot.','Land quietly, knee over toes, and freeze 2 seconds.'],
  risk:{knee:'Single-leg landing puts higher load on the knee. Master two-foot landings first.', preg:'Single-leg jumping. Skip from 20 weeks pregnant and before 12 weeks after birth.'}},

lnd_quarter_turn_stick:{pw:1, nc:1, name:'Quarter-turn jump and stick', cat:'Legs', eq:'bw', zone:'floor', portable:1, inc:{seated_ok:0,one_arm_ok:1,one_leg_ok:0,senior_ok:0,teen_ok:1}, type:'reps', def:{sets:3,reps:6,wt:'bw'},
  m:{quads:1, glutes:1, calves:.5, obliques:.25}, tempo:'Small turn, stick 2 sec',
  setup:['Stand with feet hip width and knees soft.'],
  cues:['Make a small jump and turn 90 degrees in the air to face the side.','Land quietly on both feet at the same time, feet square, knees aligned over toes and hips back.','Freeze for 2 seconds, then jump back 90 degrees to the start.'],
  feel:'Your legs and core stopping rotational momentum smoothly.',
  avoid:['Landing with one foot twisted ahead of the other.','Jumping high before you can stick the turn quietly.'],
  why:'Trains steady landings when you turn in midair for a rebound or pass.',
  steps:['Small jump with a 90-degree turn in the air.','Land quietly with feet square and knees over toes, freeze 2 seconds, then turn back.'],
  risk:{knee:'Rotational landing stresses the knee if feet and knees don\'t land together.', preg:'Jumping and turning. Skip from 20 weeks pregnant and before 12 weeks after birth.'}}

};

/* Equipment needed per move: exact same shape as NEED / NEED_MORE in core.js & data_more.js.
   Uses only existing EQUIP keys: db, bench, chair, step, bands, table. */
const NEED_NEXT = {
  // Yoga and Pilates (all bodyweight)
  yog_cat_cow:{}, yog_downward_dog:{}, yog_warrior_1:{}, yog_warrior_2:{}, yog_tree_pose:{},
  yog_supine_twist:{}, yog_low_lunge:{}, pil_side_lying_leg:{}, pil_hundred:{}, pil_heel_slides:{},
  // Dance, ballet and barre (anything sturdy to hold: a chair, a table or the end of a bench)
  bal_barre_plie:{need:[['chair','table','bench','barre']]},
  bal_barre_squat_pulse:{need:[['chair','table','bench','barre']]},   // a timed pulse: bodyweight only
  bal_releve_pointe_prep:{need:[['chair','table','bench','barre']]},
  bal_tendu_degage:{need:[['chair','table','bench','barre']]},
  bal_rond_de_jambe:{need:[['chair','table','bench','barre']]},
  bal_arabesque_lift:{need:[['chair','table','bench','barre']]},
  bal_turnout_clamshell:{},
  bal_center_balance:{},
  bal_foot_doming:{},
  // Athletic power and agility
  ply_squat_jump:{}, ply_broad_jump:{}, ply_lateral_skater:{},
  ply_box_jump:{need:[['step']]},
  ath_pogo_hop:{}, ath_lateral_shuffle:{}, ath_fast_feet:{},
  ath_explosive_step_up:{need:[['step','bench']]},
  ath_db_push_press:{load:'db'},
  // Upper-back rotation for golf
  mob_thoracic_open_book:{}, mob_golf_hip_tspine:{}, mob_worlds_greatest:{},
  rot_thread_the_needle:{}, rot_quadruped_twist:{},
  rot_seated_chair_twist:{need:[['chair','bench']]},
  rot_wall_open_book:{},
  rot_band_archer:{need:[['bands']]},
  // Rotational power for tennis
  rot_shadow_swing:{},
  rot_step_pivot_drive:{load:'db', bwOk:1},
  rot_db_chop:{load:'db', bwOk:1},
  rot_db_lift:{load:'db', bwOk:1},
  rot_half_kneel_chop:{load:'db', bwOk:1},
  rot_band_chop:{need:[['bands']]},
  rot_band_lift:{need:[['bands']]},
  rot_band_punch:{need:[['bands']]},
  // Landing softly for court sports
  lnd_snap_down:{}, lnd_single_leg_snap:{},
  lnd_step_off_stick:{need:[['step']]},
  lnd_mini_jump_stick:{}, lnd_broad_hop_stick:{}, lnd_lateral_hop_stick:{},
  lnd_single_leg_hop_stick:{}, lnd_quarter_turn_stick:{}
};

/* Groupings to wire into DISC and TRAIT in src/app/disc.js */
const GROUPS_NEXT = {
  yoga:{
    warm:['yog_cat_cow','yog_downward_dog','yog_warrior_1','yog_warrior_2','yog_tree_pose'],
    lift:['pil_side_lying_leg','pil_hundred','pil_heel_slides'],
    cool:['yog_supine_twist','yog_low_lunge']
  },
  dance:{
    warm:['bal_tendu_degage','bal_rond_de_jambe','bal_center_balance','bal_foot_doming'],
    lift:['bal_barre_plie','bal_barre_squat_pulse','bal_releve_pointe_prep','bal_arabesque_lift','bal_turnout_clamshell']
  },
  athletic:{
    lift:['ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_explosive_step_up','ath_db_push_press'],
    cardio:['ath_lateral_shuffle','ath_fast_feet']
  },
  trot:{
    warm:['mob_thoracic_open_book','mob_golf_hip_tspine','mob_worlds_greatest','rot_thread_the_needle','rot_quadruped_twist','rot_seated_chair_twist','rot_wall_open_book'],
    lift:['rot_band_archer'],
    cool:['mob_thoracic_open_book','rot_thread_the_needle']
  },
  rotpow:{
    warm:['rot_shadow_swing'],
    lift:['rot_step_pivot_drive','rot_db_chop','rot_db_lift','rot_half_kneel_chop','rot_band_chop','rot_band_lift','rot_band_punch']
  },
  landing:{
    warm:['lnd_snap_down','lnd_single_leg_snap'],
    lift:['lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_single_leg_hop_stick','lnd_quarter_turn_stick']
  }
};

/* Risk flag index to merge into core.js (LIMITS.knee, LIMITS.back) and stage.js (SUPINE, JUMPS, PREG_SKIP / PREG_MODIFY). */
const RISK_NEXT = {
  // Candidates to add to LIMITS.knee in core.js
  knee:[
    'yog_cat_cow','yog_warrior_1','yog_warrior_2','yog_low_lunge',
    'bal_barre_plie','bal_barre_squat_pulse',
    'ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_lateral_shuffle','ath_fast_feet','ath_explosive_step_up','ath_db_push_press',
    'mob_worlds_greatest','rot_thread_the_needle','rot_quadruped_twist',
    'rot_step_pivot_drive','rot_half_kneel_chop',
    'lnd_snap_down','lnd_single_leg_snap','lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_single_leg_hop_stick','lnd_quarter_turn_stick'
  ],
  // Candidates to add to LIMITS.back in core.js
  back:[
    'yog_warrior_1','yog_supine_twist','pil_hundred',
    'bal_arabesque_lift',
    'ply_squat_jump','ply_broad_jump','ath_db_push_press',
    'mob_golf_hip_tspine',
    'rot_shadow_swing','rot_step_pivot_drive','rot_db_chop','rot_db_lift','rot_half_kneel_chop','rot_band_chop','rot_band_lift','rot_band_punch',
    'lnd_step_off_stick','lnd_mini_jump_stick'
  ],
  // Candidates to add to SUPINE in stage.js (skip from 20 weeks pregnant)
  supine:['yog_supine_twist','pil_hundred','pil_heel_slides'],
  // Candidates to add to JUMPS in stage.js (skip from 20 weeks pregnant & before 12 weeks postpartum)
  jumps:[
    'ply_squat_jump','ply_broad_jump','ply_lateral_skater','ply_box_jump','ath_pogo_hop','ath_fast_feet',
    'lnd_step_off_stick','lnd_mini_jump_stick','lnd_broad_hop_stick','lnd_lateral_hop_stick','lnd_single_leg_hop_stick','lnd_quarter_turn_stick'
  ],
  // Other pregnancy cautions (inversion, deep closed twist, fast loaded rotation, balance shift)
  pregModify:[
    'yog_downward_dog','yog_tree_pose','bal_center_balance',
    'ath_lateral_shuffle','ath_explosive_step_up','ath_db_push_press',
    'mob_worlds_greatest',
    'rot_shadow_swing','rot_step_pivot_drive','rot_db_chop','rot_db_lift','rot_half_kneel_chop','rot_band_chop','rot_band_lift','rot_band_punch',
    'lnd_single_leg_snap'
  ]
};

/* Until the poses arrive (the .glb character), each move gets a timing-only animation stub: Spotter times a rep from
   anim.tAB and anim.tBA, and steps from anim.stepU. np:1 means "no pose yet", so the app draws a muscle-map card instead
   of a figure (moveCard in recov.js). Power moves are quick up and a slower reset. */
for(const x of Object.values(EX_NEXT)) if(!x.anim) x.anim={np:1, db:'none', props:[], tAB:x.pw? .6: 1.2, tBA:x.pw? 1.4: 1.6, stepU:(x.steps||[]).map((_,i)=>i)};
// Safe auto-merge once this file is added to build.py
if(typeof EX!=='undefined') Object.assign(EX, EX_NEXT);
if(typeof NEED_MORE!=='undefined') Object.assign(NEED_MORE, NEED_NEXT);
