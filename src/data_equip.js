/* ---------- the equipment registry: every piece Spotter knows, in one place ----------
   GEAR   key: {n: its name, s: a shorter one for the middle of a sentence, a: the same (with "a" or "an" where it needs one), c: its category, ic: its drawing,
          cfg: 1 when it opens a setup sheet, enh: what it adds when it doesn't open exercises of its own, kw: other words people search for}
   GCFG   what each setup sheet asks. Saved per place in loadout.gearConfig[key] (cleanGearCfg in core.js checks every value).
          t 'one' picks one, 'many' any number, 'flag' is on or off. Weights are pounds; kg lists the choices for people who use kilos.
          own: a number of your own is fine too, between these. r: the same limits when there's nowhere to type one. d: where it starts.
          Dumbbells and kettlebells keep their weights where they've always been (g.db, g.one, g.kb, g.kbOne), so old backups still open.
   A piece with no gearConfig (saved before this existed, or a gym you don't want to describe) counts as any kind of it, as before.
   NEED_GEAR  what an exercise needs, now that a need can name a kind: 'bench:inc' is a bench that inclines, 'bands:hi' a band you can
          pull down from above. GEAR_IS says what each of those means.

   What a piece does for you is worked out, never typed in (gearRole, loadouts.js): it opens exercises (some exercise's NEED names
   it), it adds to ones you have (enh), or it's saved for exercises still to come. */
const EQ_CATS=[['free','Free weights & bars','Free weights'],['bands','Bands & suspension','Bands'],['wear','Wearables & accessories','Wearables'],['racks','Racks, benches & bars','Racks'],
  ['machines','Cables & machines','Machines'],['cardio','Cardio, turf & combat','Cardio'],['mobility','Yoga, Pilates & mobility','Mobility'],['recovery','Recovery tools','Recovery'],['spa','Spa & pool','Spa & pool']];
