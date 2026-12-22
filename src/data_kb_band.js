/* ---------- Pack C: Kettlebells & Resistance Bands ----------
   36 vetted kettlebell & band staples (28 new unique moves + 8 existing moves upgraded in place; zero duplicate IDs).
   Every Pack C move carries a canonical station `zone` ('floor' | 'db') and every band move carries `portable: 1`.
   Uses Pack A's unified tag-once schema (pillar, safety, inc, cues) so Batch 3 and station-aware sequencing work out of the box.
   No-animation moves automatically receive anim:{np:1,...} in normCatalog() and render warm muscle maps. */

const _cs=(limits=[],o={})=>({limits,supine_late_preg:o.sup?1:0,prone_preg:o.prn?1:0,high_impact:o.imp?1:0,bone_caution:o.bone?1:0});
const _ci=(s=0,oa=0,ol=0,sen=1,teen=1)=>({seated_ok:s?1:0,one_arm_ok:oa?1:0,one_leg_ok:ol?1:0,senior_ok:sen?1:0,teen_ok:teen?1:0});

const EX_KB_BAND = {

/* ==================== 1A. KETTLEBELLS — FLOOR / OPEN SPACE (`zone: 'floor'`) ==================== */
/* Upgraded in EX_KB_BAND_UPGRADES: kb_swing (Two-Hand Swing) */

kb_single_arm_swing:{name:'Kettlebell single-arm swing', cat:'Legs', eq:'one', slot:'hinge', pillar:'sports', zone:'floor', type:'reps', def:{sets:3,reps:8,wt:'25'}, uni:1, pw:1, nc:1, kbSkill:1,
  m:{glutes:1, hamstrings:1, lower_back:.5, obliques:.5, forearms:.5}, tempo:'Crisp hip snap, smooth float',
  setup:['Stand with feet just outside shoulder width and the kettlebell one foot ahead of you.','Hinge your hips back, grip the handle with one hand, and keep your free arm out to the side for balance.'],
  cues:['Hike the bell high between your thighs, then snap your hips tall to float the bell to chest height without twisting your shoulders.','Let gravity guide the bell back into your hips before hinging smoothly into the next rep.'],
  feel:'Explosive glute and hamstring drive paired with anti-rotation core tension.',
  avoid:['Squatting straight down instead of hinging back.','Letting your shoulders twist toward the working hand.'],
  why:'Builds single-side hip power, grip strength, and core stability without inflating lifting volume.',
  steps:['Hinge back and hike kettlebell high with one hand.','Snap hips tall to float bell to chest height while keeping shoulders square. Then the other side.'],
  safety:_cs(['back'],{}), inc:_ci(0,1,0,0,1)},

kb_clean:{name:'Kettlebell clean', cat:'Legs', eq:'one', slot:'hinge', pillar:'sports', zone:'floor', type:'reps', def:{sets:3,reps:6,wt:'25'}, uni:1, pw:1, kbSkill:1,
  m:{glutes:1, hamstrings:.75, upper_back:.75, forearms:.75, abs:.5}, tempo:'Crisp hip drive, soft rack catch',
  setup:['Set the kettlebell slightly ahead of your feet with your hips hinged back and chest proud.','Grip the handle slightly off-center with your thumb angled back between your legs.'],
  cues:['Drive your hips sharply tall and keep your elbow tucked close to your ribs as you guide the bell smoothly into the front rack.','Punch your hand slightly through the handle so the bell lands softly on your forearm—zero banging.'],
  feel:'Quick hip snap translating smoothly into upper-back and front-rack control.',
  avoid:['Swinging the bell wide in an arc so it slaps the back of your wrist.','Leaning backward as you catch the bell.'],
  why:'Teaches crisp hip power and sets up every rack squat, press, and carry.',
  steps:['Hike bell back, thumb pointed slightly inward.','Snap hips tall, keep elbow tight to ribs, and catch softly in front rack. Then the other side.'],
  safety:_cs(['wrist','shoulder','back'],{}), inc:_ci(0,1,0,0,1)},

kb_snatch:{name:'Kettlebell snatch', cat:'Push', eq:'one', slot:'vpush', pillar:'sports', zone:'floor', type:'reps', def:{sets:3,reps:6,wt:'20'}, uni:1, pw:1, nc:1, kbSkill:1,
  m:{glutes:1, hamstrings:.75, front_delts:.75, upper_back:.75, forearms:.75}, tempo:'Crisp hip drive, soft overhead catch',
  setup:['Start in an athletic hinge with a lighter kettlebell slightly ahead of your feet and your grip relaxed but secure.','Keep your shoulders packed down before hiking.'],
  cues:['Snap your hips sharply to launch the bell close to your body, then punch smoothly upward through the handle at chest height so it lands softly overhead.','Absorb the drop back into your hip hinge smoothly on every rep.'],
  feel:'Full-body explosive hip drive finishing in a rock-solid overhead lockout.',
  avoid:['Casting the bell far out in front so it flips hard onto your forearm.','Overarching your lower back at the top.'],
  why:'Top-tier ballistic conditioning and power skill once your swing and clean are smooth.',
  steps:['Hike bell high, snap hips tall, pull elbow close.','Punch cleanly through the handle to lock out overhead, then guide down into the hinge. Then the other side.'],
  safety:_cs(['wrist','shoulder','back'],{}), inc:_ci(0,1,0,0,0)},

kb_turkish_get_up:{name:'Kettlebell Turkish get-up', cat:'Core', eq:'one', slot:'core', pillar:'sports', zone:'floor', type:'reps', def:{sets:3,reps:3,wt:'20'}, uni:1, nc:1, kbSkill:1,
  m:{abs:1, obliques:.75, front_delts:.75, glutes:.5, quads:.5}, tempo:'Slow, owned step by step',
  setup:['Lie on your side to roll the bell safely onto your chest, then press it straight to the ceiling with both hands and keep that arm locked tall.','Bend the knee on the same side as the bell and angle your opposite arm and leg at 45°.'],
  cues:['Keep your eyes on the bell as you roll to your elbow, post onto your hand, sweep your back leg to a half-kneel, and stand tall.','Reverse every single step under complete control back to the floor.'],
  feel:'Total-body shoulder stability, core bracing, and smooth hip mobility working together.',
  avoid:['Rushing past the elbow or half-kneeling positions.','Letting your overhead elbow bend or wrist collapse backward.'],
  why:'Unmatched full-body shoulder resilience and ground-to-standing control without cluttering lifting volume.',
  steps:['Lock bell overhead with straight arm and eyes on the bell.','Roll to elbow, post to hand, sweep leg to kneeling, stand tall, then reverse smoothly. Then the other side.'],
  safety:_cs(['shoulder','wrist','knee_pad'],{sup:1}), inc:_ci(0,1,0,0,1)},

kb_halo:{name:'Kettlebell halo', cat:'Pull', eq:'one', slot:'rear', pillar:'mobility', zone:'floor', type:'reps', def:{sets:3,reps:8,wt:'15'}, nc:1, kbSkill:1,
  m:{rear_delts:.75, side_delts:.75, upper_back:.75, abs:.5}, tempo:'Slow smooth circle',
  setup:['Hold a light kettlebell upside down by the horns right in front of your chest, either standing tall or seated.','Keep your ribs tucked down and elbows close.'],
  cues:['Circle the bell smoothly around the back of your head while keeping your neck long and torso completely still.','Alternate directions cleanly without flaring your ribs.'],
  feel:'Warm, smooth motion through your shoulders and upper back while your core stays quiet.',
  avoid:['Poking your chin forward to make room for the bell.','Arching your lower back as the bell passes behind your head.'],
  why:'Opens stiff shoulders and wakes up upper-back stability before pressing or carrying.',
  steps:['Hold bell upside down by the horns at chest height.','Orbit smoothly around your head while keeping torso tall and still, alternating sides.'],
  safety:_cs(['shoulder'],{}), inc:_ci(1,0,0,1,1)},

kb_windmill:{name:'Kettlebell windmill', cat:'Core', eq:'one', slot:'core2', pillar:'sports', zone:'floor', type:'reps', def:{sets:3,reps:6,wt:'15'}, uni:1, kbSkill:1,
  m:{obliques:1, glutes:.75, hamstrings:.75, front_delts:.5}, tempo:'3 sec hinge, 1 sec stand',
  setup:['Press a light kettlebell overhead with one arm locked straight, turn both feet ~45° away from the bell, and keep your eyes on the bell.','Keep the front knee slightly soft and the back leg straight.'],
  cues:['Push your loaded hip straight back as you slide your free hand down the inside of your front leg, keeping the overhead arm vertical.','Squeeze your glutes and obliques to stand smoothly back to the top.'],
  feel:'Deep oblique tension, hamstring stretch, and steady overhead shoulder stability.',
  avoid:['Dropping your chest straight forward instead of hinging your hip back.','Losing vertical alignment on the overhead arm.'],
  why:'Integrates oblique strength, hip hinge mobility, and overhead shoulder stability in one controlled drill.',
  steps:['Lock bell straight overhead, turn toes 45° away, eyes on bell.','Push loaded hip back as free hand slides down front leg, then stand tall. Then the other side.'],
  safety:_cs(['shoulder','back'],{bone:1}), inc:_ci(0,1,0,0,1)},

kb_floor_press:{name:'Kettlebell floor press', cat:'Push', eq:'pair', slot:'hpush', pillar:'strength', zone:'floor', type:'reps', def:{sets:3,reps:10,wt:'25'},
  m:{chest:1, triceps:.75, front_delts:.5}, tempo:'2 sec down, brief pause, 1 sec press',
  setup:['Lie on your back with knees bent, feet flat, and two kettlebells resting neatly on the backs of your forearms with straight wrists.','Set your shoulder blades flat into the floor.'],
  cues:['Lower your upper arms smoothly at a 45° angle until your triceps touch the floor softly.','Pause for a split second without losing tension, then press straight back up.'],
  feel:'Solid chest and triceps pressing with built-in shoulder protection from the floor.',
  avoid:['Bouncing your elbows hard off the floor.','Letting your wrists bend backward under the bells.'],
  why:'Safe, joint-friendly heavy horizontal press that needs zero bench.',
  steps:['On back, knees bent, wrists straight with bells resting on forearms.','Lower elbows at 45° to a soft floor touch, pause, then press up.'],
  safety:_cs([],{sup:1}), inc:_ci(0,1,0,1,1)},

kb_suitcase_carry:{name:'Kettlebell suitcase carry', cat:'Core', eq:'one', slot:'core2', pillar:'strength', zone:'floor', type:'time', def:{sets:3,sec:30,wt:'35'}, uni:1,
  m:{obliques:1, forearms:1, traps:.5, glutes:.5}, tempo:'Walk tall, steady breaths',
  setup:['Stand tall holding one kettlebell at your side like a heavy suitcase with your shoulders completely level.','Brace your abs so you do not lean away from the bell.'],
  cues:['Walk smoothly in a straight line with calm, controlled steps while keeping your torso completely upright.','Set the bell down with a clean hinge before switching hands.'],
  feel:'Strong side-core bracing, firm grip work, and steady hip stability.',
  avoid:['Leaning sideways away from the weight to counterbalance.','Shrugging the working shoulder up toward your ear.'],
  why:'Builds real-world anti-lateral-flexion core strength and grip stamina fast.',
  steps:['Hold one bell at your side with level shoulders and braced core.','Walk smoothly without leaning for the full timer, then switch hands.'],
  safety:_cs([],{}), inc:_ci(0,1,0,1,1)},

kb_front_rack_carry:{name:'Kettlebell front-rack carry', cat:'Core', eq:'one', slot:'core', pillar:'strength', zone:'floor', type:'time', def:{sets:3,sec:30,wt:'25'}, uni:1,
  m:{abs:1, obliques:.75, upper_back:.75, forearms:.5}, tempo:'Walk tall, ribs stacked',
  setup:['Clean one kettlebell neatly into the front rack against your chest and forearm with your wrist straight and elbow tucked close.','Stand tall with ribs stacked over your hips.'],
  cues:['Walk steadily forward while breathing smoothly behind your core brace and keeping your shoulders square.','Lower cleanly with control before switching sides.'],
  feel:'Deep front-core and upper-back bracing without leaning back.',
  avoid:['Leaning backward to rest the bell on your chest.','Letting your elbow flare out wide.'],
  why:'Strengthens upright trunk bracing and upper-back posture under asymmetric load.',
  steps:['Hold bell tight in front rack with straight wrist and tall posture.','Walk steadily while keeping ribs stacked and shoulders level, then switch sides.'],
  safety:_cs(['wrist'],{}), inc:_ci(0,1,0,1,1)},

/* ==================== 1B. KETTLEBELLS — FREE-WEIGHT AREA (`zone: 'db'`) ==================== */
/* Upgraded in EX_KB_BAND_UPGRADES: kb_goblet_squat, kb_deadlift */

kb_double_front_squat:{name:'Kettlebell double-rack front squat', cat:'Legs', eq:'pair', slot:'squat', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:8,wt:'25'},
  m:{quads:1, glutes:1, abs:.75, upper_back:.5}, tempo:'2 sec down, 1 sec stand',
  setup:['Clean two matching kettlebells into the front rack with thumbs near your collarbone, wrists straight, and elbows tucked slightly down.','Stand with feet just outside hip width and toes angled slightly out.'],
  cues:['Sit straight down between your hips while keeping your chest tall and knees tracking cleanly over your toes.','Drive smoothly through your whole foot back to standing without letting your elbows drop.'],
  feel:'Heavy quad, glute, and upper-back work with strong core bracing.',
  avoid:['Rounding your upper back forward as you stand up.','Letting your heels lift off the floor.'],
  why:'Heavy bilateral kettlebell squat that challenges your legs and core together.',
  steps:['Hold pair of bells in front rack, chest tall, wrists straight.','Squat smoothly between hips keeping torso upright, then drive straight up.'],
  safety:_cs(['knee','wrist'],{}), inc:_ci(0,0,0,0,1)},