const GEAR={
  // free weights and bars
  db:{n:'Dumbbells',a:'dumbbells',c:'free',ic:'db',cfg:1,kw:'dumbells free weights powerblock adjustable'},
  kettlebell:{n:'Kettlebells',a:'a kettlebell',c:'free',ic:'kb',cfg:1,kw:'kb bell'},
  barbell:{n:'Barbell',a:'a barbell',c:'free',ic:'bb',cfg:1,kw:'olympic bar'},
  ez_bar:{n:'EZ-bar',s:'EZ-bar',a:'an EZ-bar',c:'free',ic:'ezbar',cfg:1,kw:'curl bar ez curl'},
  trap_bar:{n:'Trap / Hex bar',s:'trap bar',a:'a trap bar',c:'free',ic:'trapbar',cfg:1,kw:'hexagonal deadlift bar'},
  plates:{n:'Weight plates',a:'weight plates',c:'free',ic:'plate',cfg:1,enh:'Enhances crunches & glute bridges',kw:'bumper plate disc'},
  ssb:{n:'Safety squat bar',a:'a safety squat bar',c:'free',ic:'bb',kw:'ssb yoke specialty'},
  club:{n:'Steel club / Macebell',s:'steel club',a:'a steel club',c:'free',ic:'club',cfg:1,kw:'mace indian clubs specialty'},
  // bands and suspension
  bands:{n:'Resistance bands',a:'a resistance band',c:'bands',ic:'bands',cfg:1,kw:'loop tube mini glute pull-up assist door anchor handles hip circle'},
  rings:{n:'Suspension trainer / Gymnastic rings',s:'suspension trainer',a:'gymnastic rings or a suspension trainer',c:'bands',ic:'rings',kw:'trx straps'},
  // worn, held and carried
  vest:{n:'Weighted vest',a:'a weighted vest',c:'wear',ic:'vest',cfg:1,enh:'Enhances bodyweight & cardio moves',kw:'weight vest ruck'},
  ankle_wt:{n:'Ankle / Wrist weights',s:'ankle weights',a:'ankle weights',c:'wear',ic:'cuff',cfg:1,enh:'Enhances leg raises & hip exercises',kw:'ankle weight wrist weight'},
  dip_belt:{n:'Dip / Weighted pull-up belt',s:'dip belt',a:'a dip belt',c:'wear',ic:'belt',cfg:1,enh:'Enhances pull-ups & dips',kw:'chain belt'},
  med_ball:{n:'Medicine ball / Wall ball',s:'medicine ball',a:'a medicine ball',c:'wear',ic:'ball',cfg:1,kw:'med ball'},
  slam_ball:{n:'Slam ball',a:'a slam ball',c:'wear',ic:'ball',cfg:1,kw:'dead ball'},
  sandbag:{n:'Sandbag / Bulgarian bag',s:'sandbag',a:'a sandbag',c:'wear',ic:'bag',cfg:1,kw:'sand bag'},
  ab_wheel:{n:'Ab wheel / Roller',s:'ab wheel',a:'an ab wheel',c:'wear',ic:'wheel',kw:'abs roller'},
  fat_grips:{n:'Fat grips',a:'fat grips',c:'wear',ic:'grip',enh:'Enhances curls & rows',kw:'thick bar grip'},
  straps:{n:'Lifting straps',a:'lifting straps',c:'wear',ic:'cuff',enh:'Enhances heavy rows & deadlifts',kw:'wrist straps'},
  lift_belt:{n:'Weightlifting belt',a:'a weightlifting belt',c:'wear',ic:'belt',enh:'Enhances heavy squats & deadlifts',kw:'lifting belt'},
  gripper:{n:'Grip strengthener',a:'a grip strengthener',c:'wear',ic:'grip',kw:'hand gripper'},
  // racks, benches and calisthenics
  bench:{n:'Bench',a:'a bench',c:'racks',ic:'bench',cfg:1,kw:'incline decline flat adjustable'},
  pullup:{n:'Pull-up bar',a:'a pull-up bar',c:'racks',ic:'pullup',cfg:1,kw:'chin-up doorway'},
  step:{n:'Plyo box / Step',s:'step or box',a:'a step or box',c:'racks',ic:'step',cfg:1,kw:'jump box aerobic step'},
  rack:{n:'Squat rack / Power cage',s:'squat rack',a:'a squat rack',c:'racks',ic:'rack',kw:'half rack'},
  smith:{n:'Smith machine',s:'Smith machine',a:'a Smith machine',c:'racks',ic:'machines'},
  dip_bar:{n:'Dip station / Power tower',s:'dip station',a:'a dip station',c:'racks',ic:'dip',kw:'dip bars captains chair'},
  landmine:{n:'Landmine',a:'a landmine attachment',c:'racks',ic:'bb'},
  parallettes:{n:'Parallettes / Push-up handles',s:'parallettes',a:'parallettes or push-up handles',c:'racks',ic:'dip',kw:'push up bars'},
  sliders:{n:'Sliders',a:'sliders or a towel on a smooth floor',c:'racks',ic:'plate',kw:'gliding discs towel'},
  chair:{n:'Sturdy chair',a:'a sturdy chair',c:'racks',ic:'chair'},
  table:{n:'Sturdy table or desk',s:'sturdy table',a:'a sturdy table or desk',c:'racks',ic:'table'},
  barre:{n:'Ballet barre or rail',s:'ballet barre',a:'a ballet barre or rail',c:'racks',ic:'bench'},
  stall_bars:{n:'Stall bars',a:'stall bars',c:'racks',ic:'ladder',kw:'swedish ladder wall bars'},
  hangboard:{n:'Hangboard / Fingerboard',s:'hangboard',a:'a hangboard',c:'racks',ic:'pullup',kw:'climbing grip'},
  // cables and machines
  cable:{n:'Cable machine',a:'a cable machine',c:'machines',ic:'cable',cfg:1,kw:'functional trainer pulley crossover'},
  leg_ext_curl:{n:'Leg extension & curl',s:'leg extension and curl machine',a:'a leg extension or curl machine',c:'machines',ic:'machines',cfg:1,kw:'hamstring quad'},
  lat_pull:{n:'Lat pulldown',a:'a lat pulldown machine',c:'machines',ic:'cable'},
  row_mach:{n:'Seated Row Machine',s:'seated row machine',a:'a seated row machine',c:'machines',ic:'machines'},
  chest_mach:{n:'Chest press / Pec deck',s:'chest press machine',a:'a chest press or pec deck machine',c:'machines',ic:'machines',kw:'fly'},
  shoulder_mach:{n:'Shoulder press machine',s:'shoulder press machine',a:'a shoulder press machine',c:'machines',ic:'machines'},
  assist_mach:{n:'Assisted pull-up / dip machine',s:'assisted pull-up machine',a:'an assisted pull-up and dip machine',c:'machines',ic:'machines',kw:'gravitron'},
  leg_press:{n:'Leg press / Hack squat',s:'leg press',a:'a leg press or hack squat',c:'machines',ic:'machines'},
  belt_squat:{n:'Belt squat',a:'a belt squat machine',c:'machines',ic:'machines'},
  calf_mach:{n:'Calf machine',a:'a calf raise machine',c:'machines',ic:'machines'},
  hip_abd:{n:'Hip abductor / adductor',s:'hip abductor machine',a:'a hip abductor and adductor machine',c:'machines',ic:'machines',kw:'inner outer thigh'},
  hip_thrust_mach:{n:'Hip thrust machine',a:'a hip thrust machine',c:'machines',ic:'machines',kw:'glute drive'},
  back_ext:{n:'Back extension bench / GHD',s:'back extension bench',a:'a back extension bench',c:'machines',ic:'bench',kw:'roman chair glute ham'},
  preacher:{n:'Preacher curl bench',a:'a preacher curl bench',c:'machines',ic:'bench',kw:'biceps'},
  rev_hyper:{n:'Reverse hyper',a:'a reverse hyper',c:'machines',ic:'bench',kw:'hyperextension'},
  // cardio, turf and combat
  rope:{n:'Jump rope',a:'a jump rope',c:'cardio',ic:'rope',cfg:1,kw:'skipping rope speed weighted cordless ropeless'},
  treadmill:{n:'Treadmill',a:'a treadmill',c:'cardio',ic:'tread',cfg:1,kw:'walking pad incline'},
  bike:{n:'Exercise bike',a:'an exercise bike',c:'cardio',ic:'bike',cfg:1,kw:'spin recumbent air assault echo stationary'},
  out:{n:'Room to walk or run',a:'somewhere to walk or run',c:'cardio',ic:'out',kw:'outside track'},
  stair_climber:{n:'Stair climber',a:'a stair climber',c:'cardio',ic:'stairs',kw:'stairmaster'},
  elliptical:{n:'Elliptical',a:'an elliptical',c:'cardio',ic:'ellip',kw:'cross trainer'},
  rower:{n:'Rowing Machine (Erg)',s:'rowing machine',a:'a rowing machine (erg)',c:'cardio',ic:'rower',kw:'concept2'},
  skierg:{n:'SkiErg',s:'SkiErg',a:'a SkiErg',c:'cardio',ic:'skierg'},
  sled:{n:'Sled / Prowler & turf',s:'sled',a:'a turf sled',c:'cardio',ic:'sled'},
  ropes:{n:'Battle ropes',a:'battle ropes',c:'cardio',ic:'waves'},
  ladder:{n:'Agility ladder / Cones',s:'agility ladder',a:'an agility ladder or cones',c:'cardio',ic:'ladder',enh:'Enhances quick feet & shuffles',kw:'speed ladder'},
  heavy_bag:{n:'Heavy punching bag',a:'a heavy punching bag',c:'cardio',ic:'bag',kw:'boxing'},
  speed_bag:{n:'Speed / Reflex bag',s:'speed bag',a:'a speed bag',c:'cardio',ic:'ball',kw:'boxing'},
  // yoga, Pilates and mobility
  mat:{n:'Yoga mat',a:'a yoga mat',c:'mobility',ic:'mat',enh:'Enhances floor work & stretching',kw:'exercise mat'},
  yoga_blocks:{n:'Yoga blocks',a:'yoga blocks',c:'mobility',ic:'block',enh:'Enhances stretches & yoga poses'},
  yoga_strap:{n:'Yoga strap',a:'a yoga strap',c:'mobility',ic:'cuff',enh:'Enhances thigh & triceps stretches'},
  swiss_ball:{n:'Stability / Swiss ball',s:'stability ball',a:'a stability ball',c:'mobility',ic:'ball',kw:'exercise ball'},
  bosu:{n:'BOSU ball',s:'BOSU ball',a:'a BOSU ball',c:'mobility',ic:'bosu',kw:'half ball balance'},
  balance_board:{n:'Balance board',a:'a balance board',c:'mobility',ic:'bosu',kw:'wobble board'},
  slant_board:{n:'Slant board / Wedge',s:'slant board',a:'a slant board',c:'mobility',ic:'wedge',kw:'squat wedge calf'},
  pilates_ring:{n:'Pilates ring',s:'Pilates ring',a:'a Pilates ring',c:'mobility',ic:'ring',kw:'magic circle'},
  reformer:{n:'Pilates reformer',s:'Pilates reformer',a:'a Pilates reformer',c:'mobility',ic:'bench'},
  // recovery: none of these add exercises to a workout, they shape the cool-down and rest days
  foam_roller:{n:'Foam roller',a:'a foam roller',c:'recovery',ic:'foam'},
  massageball:{n:'Massage ball / Lacrosse ball',s:'massage ball',a:'a massage ball',c:'recovery',ic:'massageball'},
  massagegun:{n:'Massage gun',a:'a massage gun',c:'recovery',ic:'massagegun',kw:'theragun percussion'},
  comp_boots:{n:'Compression boots',a:'compression boots',c:'recovery',ic:'boots',kw:'normatec'},
  heat_ice:{n:'Heating pad / Ice pack',s:'heating pad',a:'a heating pad or ice pack',c:'recovery',ic:'pack',kw:'hot cold'},
  sauna:{n:'Sauna',a:'a sauna',c:'spa',ic:'sauna'},
  steam:{n:'Steam room',a:'a steam room',c:'spa',ic:'steam'},
  coldplunge:{n:'Cold plunge / Ice bath',s:'cold plunge',a:'a cold plunge or ice bath',c:'spa',ic:'coldplunge'},
  tub:{n:'Bathtub',a:'a bathtub',c:'spa',ic:'tub',kw:'bath'},
  pool:{n:'Lap pool',a:'a pool',c:'spa',ic:'pool',kw:'swimming'}
};
// long loop bands: key, name, the pounds they pull from start to full stretch, and the color most brands use (with its swatch)
const LOOPS=[['xl','X-Light',5,15,'Yellow','#F2C335'],['l','Light',15,35,'Red','#D8433B'],['m','Medium',25,65,'Black','#23232A'],['h','Heavy',35,85,'Purple','#7B4FC9'],['xh','X-Heavy',50,125,'Green','#2F9E5B'],['xxh','XX-Heavy',65,175,'Blue','#2F6FD6']];
const LOOP5=['xl','l','m','h','xh'], MINIS=[['l','Light',12],['m','Medium',22],['h','Heavy',35]];

const GCFG={
  barbell:[{k:'bar',t:'one',l:'Bar weight',o:[45,35,20],kg:[20,15,10],r:[5,120],d:45,w:1},
    {k:'max',t:'one',l:'Max total weight',s:'With the bar',o:[135,225,315,0],kg:[60,100,140,0],n:{0:'Full gym / no cap'},own:[45,1000],d:0,w:1},
    {k:'step',t:'one',l:'Smallest jump',s:'Counting both sides',o:[5,10,2.5],kg:[2.5,5,1],r:[.5,25],n:{2.5:'2.5 lb micro-plates',kg1:'1 kg micro-plates'},d:5,w:1}],
  ez_bar:[{k:'bar',t:'one',l:'Bar weight',o:[20,15,25],kg:[10,7.5,12.5],r:[5,60],d:20,w:1},{k:'max',t:'one',l:'Max load',s:'With the bar',o:['share'],n:{share:'Shares barbell plates'},own:[15,400],d:'share',w:1}],
  trap_bar:[{k:'bar',t:'one',l:'Bar weight',o:[45,60],kg:[20,27.5],r:[5,120],d:45,w:1},{k:'max',t:'one',l:'Max load',s:'With the bar',o:['share'],n:{share:'Shares barbell plates'},own:[45,1000],d:'share',w:1}],
  plates:[{k:'w',t:'many',l:'Plate sizes you have',o:[2.5,5,10,25,35,45],kg:[1.25,2.5,5,10,15,20,25],own:[1,100],w:1}],
  club:[{k:'w',t:'many',l:'Weights you have',o:[5,10,15,20,25],kg:[2,4,6,8,10],own:[1,80],w:1}],
  vest:[{k:'adj',t:'one',l:'What kind',o:[0,1],n:{0:'Fixed weight',1:'Adjustable'},d:0},
    {k:'w',t:'one',l:c=>c.adj?'Most it holds':'How heavy',o:[10,15,20,30,40,50,60],kg:[5,7.5,10,15,20,25,30],own:[2,150],d:20,w:1},
    {k:'step',t:'one',l:'Smallest change',o:[5,2.5,10],kg:[2.5,1,5],r:[.5,25],d:5,w:1,if:c=>!!c.adj}],
  ankle_wt:[{k:'w',t:'many',l:'Weight on each limb',s:'A 5 lb pair is 5',o:[1,2,3,5,10],kg:[.5,1,1.5,2.5,5],own:[.5,30],w:1}],
  dip_belt:[{k:'src',t:'one',l:'What you hang from it',o:['plates','db','max'],n:{plates:'Shares barbell plates',db:'Uses dumbbells',max:'My own max'},d:'plates'},
    {k:'max',t:'num',l:'Most weight you can hang',own:[5,300],d:90,w:1,if:c=>c.src==='max'}],
  med_ball:[{k:'w',t:'many',l:'Weights you have',o:[4,6,8,10,12,14,16,20,25,30],kg:[2,3,4,5,6,7,8,9,10,12],own:[1,60],w:1}],
  slam_ball:[{k:'w',t:'many',l:'Weights you have',o:[10,15,20,25,30,40,50],kg:[4,6,8,10,12,15,20],own:[2,150],w:1}],
  sandbag:[{k:'w',t:'many',l:'Weights you have',o:[20,35,50,75,100],kg:[10,15,20,30,45],own:[5,300],w:1}],
  bench:[{k:'t',t:'one',l:'What kind',o:['flat','inc','dec'],n:{flat:'Flat only',inc:'Adjustable (Incline)',dec:'Incline + Decline'},d:'flat'}],
  pullup:[{k:'t',t:'one',l:'What kind',o:['door','full'],n:{door:'Doorway bar',full:'Wall / Rack bar'},x:{door:'Low clearance, so no kipping, muscle-ups or wide pulls',full:'Full clearance'},d:'door'}],
  step:[{k:'k',t:'many',l:'Heights you have',o:['low','med','full'],n:{low:'Low step (6–12")',med:'Medium (16–20")',full:'Full plyo box (20/24/30")'},d:['med']}],
  cable:[{k:'t',t:'one',l:'What kind',o:['single','dual'],n:{single:'Single stack',dual:'Dual / Functional trainer'},x:{single:'One pulley, so one-arm versions instead of two-arm flyes',dual:'Two pulleys, for flyes and crossovers'},d:'single'},
    {k:'att',t:'many',l:'Attachments',s:'Optional. Leave blank if it has them all',o:['rope','bar','v','cuff'],n:{rope:'Rope',bar:'Lat / Straight bar',v:'V-handle',cuff:'Ankle cuff'},opt:1}],
  leg_ext_curl:[{k:'t',t:'one',l:'What it does',o:['both','ext','curl'],n:{both:'Both',ext:'Extension only',curl:'Curl only'},d:'both'}],
  rope:[{k:'k',t:'many',l:'What kind',s:'Pick every one you have',o:['std','cordless'],n:{std:'Standard speed rope',cordless:'Cordless / ropeless'},d:['std']},
    {k:'w',t:'many',l:'Weighted jump rope',s:'Pick its weights if you have one',o:[.25,.5,1,2],kg:[.1,.25,.5,1],own:[.1,10],w:1,opt:1}],
  treadmill:[{k:'t',t:'one',l:'What kind',o:['std','inc'],n:{std:'Standard',inc:'Incline / Walking pad'},x:{std:'Walks, runs and hills',inc:'Walks and incline walks, no running'},d:'std'}],
  bike:[{k:'k',t:'many',l:'What kind',s:'Pick every one you have',o:['up','rec','air'],n:{up:'Upright / Spin',rec:'Recumbent',air:'Air / Assault bike'},d:['up']}],
  // bands: any mix of the three styles. loopC is your own bands: {i: an id, n: a name or color, a and b: its pounds from start to stretch}
  bands:[{k:'loop',t:'many',l:'Long loop / pull-up bands (41")',o:LOOPS.map(x=>x[0])},{k:'tube',t:'many',l:'Tube bands with handles',o:[10,20,30,40,50],kg:[5,10,15,20,25],own:[2,200],w:1},{k:'door',t:'flag',l:'Door anchor'},{k:'mini',t:'many',l:'Mini / glute loops (12")',o:MINIS.map(x=>x[0])}]
};
// one tap for the sets people really buy: [name, what it sets, and for people who use kilos: name, what it sets (in kilos)].
// Dumbbells and kettlebells are lists of weights (any: 1 means a full rack, any weight); the rest are gearConfig values.
// A bands preset adds to the styles you already picked; every other preset replaces what was there
const GPRE={
  db:[['5–25 lb pairs',{w:[5,10,15,20,25]},'2–10 kg pairs',{w:[2,4,6,8,10]}],['5–50 lb pairs',{w:[5,10,15,20,25,30,35,40,45,50]},'2–22 kg pairs',{w:[2,4,6,8,10,12,14,16,18,20,22]}],
    ['Full gym 5–100 lb',{w:[5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100]},'Full gym 2–45 kg',{w:[2,4,6,8,10,12,14,16,18,20,22,24,26,28,30,32,34,36,40,45]}]],
  kettlebell:[['15, 25 and 35 lb',{w:[15,25,35]},'8, 12 and 16 kg',{w:[8,12,16]}],['Full gym rack',{any:1},'Full gym rack',{any:1}]],
  barbell:[['Home set, to 225 lb',{bar:45,max:225,step:5},'Home set, to 100 kg',{bar:20,max:100,step:2.5}],['Full gym',{bar:45,max:0,step:5},'Full gym',{bar:20,max:0,step:2.5}]],
  bands:[['Standard 5-band set (5–125 lb)',{loop:LOOP5},'Standard 5-band set (2–57 kg)',{loop:LOOP5}],['Tube set with door anchor',{tube:[10,20,30,40,50],door:1},'Tube set with door anchor',{tube:[5,10,15,20,25],door:1}],['Mini loop set',{mini:['l','m','h']},'Mini loop set',{mini:['l','m','h']}]],
  plates:[['Full set',{w:[2.5,5,10,25,35,45]},'Full set',{w:[1.25,2.5,5,10,15,20,25]}]],
  vest:[['20 lb fixed',{adj:0,w:20},'10 kg fixed',{adj:0,w:10}],['Adjustable to 40 lb',{adj:1,w:40,step:5},'Adjustable to 20 kg',{adj:1,w:20,step:2.5}]],
  ankle_wt:[['5 lb pair',{w:[5]},'2.5 kg pair',{w:[2.5]}],['2 and 5 lb pairs',{w:[2,5]},'1 and 2.5 kg pairs',{w:[1,2.5]}]],
  slam_ball:[['20 lb',{w:[20]},'10 kg',{w:[10]}],['Gym set 10–50 lb',{w:[10,15,20,25,30,40,50]},'Gym set 4–20 kg',{w:[4,6,8,10,12,15,20]}]],
  med_ball:[['10 lb',{w:[10]},'5 kg',{w:[5]}],['Gym set 6–20 lb',{w:[6,8,10,12,14,16,20]},'Gym set 3–9 kg',{w:[3,4,5,6,7,8,9]}]],
  rope:[['Speed rope',{k:['std']},'Speed rope',{k:['std']}],['Speed + 1 lb weighted',{k:['std'],w:[1]},'Speed + 0.5 kg weighted',{k:['std'],w:[.5]}],['Cordless',{k:['cordless']},'Cordless',{k:['cordless']}]],
  cable:[['Home single stack',{t:'single'},'Home single stack',{t:'single'}],['Gym functional trainer',{t:'dual'},'Gym functional trainer',{t:'dual'}]]
};
const KBL={lb:[10,15,20,25,26,30,35,44,53,70],kg:[4,6,8,10,12,14,16,20,24,28,32]};