kb_rack_split_squat:{name:'Kettlebell rack split squat', cat:'Legs', eq:'one', slot:'single', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:8,wt:'25'}, uni:1,
  m:{quads:1, glutes:1, abs:.5}, tempo:'2 sec down, 1 sec stand',
  setup:['Hold one kettlebell cleanly in the front rack (on the opposite side of your front leg for extra balance) and step into a long split stance.','Keep your front foot flat and torso tall.'],
  cues:['Lower your back knee straight down toward the floor under control until your front thigh nears parallel.','Drive straight back up through your front heel and midfoot.'],
  feel:'Focused front-leg quad and glute work with steady anti-tilt core bracing.',
  avoid:['Letting your front knee collapse inward.','Leaning sideways toward the kettlebell.'],
  why:'Unilateral leg builder that doubles as upright core stabilization.',
  steps:['Hold bell in front rack, step into split stance.','Lower back knee straight down under control, then stand through front foot. Then the other side.'],
  safety:_cs(['knee'],{}), inc:_ci(0,1,1,1,1)},

kb_reverse_lunge:{name:'Kettlebell reverse lunge', cat:'Legs', eq:'pair', slot:'single', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:8,wt:'20'}, uni:1,
  m:{quads:1, glutes:1, hamstrings:.5}, tempo:'2 sec step back, 1 sec stand',
  setup:['Stand tall holding a kettlebell in each hand at your sides (or one bell at your chest) with shoulders set back.','Brace your core lightly.'],
  cues:['Step smoothly backward into a controlled lunge until your back knee hovers gently above the floor.','Drive cleanly through your front foot to return to standing tall.'],
  feel:'Smooth glute and quad strength with kinder knee mechanics than forward lunges.',
  avoid:['Banging your back knee hard on the floor.','Taking a tightrope stance that makes you wobble.'],
  why:'Knee-friendly weighted single-leg staple for strong glutes and quads.',
  steps:['Hold bells at sides, stand tall.','Step smoothly back into a lunge, then drive through front foot to stand. Then the other side.'],
  safety:_cs(['knee'],{}), inc:_ci(0,0,1,1,1)},

kb_rdl:{name:'Kettlebell Romanian deadlift', cat:'Legs', eq:'pair', slot:'hinge', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:10,wt:'25'},
  m:{hamstrings:1, glutes:1, lower_back:.5}, tempo:'3 sec hinge, 1 sec stand',
  setup:['Stand hip-width holding two kettlebells right in front of your thighs with knees softly unlocked and lats engaged.','Keep your spine long from tailbone to head.'],
  cues:['Push your hips straight back while sliding the bells close down your shins until you feel a clean hamstring stretch.','Drive your hips smoothly forward to stand tall and squeeze your glutes.'],
  feel:'Strong tension down the backs of your thighs and glutes with zero lower-back rounding.',
  avoid:['Rounding your lower back to reach the floor.','Letting the bells drift forward away from your legs.'],
  why:'Clean, repeatable hamstring and glute hinge builder using kettlebells.',
  steps:['Hold bells close to thighs, knees soft, back flat.','Push hips straight back to a hamstring stretch, then drive hips forward to stand.'],
  safety:_cs(['back'],{}), inc:_ci(0,0,0,1,1)},

kb_single_leg_rdl:{name:'Kettlebell single-leg RDL', cat:'Legs', eq:'one', slot:'hinge', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:8,wt:'20'}, uni:1,
  m:{hamstrings:1, glutes:1, calves:.25, obliques:.5}, tempo:'2 sec hinge, 1 sec stand',
  setup:['Hold one kettlebell in the hand opposite your standing leg, soften your standing knee slightly, and keep your hips square.','Focus your gaze on a spot on the floor a few feet ahead.'],
  cues:['Hinge smoothly from your standing hip while reaching your free leg straight back behind you like a seesaw.','Drive through your standing heel to pull your hips tall and squeeze your glute.'],
  feel:'Deep single-side hamstring and glute stability along with ankle and foot control.',
  avoid:['Opening your back hip sideways toward the wall.','Rounding your upper back as you lower.'],
  why:'Builds balanced left-to-right hamstring strength and single-leg hip stability.',
  steps:['Bell in opposite hand of standing leg, knee soft.','Hinge forward as free leg reaches back in one line, then stand tall. Then the other side.'],
  safety:_cs(['back'],{}), inc:_ci(0,1,1,1,1)},