/* gear that adds to exercises you already have, without weight of its own: a reminder in the exercise's tip line, before its first
   set. [the piece, what to say, on which exercises] */
const GEAR_CUES=[
  ['straps','Use your straps if your grip gives out before the muscle does.',['bb_deadlift','trap_bar_deadlift','bb_rdl','db_rdl','bb_row','bb_pendlay_row','bb_shrug','db_shrug','landmine_meadows_row']],
  ['lift_belt','Wear your belt for the heaviest sets, and push your middle out against it.',['back_squat','bb_front_squat','bb_deadlift','trap_bar_deadlift','bb_rdl','bb_ohp']],
  ['fat_grips','Try your fat grips here. Go a step lighter if your hands tire first.',['db_curl','hammer_curl','bb_curl','ez_bar_curl','incline_db_curl','concentration_curl','one_arm_row','db_bent_row']],
  ['yoga_blocks','Rest your hands on your blocks if the floor feels far away.',['yog_low_lunge','yog_downward_dog','yog_warrior_1','hamstring_stretch','pigeon_stretch','mob_worlds_greatest','hip_flexor_stretch']],
  ['yoga_strap','Loop your strap to reach a little further without pulling hard.',['quad_stretch','triceps_stretch','couch_stretch','hamstring_stretch']],
  ['ladder','Set out your ladder or cones to give your feet a target.',['ath_fast_feet','ath_lateral_shuffle','high_knees','ply_lateral_skater']],
  ['mat','Lay your mat down for this one.',['dead_bug','bird_dog','glute_bridge','plank','crunch','childs_pose','cobra_stretch','knee_to_chest','figure_four_stretch','yog_supine_twist','yog_cat_cow']]
];