kb_single_arm_ohp:{name:'Kettlebell single-arm overhead press', cat:'Push', eq:'one', slot:'vpush', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:8,wt:'20'}, uni:1,
  m:{front_delts:1, side_delts:.75, triceps:.75, abs:.5}, tempo:'1 sec press, 2 sec lower',
  setup:['Hold one kettlebell in a snug front rack with your wrist straight, forearm vertical, and glutes and abs braced tight.','Keep your ribs stacked directly over your hips.'],
  cues:['Press the bell smoothly overhead until your bicep lines up beside your ear without leaning sideways.','Pull the bell slowly back down into the front rack under control.'],
  feel:'Clean shoulder and triceps strength with strong anti-lean core bracing.',
  avoid:['Arching your lower back or bending sideways to push the weight up.','Letting your wrist flop backward.'],
  why:'Kettlebell offset load aligns naturally with your shoulder joint for smooth overhead pressing.',
  steps:['Rack one bell with straight wrist, brace abs and glutes.','Press smoothly straight overhead without leaning, then lower back to rack. Then the other side.'],
  safety:_cs(['shoulder'],{}), inc:_ci(1,1,0,1,1)},

kb_clean_press:{name:'Kettlebell clean and press', cat:'Push', eq:'one', slot:'vpush', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:6,wt:'25'}, uni:1, kbSkill:1,
  m:{front_delts:1, glutes:.75, triceps:.75, upper_back:.5, abs:.5}, tempo:'Crisp clean, smooth press',
  setup:['Start in an athletic hinge with one kettlebell slightly ahead of your feet and your core braced.','Set your shoulder down before each clean.'],
  cues:['Clean the bell softly into the front rack with a crisp hip snap, pause a beat to stack your ribs, then press smoothly overhead.','Lower back to the rack and hinge smoothly into the next rep.'],
  feel:'Full-body rhythm linking hip drive cleanly into strong overhead pressing.',
  avoid:['Pressing before your rack position is steady.','Letting the bell bang your forearm on the catch.'],
  why:'Classic all-in-one kettlebell strength combo pairing posterior chain and overhead work.',
  steps:['Clean bell softly to front rack, pause and brace.','Press smoothly overhead, lower to rack, and repeat. Then the other side.'],
  safety:_cs(['shoulder','wrist'],{}), inc:_ci(0,1,0,0,1)},

kb_push_press:{name:'Kettlebell push press', cat:'Push', eq:'one', slot:'vpush', pillar:'sports', zone:'db', type:'reps', def:{sets:3,reps:6,wt:'25'}, uni:1, pw:1, kbSkill:1,
  m:{front_delts:1, triceps:.75, quads:.5, glutes:.5, abs:.5}, tempo:'Quick dip-drive, controlled lower',
  setup:['Hold one kettlebell in a solid front rack with feet shoulder-width and wrist straight.','Keep your chest tall and ribs stacked over your hips.'],
  cues:['Drop into a quick, shallow 3-inch knee dip, then drive smoothly through your legs to launch the bell overhead to full lockout.','Lower the bell slowly back into the rack under control.'],
  feel:'Crisp leg drive seamlessly helping your shoulder lock out heavier overhead work.',
  avoid:['Dipping way down into a deep squat or leaning your chest forward.','Letting the bell crash down onto your shoulder.'],
  why:'Builds athletic lower-to-upper power transfer and heavier overhead lockout strength.',
  steps:['Bell in front rack, chest tall.','Quick shallow knee dip, drive legs to lock bell overhead, then lower slowly to rack. Then the other side.'],
  safety:_cs(['shoulder','knee'],{}), inc:_ci(0,1,0,0,1)},

kb_gorilla_row:{name:'Kettlebell gorilla row', cat:'Pull', eq:'pair', slot:'hpull', pillar:'strength', zone:'db', type:'reps', def:{sets:3,reps:8,wt:'25'}, uni:1,
  m:{lats:1, upper_back:1, rear_delts:.5, biceps:.5, glutes:.5}, tempo:'1 sec row, 2 sec lower',
  setup:['Stand wide over two kettlebells placed between your feet, hinge your hips back with a flat back, and grip both handles firmly.','Keep your chest proud and weight balanced over your midfoot.'],
  cues:['Press one bell lightly into the floor for stability as you row the other bell sharply toward your hip.','Set it down cleanly on the floor before rowing the opposite side.'],
  feel:'Strong lat and mid-back pulling with solid hip-hinge stability and zero torso twist.',
  avoid:['Rounding your lower back or jerking your shoulders upward.','Standing taller with every rep instead of holding the hinge.'],
  why:'Anchored alternating kettlebell row that loads your back heavily without needing a bench.',
  steps:['Wide stance over two bells, flat-back hinge gripping both handles.','Row one bell to your hip while bracing through the other, set down, then switch sides.'],
  safety:_cs(['back'],{}), inc:_ci(0,0,0,1,1)},

/* ==================== 2. RESISTANCE BANDS (`zone: 'floor'`, `portable: 1`) ==================== */
/* Upgraded in EX_KB_BAND_UPGRADES: band_pull_apart, band_row, band_lateral_walk, band_curl, band_press */

band_face_pull:{name:'Banded face pull', cat:'Pull', eq:'band', slot:'rear', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{rear_delts:1, upper_back:1, traps:.5}, tempo:'1 sec pull, pause, 2 sec return',
  setup:['Anchor a resistance band at face height on a sturdy post or door anchor and grip it with thumbs pointing back toward you.','Step back into light tension, standing tall or seated upright.'],
  cues:['Pull the band straight toward your forehead while spreading your hands apart and keeping your elbows high.','Pause a beat with shoulder blades squeezed, then return slowly.'],
  feel:'Strong rear-shoulder and upper-back activation with zero neck tension.',
  avoid:['Leaning backward to yank the band.','Dropping your elbows below your wrists.'],
  why:'Portable posture and shoulder-health staple you can do in any room or hotel.',
  steps:['Anchor band at face height, thumbs back.','Pull toward forehead spreading hands wide, pause, then return slowly.'],
  safety:_cs([],{}), inc:_ci(1,0,0,1,1)},

band_external_rotation:{name:'Banded external rotation', cat:'Pull', eq:'band', slot:'rear', pillar:'mobility', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:12,wt:'bw'}, uni:1,
  m:{rear_delts:1, upper_back:.5}, tempo:'2 sec open, 2 sec return',
  setup:['Anchor a light band at elbow height, stand or sit sideways to the anchor, and tuck your working elbow snugly against your ribcage bent 90°.','Grip the band with your forearm across your belly.'],
  cues:['Keeping your elbow glued to your side, rotate your hand smoothly outward away from your body.','Pause briefly at comfortable end range, then return slowly under control.'],
  feel:'Deep, focused work along the back of your shoulder cuff.',
  avoid:['Letting your elbow drift away from your ribs.','Twisting your torso to pull farther.'],
  why:'Targeted rotator-cuff resilience work that keeps pressing and throwing shoulders happy.',
  steps:['Sideways to anchored light band, elbow bent 90° tucked to ribs.','Rotate forearm smoothly outward, pause, then return slowly. Then the other side.'],
  safety:_cs([],{}), inc:_ci(1,1,0,1,1)},