/* what a kind of a piece means. c is its gearConfig, g the whole loadout. (no config: any kind, so hasEq never asks) */
// somewhere to fix a band: from above, or at chest height. A long loop can go round a bar or a rack; handles need the door anchor or a rack
const bandAnchor=(g,c,hi,loop)=>!!c.door||hasEq(g,'rack')||hasEq(g,'smith')||hasEq(g,'stall_bars')||(hi&&loop&&(hasEq(g,'pullup')||hasEq(g,'rings')));
const hasLoop=c=>(c.loop||[]).length+(c.loopC||[]).length>0, hasTube=c=>(c.tube||[]).length>0, hasMini=c=>(c.mini||[]).length>0;
const GEAR_IS={
  bench:{inc:c=>c.t!=='flat',dec:c=>c.t==='dec'},
  pullup:{full:c=>c.t==='full'},
  step:{low:c=>(c.k||[]).includes('low'),sit:c=>(c.k||[]).some(x=>x!=='low'),box:c=>(c.k||[]).some(x=>x!=='low')},
  cable:{dual:c=>c.t==='dual',...Object.fromEntries(['rope','bar','v','cuff'].map(a=>[a,c=>!(c.att||[]).length||c.att.includes(a)]))},
  leg_ext_curl:{ext:c=>c.t!=='curl',curl:c=>c.t!=='ext'},
  treadmill:{run:c=>c.t!=='inc'},
  bike:{up:c=>(c.k||[]).includes('up'),rec:c=>(c.k||[]).includes('rec'),air:c=>(c.k||[]).includes('air')},
  bands:{loop:hasLoop,hand:c=>hasLoop(c)||hasTube(c),hip:c=>hasMini(c)||hasLoop(c),
    hi:(c,g)=>(hasLoop(c)&&bandAnchor(g,c,1,1))||(hasTube(c)&&bandAnchor(g,c,1,0)),mid:(c,g)=>(hasLoop(c)||hasTube(c))&&bandAnchor(g,c,0,0),press:(c,g)=>hasLoop(c)||(hasTube(c)&&bandAnchor(g,c,0,0))}
};
// a kind of a piece, in a sentence
const GEAR_ISA={'bench:inc':'an adjustable bench','bench:dec':'a bench that declines','pullup:full':'a wall or rack pull-up bar','step:low':'a low step','step:sit':'a box or step at knee height','step:box':'a plyo box',
  'cable:dual':'a dual cable machine','cable:rope':'a cable machine with a rope','cable:bar':'a cable machine with a bar','cable:v':'a cable machine with a V-handle','cable:cuff':'a cable machine with an ankle cuff',
  'leg_ext_curl:ext':'a leg extension machine','leg_ext_curl:curl':'a leg curl machine','treadmill:run':'a treadmill you can run on','bike:up':'an upright or spin bike','bike:rec':'a recumbent bike','bike:air':'an air bike',
  'bands:loop':'a long loop band','bands:hand':'a loop or tube band','bands:hip':'a mini or loop band','bands:hi':'a band and somewhere high to anchor it','bands:mid':'a band and a door anchor or rack','bands:press':'a loop band, or tubes with a door anchor'};