band_chest_press:{name:'Banded chest press', cat:'Push', eq:'band', slot:'hpush', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{chest:1, triceps:.75, front_delts:.5}, tempo:'1 sec press, 2 sec return',
  setup:['Loop a band behind your upper back under your armpits (or anchor behind you at chest height) and grip each end cleanly.','Stand in a staggered stance or sit tall with elbows angled ~45° from your sides.'],
  cues:['Press both hands smoothly straight ahead until your arms extend and your chest squeezes cleanly.','Control the band slowly back to chest level without letting your shoulders roll forward.'],
  feel:'Smooth, joint-friendly chest and triceps work with peak tension at lockout.',
  avoid:['Shrugging your shoulders up toward your ears.','Snapping your arms back quickly under band pull.'],
  why:'Travel-ready horizontal press that works standing, seated, or anywhere without a bench.',
  steps:['Band looped behind upper back or anchored behind you, elbows 45°.','Press straight forward to full squeeze, then return slowly under control.'],
  safety:_cs([],{}), inc:_ci(1,0,0,1,1)},

band_lat_pulldown:{name:'Banded lat pulldown', cat:'Pull', eq:'band', slot:'vpull', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{lats:1, upper_back:.75, biceps:.5}, tempo:'1 sec pull, pause, 2 sec return',
  setup:['Anchor a band overhead on a high door anchor or sturdy frame, or hold a loop overhead with arms straight while seated or kneeling.','Start with shoulders relaxed and chest tall.'],
  cues:['Drive your elbows smoothly down and slightly back toward your ribs until your hands reach collarbone height.','Pause briefly to squeeze your lats, then raise your arms slowly back overhead.'],
  feel:'Clean vertical lat engagement down the sides of your back.',
  avoid:['Rounding your chest forward as you pull down.','Yanking fast and losing tension at the top.'],
  why:'Accessible vertical pulling builder when no pull-up bar or cable stack is around.',
  steps:['Hold high-anchored band with straight arms overhead.','Drive elbows down to ribs, pause, then extend slowly back up.'],
  safety:_cs([],{}), inc:_ci(1,0,0,1,1)},

band_triceps_pushdown:{name:'Banded triceps pushdown', cat:'Push', eq:'band', slot:'triceps', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{triceps:1}, tempo:'1 sec press, 2 sec return',
  setup:['Anchor a band overhead (or loop it over a high door frame) and grip both sides with your elbows tucked close to your ribs.','Stand or sit tall with wrists neutral.'],
  cues:['Keeping your upper arms completely still, press your hands smoothly straight down until your elbows lock out cleanly.','Control the return back to 90° without letting your elbows drift forward.'],
  feel:'Crisp isolation burn down the backs of your upper arms.',
  avoid:['Swinging your elbows forward and back to gain momentum.','Letting your shoulders hunch over the band.'],
  why:'Simple, elbow-friendly triceps isolation that works anywhere.',
  steps:['High-anchored band, elbows glued to ribs.','Extend forearms smoothly down to straight arms, then control back to 90°.'],
  safety:_cs([],{}), inc:_ci(1,0,0,1,1)},

band_pallof_press:{name:'Banded Pallof press', cat:'Core', eq:'band', slot:'core', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:12,wt:'bw'}, uni:1,
  m:{obliques:1, abs:1}, tempo:'1 sec press, 2 sec hold, 1 sec return',
  setup:['Anchor a band at chest height, stand or sit sideways to the anchor, and clasp the band with both hands right against your sternum.','Step out until the band pulls steadily sideways against your torso.'],
  cues:['Press your hands straight out in front of your chest, resisting the band\'s pull so your shoulders and hips stay completely square.','Hold a crisp 2-second brace with arms straight, then pull smoothly back to your chest.'],
  feel:'Deep, steady bracing across your obliques and front core with zero spine twisting.',
  avoid:['Letting the band twist your shoulders toward the anchor.','Leaning your torso sideways away from the pull.'],
  why:'Gold-standard spine-friendly anti-rotation core builder for home, gym, or travel.',
  steps:['Sideways to anchored band, hands at chest under tension.','Press straight ahead, hold 2 seconds resisting rotation, then return. Then switch sides.'],
  safety:_cs([],{}), inc:_ci(1,0,0,1,1)},

band_woodchopper:{name:'Banded woodchopper', cat:'Core', eq:'band', slot:'core2', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:12,wt:'bw'}, uni:1,
  m:{obliques:1, abs:.75, front_delts:.25}, tempo:'1 sec chop, 2 sec return',
  setup:['Anchor a band high (or low) to one side, stand sideways in a sturdy athletic stance, and grip the band with both hands.','Keep your arms mostly straight and hips unlocked.'],
  cues:['Rotate smoothly across your torso by pivoting your back foot and driving through your hips and obliques.','Control the band slowly back to the start without letting it yank you open.'],
  feel:'Athletic rotational power through your obliques and hips.',
  avoid:['Twisting hard from your lower back with locked-down feet.','Snapping backward on the return.'],
  why:'Builds controlled diagonal core strength for golf, tennis, and everyday twisting.',
  steps:['Sideways to anchored band, hands together.','Rotate diagonally across body pivoting back foot, then return slowly. Then switch sides.'],
  safety:_cs(['back'],{bone:1}), inc:_ci(0,0,0,0,1)},

band_good_morning:{name:'Banded good morning', cat:'Legs', eq:'band', slot:'hinge', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{hamstrings:1, glutes:1, lower_back:.5}, tempo:'2 sec hinge, 1 sec stand',
  setup:['Stand on a long loop band with feet hip-width and loop the other end smoothly across the back of your upper shoulders (never on your neck).','Hold the front of the band with both hands to keep it secure and soften your knees slightly.'],
  cues:['Push your hips straight back with a flat spine until your torso nears a comfortable 45° hinge and you feel a clean hamstring stretch.','Drive your hips smoothly forward to stand tall against the band tension.'],
  feel:'Warm, steady glute and hamstring work that gets strongest right at lockout.',
  avoid:['Placing the band high on your neck instead of your upper back.','Rounding your lower back at the bottom.'],
  why:'Lightweight, joint-friendly posterior-chain hinge you can pack in a carry-on.',
  steps:['Stand on loop band, loop smoothly over upper back, knees soft.','Hinge hips straight back with flat spine, then squeeze glutes to stand tall.'],
  safety:_cs(['back'],{}), inc:_ci(0,0,0,1,1)},

band_glute_bridge:{name:'Banded glute bridge', cat:'Legs', eq:'band', slot:'glutes', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'},
  m:{glutes:1, hamstrings:.75}, tempo:'1 sec lift, pause, 2 sec lower',
  setup:['Place a mini-band just above your knees (or loop a long band across your hips held under your hands) and lie on your back with knees bent and feet flat.','Press your knees gently outward against the band so they stay aligned over your feet.'],
  cues:['Drive through your heels to lift your hips until knees, hips, and shoulders form a straight line.','Squeeze your glutes firmly for a beat at the top, then lower slowly under control.'],
  feel:'Deep glute contraction through both hip extension and outer-hip stability.',
  avoid:['Overarching your lower back past a straight line.','Letting your knees cave inward against the band.'],
  why:'Elevates the standard bodyweight glute bridge with constant outer-glute tension.',
  steps:['Band above knees or across hips, lie on back with feet flat.','Press knees gently out, drive heels to lift hips straight, pause, then lower slowly.'],
  safety:_cs([],{sup:1}), inc:_ci(0,0,0,1,1)},

band_standing_ham_curl:{name:'Banded standing hamstring curl', cat:'Legs', eq:'band', slot:'hinge', pillar:'strength', zone:'floor', portable:1, type:'reps', def:{sets:3,reps:15,wt:'bw'}, uni:1,
  m:{hamstrings:1, calves:.25}, tempo:'1 sec curl, pause, 2 sec lower',
  setup:['Loop a mini-band around both ankles (or anchor a band low around one ankle) and rest one hand lightly on a wall or chair for balance.','Stand tall with knees close together and thighs aligned.'],
  cues:['Keeping your working thigh still beside your standing leg, curl your heel smoothly up toward your glute.','Pause a beat at the top squeeze, then lower slowly back down.'],
  feel:'Direct hamstring isolation right behind your thigh with zero lower-back load.',
  avoid:['Swinging your knee forward as you curl.','Leaning your torso forward to help lift your heel.'],
  why:'Easy, zero-machine way to train knee-flexion hamstrings at home or on the road.',
  steps:['Band around ankles, hand on wall for light balance, thighs aligned.','Curl one heel smoothly toward glute, pause, then lower slowly. Then the other side.'],
  safety:_cs([],{}), inc:_ci(0,0,1,1,1)}
};