// which styles of band each kind of band exercise can use, handiest first
const BAND_FOR={hand:['loop','tube'],hip:['mini','loop'],loop:['loop'],hi:['loop','tube'],mid:['loop','tube'],press:['loop','tube']};

/* what exercises need, brought up to date with the registry. Exercises not listed here keep the needs they had */
const NEED_GEAR={
  // bands, by the style that works and whether they need fixing to something
  band_pull_apart:{need:[['bands:hand']]}, band_row:{need:[['bands:hand']]}, band_curl:{need:[['bands:hand']]}, band_press:{need:[['bands:hand']]}, rot_band_archer:{need:[['bands:hand']]}, band_shoulder_dislocates:{need:[['bands:hand']]},
  band_lateral_walk:{need:[['bands:hip']]}, band_glute_bridge:{need:[['bands:hip']]}, band_standing_ham_curl:{need:[['bands:hip']]}, band_good_morning:{need:[['bands:loop']]},
  band_lat_pulldown:{need:[['bands:hi']]}, band_triceps_pushdown:{need:[['bands:hi']]}, band_woodchopper:{need:[['bands:hi']]}, rot_band_chop:{need:[['bands:hi']]},
  band_face_pull:{need:[['bands:mid']]}, band_external_rotation:{need:[['bands:mid']]}, band_pallof_press:{need:[['bands:mid']]}, rot_band_lift:{need:[['bands:mid']]}, rot_band_punch:{need:[['bands:mid']]}, band_chest_press:{need:[['bands:press']]},
  assisted_nordic_curl:{need:[['bands:loop','lat_pull']]}, band_assisted_pull_up:{need:[['pullup','rings'],['bands:loop','step:sit','chair','bench']]}, foot_assisted_dip:{need:[['dip_bar','chair']]},
  // benches that incline or decline
  bb_incline_bench:{need:[['barbell'],['bench:inc'],['rack']],load:'bb'}, smith_incline_press:{need:[['smith'],['bench:inc']],load:'smith'}, incline_db_curl:{need:[['bench:inc']],load:'db'}, incline_ez_oh_ext:{need:[['ez_bar'],['bench:inc']],load:'ez'},
  bb_seated_ohp:{need:[['barbell'],['bench:inc'],['rack']],load:'bb'}, smith_ohp:{need:[['smith'],['bench:inc']],load:'smith'}, db_decline_press:{need:[['bench:dec']],load:'db'},
  // two pulleys, and the right handle
  cable_fly_mid:{need:[['cable:dual'],['bench']],load:'stack'}, cable_fly_high_low:{need:[['cable:dual']],load:'stack'}, cable_fly_low_high:{need:[['cable:dual']],load:'stack'}, cable_rear_delt_fly:{need:[['cable:dual']],load:'stack'}, cable_y_raise:{need:[['cable:dual']],load:'stack'}, high_cable_double_curl:{need:[['cable:dual']],load:'stack'},
  face_pull:{need:[['cable:rope']],load:'stack'}, cable_pull_through:{need:[['cable:rope']],load:'stack'}, cable_rope_hammer_curl:{need:[['cable:rope']],load:'stack'}, cable_oh_rope_ext:{need:[['cable:rope']],load:'stack'}, cable_rope_pushdown:{need:[['cable:rope']],load:'stack'}, cable_rope_crunch:{need:[['cable:rope']],load:'stack'},
  triceps_pushdown:{need:[['cable:bar','cable:v','cable:rope']],load:'stack'}, cable_curl:{need:[['cable:bar']],load:'stack'}, cable_row:{need:[['cable:v','cable:bar']],load:'stack'}, cable_row_wide:{need:[['cable:bar']],load:'stack'}, straight_arm_pulldown:{need:[['cable:bar','cable:rope','lat_pull']],load:'stack'},
  lat_pulldown:{need:[['lat_pull','cable:bar','machines']],load:'stack'}, lat_pulldown_neutral:{need:[['lat_pull','cable:v']],load:'stack'}, cable_glute_kickback:{need:[['cable:cuff']],load:'stack'},
  // bars with headroom and width; hanging also works from stall bars or a hangboard
  chest_to_bar_pull_up:{need:[['pullup:full','rings']]}, archer_pull_up:{need:[['pullup:full','rings']]}, dead_hang:{need:[['pullup','rings','stall_bars','hangboard']]}, hanging_knee_raise:{need:[['pullup','stall_bars']]}, hanging_leg_raise:{need:[['pullup','stall_bars']]},
  // steps and boxes by height
  ply_box_jump:{need:[['step:low']]}, lnd_step_off_stick:{need:[['step:low']]}, box_jump_step_down:{need:[['step:box']]}, box_pistol_squat:{need:[['bench','chair','step:sit']]}, heel_elev_squat:{need:[['step:low','plates','slant_board']],load:'db',bwOk:1},
  // one machine that extends, curls, or both
  leg_extension:{need:[['leg_ext_curl:ext','machines']],load:'mach'}, leg_curl:{need:[['leg_ext_curl:curl','machines']],load:'mach'}, seated_leg_curl:{need:[['leg_ext_curl:curl']],load:'mach'}, standing_leg_curl:{need:[['leg_ext_curl:curl']],load:'mach'},
  // the machine that lifts part of your weight, not just any bar
  assisted_pull_up:{need:[['assist_mach','machines']],load:'mach'}, assisted_chest_dip:{need:[['assist_mach']],load:'mach'}, assisted_tricep_dip:{need:[['assist_mach']],load:'mach'},
  mach_hip_thrust:{need:[['hip_thrust_mach']],load:'mach'}, preacher_curl:{need:[['preacher'],['ez_bar','barbell','machines']],load:'ez'}, trap_bar_deadlift:{need:[['trap_bar']],load:'trap'},
  ab_wheel_rollout:{need:[['ab_wheel']]},
  // cardio by the machine's kind
  easy_jog:{need:[['out','treadmill:run']]}, treadmill_easy_run:{need:[['treadmill:run']]}, treadmill_hill_int:{need:[['treadmill:run']]}, spin_bike_z2:{need:[['bike:up']]}, spin_bike_climb_int:{need:[['bike:up']]}, air_bike_steady:{need:[['bike:air']]}, air_bike_sprint_int:{need:[['bike:air']]}, recumbent_bike_flush:{need:[['bike:rec']]},
  med_ball_rot_slam:{need:[['slam_ball','med_ball']]}, med_ball_oh_slam:{need:[['slam_ball','med_ball']]}, bear_hug_carry:{need:[['sandbag','plates','db','kb','barbell']]}
};
if(typeof NEED_MORE!=='undefined') Object.assign(NEED_MORE,NEED_GEAR);