/* ---------- Equipment requirements for new Pack C moves ---------- */
const NEED_KB_BAND = {
  // Kettlebells — floor / open space (load: 'kb')
  kb_single_arm_swing:{need:[['kb']],load:'kb'},
  kb_clean:{need:[['kb']],load:'kb'},
  kb_snatch:{need:[['kb']],load:'kb'},
  kb_turkish_get_up:{need:[['kb']],load:'kb'},
  kb_halo:{need:[['kb']],load:'kb'},
  kb_windmill:{need:[['kb']],load:'kb'},
  kb_floor_press:{need:[['kb']],load:'kb'},
  kb_suitcase_carry:{need:[['kb']],load:'kb'},
  kb_front_rack_carry:{need:[['kb']],load:'kb'},
  // Kettlebells — free-weight area (load: 'kb')
  kb_double_front_squat:{need:[['kb']],load:'kb'},
  kb_rack_split_squat:{need:[['kb']],load:'kb'},
  kb_reverse_lunge:{need:[['kb']],load:'kb'},
  kb_rdl:{need:[['kb']],load:'kb'},
  kb_single_leg_rdl:{need:[['kb']],load:'kb'},
  kb_single_arm_ohp:{need:[['kb']],load:'kb'},
  kb_clean_press:{need:[['kb']],load:'kb'},
  kb_push_press:{need:[['kb']],load:'kb'},
  kb_gorilla_row:{need:[['kb']],load:'kb'},
  // Resistance bands — portable, strictly non-weighted (no `load` key!)
  band_face_pull:{need:[['bands']]},
  band_external_rotation:{need:[['bands']]},
  band_chest_press:{need:[['bands']]},
  band_lat_pulldown:{need:[['bands']]},
  band_triceps_pushdown:{need:[['bands']]},
  band_pallof_press:{need:[['bands']]},
  band_woodchopper:{need:[['bands']]},
  band_good_morning:{need:[['bands']]},
  band_glute_bridge:{need:[['bands']]},
  band_standing_ham_curl:{need:[['bands']]}
};

/* ---------- Upgrade 8 existing KB & band moves in place (zero duplicates!) ---------- */
const EX_KB_BAND_UPGRADES = {
  kb_swing:{zone:'floor', pw:1, nc:1, kbSkill:1, slot:'hinge', pillar:'sports', inc:_ci(0,0,0,0,1)},
  kb_goblet_squat:{zone:'db', slot:'squat', pillar:'strength', inc:_ci(0,0,0,1,1)},
  kb_deadlift:{zone:'db', slot:'hinge', pillar:'strength', inc:_ci(0,0,0,1,1)},
  band_pull_apart:{zone:'floor', portable:1, slot:'rear', pillar:'strength', inc:_ci(1,0,0,1,1)},
  band_row:{zone:'floor', portable:1, slot:'hpull', pillar:'strength', inc:_ci(1,0,0,1,1)},
  band_lateral_walk:{zone:'floor', portable:1, slot:'glutes', pillar:'strength', inc:_ci(0,0,0,1,1)},
  band_curl:{zone:'floor', portable:1, slot:'biceps', pillar:'strength', inc:_ci(1,0,0,1,1)},
  band_press:{zone:'floor', portable:1, slot:'vpush', pillar:'strength', inc:_ci(1,0,0,1,1)}
};
const NEED_KB_BAND_UPGRADES = {};

/* ---------- Slot additions & family dedup groups ---------- */
const SLOT_KB_BAND = {
  squat:['kb_double_front_squat'],
  single:['kb_rack_split_squat','kb_reverse_lunge'],
  hinge:['kb_rdl','kb_single_leg_rdl','kb_single_arm_swing','kb_clean','band_good_morning','band_standing_ham_curl'],
  glutes:['band_glute_bridge'],
  hpush:['kb_floor_press','band_chest_press'],
  hpull:['kb_gorilla_row'],
  vpull:['band_lat_pulldown'],
  vpush:['kb_single_arm_ohp','kb_clean_press','kb_push_press','kb_snatch'],
  rear:['band_face_pull','band_external_rotation','kb_halo'],
  triceps:['band_triceps_pushdown'],
  core:['kb_front_rack_carry','band_pallof_press','kb_turkish_get_up'],
  core2:['kb_suitcase_carry','band_woodchopper','kb_windmill']
};

const FAM_KB_BAND = {
  kb_double_front_squat:'sq', kb_rack_split_squat:'lunge', kb_reverse_lunge:'lunge',
  kb_rdl:'rdl', kb_single_leg_rdl:'srdl', kb_swing:'kbswing', kb_single_arm_swing:'kbswing',
  kb_floor_press:'flat', band_chest_press:'flat',
  kb_single_arm_ohp:'ohp', kb_clean_press:'ohp', kb_push_press:'ohp', band_press:'ohp',
  kb_gorilla_row:'row', band_row:'row', band_lat_pulldown:'vpull',
  band_face_pull:'rear', band_pull_apart:'rear',
  band_triceps_pushdown:'pushdown', band_curl:'curl',
  band_glute_bridge:'thr', band_good_morning:'gm', band_standing_ham_curl:'lcurl',
  band_pallof_press:'pallof', band_woodchopper:'chop', kb_windmill:'chop',
  kb_suitcase_carry:'carry', kb_front_rack_carry:'carry'
};

if(typeof EX!=='undefined'){
  for(const [k,u] of Object.entries(EX_KB_BAND_UPGRADES)) if(EX[k]) Object.assign(EX[k], u);
  Object.assign(EX, EX_KB_BAND);
}
if(typeof NEED_MORE!=='undefined'){
  for(const [k,u] of Object.entries(NEED_KB_BAND_UPGRADES)) NEED_MORE[k]=Object.assign({}, NEED_MORE[k]||{}, u);
  Object.assign(NEED_MORE, NEED_KB_BAND);
}
