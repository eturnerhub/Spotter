/* ---------- Smart Activity Logger (Phase 3: 2-Tap Real-Life Adaptive Coaching) ----------
   Offline catalog of ~28 everyday sports, activities and physical chores with 2024 Adult Compendium MET estimates
   and 3-4 natural real-world presets each (zero manual muscle picking).
   Readiness & smart swaps apply over 24-48h without EVER adding fake lifting sets to weekly hypertrophy bars. */

const EFFORT_M={easy:{n:'Easy',rpe:.7,cal:.85}, normal:{n:'Normal',rpe:1,cal:1}, brutal:{n:'Brutal',rpe:1.35,cal:1.2}};
const ACT_AREAS={
  upper:{n:'Upper body', ms:['chest','lats','upper_back','side_delts','forearms'], guard:['upper_back','forearms','front_delts'], legCut:0, hingeSwap:0, cool:['chest_stretch','childs_pose']},
  lower:{n:'Lower body', ms:['quads','hamstrings','glutes','calves'], guard:['quads','hamstrings','calves'], legCut:.35, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','hip_flexor_stretch']},
  whole:{n:'Whole body', ms:['quads','glutes','lower_back','upper_back','abs'], guard:['lower_back','quads','upper_back'], legCut:.25, hingeSwap:1, cool:['childs_pose','figure_four_stretch','mob_thoracic_open_book']}};

const ACTIVITIES=[
  {k:'golf', n:'Golf', sp:'golf', kw:'golf,driving range,tee time,links,9 holes,18 holes,putting',
    pre:[
      {k:'range', l:'Driving range', mins:45, met:3.0, cardio:10, ms:['lower_back','obliques','forearms','upper_back'], guard:['lower_back','forearms'], legCut:0, hingeSwap:0, cool:['mob_thoracic_open_book','rot_thread_the_needle'], why:'Swinging at the range works your upper back, core and grip. It goes easy on your legs, so your cool-down adds an upper-back stretch.'},
      {k:'9_cart', l:'9 holes (cart)', mins:110, met:3.3, cardio:20, ms:['lower_back','obliques','forearms'], guard:['lower_back','forearms'], legCut:0, hingeSwap:1, cool:['mob_thoracic_open_book','figure_four_stretch'], why:'9 holes in a cart works your lower back, core and grip. Heavy deadlifts are swapped for exercises that are easier on your back. Leg work stays the same.'},
      {k:'9_walk', l:'9 holes (walking)', mins:120, met:4.3, cardio:45, ms:['quads','calves','lower_back','obliques','forearms'], guard:['lower_back','forearms','calves'], legCut:.25, hingeSwap:1, cool:['calf_stretch','mob_thoracic_open_book','figure_four_stretch'], why:'Walking 9 holes is steady cardio, and the swings work your middle. Legs get a little less today, and your cool-down adds calf and upper-back stretches.'},
      {k:'18_cart', l:'18 holes (cart)', mins:220, met:3.5, cardio:35, ms:['lower_back','obliques','forearms','upper_back'], guard:['lower_back','forearms','obliques'], legCut:0, hingeSwap:1, cool:['mob_thoracic_open_book','figure_four_stretch','hip_flexor_stretch'], why:'18 holes in a cart counts as some cardio and tires your lower back, core and grip. Heavy deadlifts are swapped for exercises that are easier on your back, most leg work stays, and your cool-down adds upper-back and hip stretches.'},
      {k:'18_walk', l:'18 holes (walking)', mins:240, met:4.5, cardio:90, ms:['quads','calves','glutes','lower_back','obliques','forearms'], guard:['lower_back','forearms','obliques','quads','calves'], legCut:.45, hingeSwap:1, cool:['calf_stretch','mob_thoracic_open_book','figure_four_stretch'], why:'Walking 18 holes covers your cardio for the day, so there is none after lifting, and you get a little more food and water. It goes easy on your lower back, core and grip. Some leg work moves to later in the week, and your cool-down adds calf, foot and upper-back stretches.'}
    ]},
  {k:'pickleball', n:'Pickleball', sp:'pickle', kw:'pickleball,paddle,dink,racquet,court',
    pre:[
      {k:'casual', l:'Casual hit', mins:45, met:4.5, cardio:30, ms:['calves','quads','forearms'], guard:['calves'], legCut:.15, hingeSwap:0, cool:['calf_stretch','figure_four_stretch']},
      {k:'matches', l:'1–2 matches', mins:75, met:6.0, cardio:60, ms:['calves','quads','glutes','forearms','side_delts'], guard:['calves','forearms','front_delts'], legCut:.3, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch','chest_stretch']},
      {k:'tourn', l:'Long session / tournament', mins:150, met:6.8, cardio:110, ms:['calves','quads','hamstrings','forearms','side_delts'], guard:['calves','quads','forearms','front_delts'], legCut:.45, hingeSwap:1, cool:['calf_stretch','hamstring_stretch','childs_pose']}
    ]},
  {k:'tennis', n:'Tennis', sp:'tennis', kw:'tennis,racquetball,squash,badminton,court,singles,doubles',
    pre:[
      {k:'casual', l:'Casual hit', mins:45, met:5.0, cardio:35, ms:['calves','quads','forearms','side_delts'], guard:['calves','forearms'], legCut:.15, hingeSwap:0, cool:['calf_stretch','mob_thoracic_open_book']},
      {k:'matches', l:'1–2 matches', mins:90, met:7.3, cardio:75, ms:['calves','quads','glutes','forearms','side_delts','obliques'], guard:['calves','forearms','front_delts','side_delts'], legCut:.35, hingeSwap:0, cool:['calf_stretch','chest_stretch','mob_thoracic_open_book']},
      {k:'tourn', l:'Long session / tournament', mins:160, met:8.0, cardio:120, ms:['calves','quads','hamstrings','forearms','side_delts','lower_back'], guard:['calves','quads','forearms','front_delts','lower_back'], legCut:.5, hingeSwap:1, cool:['calf_stretch','hamstring_stretch','mob_thoracic_open_book']}
    ]},
  {k:'hiking', n:'Hiking', sp:'hike', kw:'hiking,hike,trail,backpacking,trek,mountains,walking hills',
    pre:[
      {k:'easy', l:'Easy flat trail', mins:60, met:4.3, cardio:45, ms:['quads','calves','glutes'], guard:['calves'], legCut:.15, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch']},
      {k:'hills', l:'Moderate hills', mins:120, met:6.0, cardio:90, ms:['quads','glutes','calves','hamstrings'], guard:['quads','calves'], legCut:.4, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','hip_flexor_stretch']},
      {k:'pack', l:'Steep hike with pack', mins:180, met:7.3, cardio:120, ms:['quads','glutes','calves','hamstrings','lower_back','traps'], guard:['quads','calves','lower_back'], legCut:.5, hingeSwap:1, cool:['calf_stretch','figure_four_stretch','childs_pose']}
    ]},
  {k:'climbing', n:'Rock Climbing', sp:'climb', kw:'climbing,bouldering,rock climbing,top rope,lead,crag,grip',
    pre:[
      {k:'boulder', l:'Short bouldering', mins:60, met:5.8, cardio:25, ms:['forearms','lats','upper_back','biceps','abs'], guard:['forearms','lats','biceps'], legCut:0, hingeSwap:0, cool:['chest_stretch','childs_pose','figure_four_stretch']},
      {k:'gym', l:'Full gym session', mins:105, met:6.8, cardio:40, ms:['forearms','lats','upper_back','biceps','abs'], guard:['forearms','lats','upper_back','biceps'], legCut:0, hingeSwap:0, cool:['chest_stretch','childs_pose','hip_flexor_stretch']},
      {k:'outdoor', l:'Half-day outdoor', mins:210, met:7.5, cardio:75, ms:['forearms','lats','upper_back','biceps','quads','calves'], guard:['forearms','lats','upper_back','biceps','calves'], legCut:.25, hingeSwap:1, cool:['chest_stretch','calf_stretch','childs_pose']}
    ]},
  {k:'paddling', n:'Canoeing / Kayaking', sp:'paddle', kw:'paddling,canoeing,kayaking,kayak,canoe,sup,paddleboard,rafting',
    pre:[
      {k:'easy', l:'Easy paddle', mins:45, met:3.5, cardio:30, ms:['lats','upper_back','side_delts','obliques'], guard:['lats','upper_back'], legCut:0, hingeSwap:0, cool:['chest_stretch','mob_thoracic_open_book']},
      {k:'steady', l:'Steady 1–2 hr paddle', mins:90, met:5.0, cardio:65, ms:['lats','upper_back','side_delts','forearms','obliques','lower_back'], guard:['lats','upper_back','forearms','lower_back'], legCut:0, hingeSwap:1, cool:['chest_stretch','mob_thoracic_open_book','childs_pose']},
      {k:'hard', l:'Hard current / long trip', mins:165, met:6.8, cardio:110, ms:['lats','upper_back','side_delts','forearms','lower_back','obliques'], guard:['lats','upper_back','forearms','front_delts','lower_back'], legCut:0, hingeSwap:1, cool:['chest_stretch','childs_pose','mob_thoracic_open_book']}
    ]},
  {k:'basketball', n:'Basketball', sp:'court', kw:'basketball,hoops,pickup,shootaround,court',
    pre:[
      {k:'casual', l:'Shootaround / casual', mins:45, met:4.5, cardio:30, ms:['calves','quads'], guard:['calves'], legCut:.15, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch']},
      {k:'pickup', l:'Full pickup game', mins:75, met:6.5, cardio:65, ms:['quads','calves','glutes','hamstrings'], guard:['quads','calves','hamstrings'], legCut:.4, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','figure_four_stretch']},
      {k:'hard', l:'Hard match / tournament', mins:120, met:8.0, cardio:105, ms:['quads','calves','glutes','hamstrings','lower_back'], guard:['quads','calves','hamstrings','lower_back'], legCut:.5, hingeSwap:1, cool:['calf_stretch','hamstring_stretch','childs_pose']}
    ]},
  {k:'soccer', n:'Soccer / Field', sp:'field', kw:'soccer,football,ultimate,frisbee,lacrosse,rugby,field,turf',
    pre:[
      {k:'casual', l:'Casual kickaround', mins:45, met:5.0, cardio:35, ms:['quads','hamstrings','calves'], guard:['calves','hamstrings'], legCut:.2, hingeSwap:0, cool:['hamstring_stretch','calf_stretch']},
      {k:'pickup', l:'Full pickup game', mins:75, met:7.0, cardio:70, ms:['quads','hamstrings','glutes','calves','adductors'], guard:['quads','hamstrings','calves'], legCut:.4, hingeSwap:0, cool:['hamstring_stretch','butterfly_stretch','calf_stretch']},
      {k:'hard', l:'Hard match / tournament', mins:110, met:9.5, cardio:105, ms:['quads','hamstrings','glutes','calves','adductors'], guard:['quads','hamstrings','calves','lower_back'], legCut:.5, hingeSwap:1, cool:['hamstring_stretch','butterfly_stretch','calf_stretch']}
    ]},
  {k:'chores', n:'Physical Chores', sp:'garden', kw:'chores,mowing,lawn,yard work,shoveling snow,snow,digging,moving,furniture,gardening,raking,hauling,landscaping',
    pre:[
      {k:'yard', l:'Mowing / light yard work', mins:60, met:4.0, cardio:35, ms:['lower_back','calves','forearms','quads'], guard:['lower_back','calves'], legCut:.15, hingeSwap:0, cool:['childs_pose','calf_stretch','hip_flexor_stretch']},
      {k:'snow', l:'Digging / shoveling snow', mins:50, met:6.0, cardio:45, ms:['lower_back','upper_back','forearms','quads','obliques'], guard:['lower_back','forearms','upper_back'], legCut:.2, hingeSwap:1, cool:['childs_pose','knee_to_chest','mob_thoracic_open_book']},
      {k:'heavy', l:'Heavy lifting or moving', mins:120, met:5.8, cardio:60, ms:['lower_back','quads','glutes','upper_back','forearms'], guard:['lower_back','forearms','quads','upper_back'], legCut:.35, hingeSwap:1, cool:['childs_pose','knee_to_chest','figure_four_stretch']}
    ]},
  {k:'running', n:'Running', kw:'running,run,jog,jogging,trail run,5k,10k,treadmill,sprint',
    pre:[
      {k:'easy', l:'Easy 20–30 min jog', mins:25, met:7.0, cardio:25, ms:['calves','quads','hamstrings'], guard:['calves'], legCut:.15, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch']},
      {k:'steady', l:'Steady 45–60 min run', mins:50, met:8.3, cardio:50, ms:['calves','quads','hamstrings','glutes'], guard:['calves','quads','hamstrings'], legCut:.35, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','hip_flexor_stretch']},
      {k:'long', l:'Long run / tempo', mins:90, met:9.8, cardio:90, ms:['calves','quads','hamstrings','glutes'], guard:['calves','quads','hamstrings'], legCut:.5, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','figure_four_stretch']}
    ]},
  {k:'cycling', n:'Cycling', sp:'cycle', kw:'cycling,bike,biking,spin,peloton,mountain bike,mtb,commute',
    pre:[
      {k:'easy', l:'Easy cruise (30 min)', mins:30, met:4.5, cardio:30, ms:['quads','glutes'], guard:[], legCut:.1, hingeSwap:0, cool:['hip_flexor_stretch','figure_four_stretch']},
      {k:'steady', l:'Steady 45–60 min ride', mins:55, met:7.5, cardio:55, ms:['quads','glutes','calves'], guard:['quads'], legCut:.3, hingeSwap:0, cool:['hip_flexor_stretch','hamstring_stretch','cobra_stretch']},
      {k:'hard', l:'Hard climb / long ride', mins:120, met:9.5, cardio:110, ms:['quads','glutes','hamstrings','calves','lower_back'], guard:['quads','glutes','lower_back'], legCut:.45, hingeSwap:1, cool:['hip_flexor_stretch','figure_four_stretch','childs_pose']}
    ]},
  {k:'swimming', n:'Swimming', kw:'swimming,swim,pool,laps,open water,freestyle',
    pre:[
      {k:'easy', l:'Easy laps (25 min)', mins:25, met:5.8, cardio:25, ms:['lats','side_delts','upper_back'], guard:[], legCut:0, hingeSwap:0, cool:['chest_stretch','childs_pose']},
      {k:'steady', l:'Steady swim (45 min)', mins:45, met:7.0, cardio:45, ms:['lats','side_delts','upper_back','triceps','abs'], guard:['lats','front_delts','side_delts'], legCut:0, hingeSwap:0, cool:['chest_stretch','childs_pose']},
      {k:'hard', l:'Hard swim workout', mins:65, met:9.0, cardio:65, ms:['lats','side_delts','upper_back','triceps','abs','quads'], guard:['lats','front_delts','side_delts','upper_back'], legCut:.15, hingeSwap:0, cool:['chest_stretch','childs_pose','mob_thoracic_open_book']}
    ]},
  {k:'skiing', n:'Skiing / Snowboarding', sp:'ski', kw:'skiing,ski,snowboard,snowboarding,slopes,powder,cross country',
    pre:[
      {k:'half', l:'Half-day easy runs', mins:150, met:5.3, cardio:75, ms:['quads','glutes','calves','abs'], guard:['quads','calves'], legCut:.35, hingeSwap:0, cool:['hip_flexor_stretch','figure_four_stretch','calf_stretch']},
      {k:'full', l:'Full day on the slopes', mins:270, met:6.3, cardio:120, ms:['quads','glutes','calves','hamstrings','lower_back'], guard:['quads','calves','lower_back'], legCut:.5, hingeSwap:1, cool:['figure_four_stretch','hip_flexor_stretch','childs_pose']},
      {k:'hard', l:'Hard moguls / backcountry', mins:240, met:8.0, cardio:130, ms:['quads','glutes','calves','hamstrings','lower_back','abs'], guard:['quads','hamstrings','calves','lower_back'], legCut:.55, hingeSwap:1, cool:['figure_four_stretch','hamstring_stretch','childs_pose']}
    ]},
  {k:'combat', n:'Combat / Bag Work', kw:'combat,boxing,kickboxing,mma,bjj,jiu jitsu,muay thai,sparring,heavy bag,martial arts,wrestling',
    pre:[
      {k:'light', l:'Light bag or shadow work', mins:30, met:5.5, cardio:25, ms:['side_delts','chest','abs','calves'], guard:['front_delts'], legCut:0, hingeSwap:0, cool:['chest_stretch','mob_thoracic_open_book']},
      {k:'class', l:'Full class / pad work', mins:60, met:7.8, cardio:55, ms:['side_delts','chest','lats','abs','calves','forearms'], guard:['front_delts','side_delts','forearms','calves'], legCut:.2, hingeSwap:0, cool:['chest_stretch','hip_flexor_stretch','calf_stretch']},
      {k:'spar', l:'Hard sparring / rolling', mins:75, met:9.5, cardio:70, ms:['lats','forearms','side_delts','lower_back','quads','abs'], guard:['forearms','lats','lower_back','front_delts'], legCut:.3, hingeSwap:1, cool:['childs_pose','figure_four_stretch','chest_stretch']}
    ]},
  {k:'dancing', n:'Dancing', kw:'dancing,dance,salsa,ballet,zumba,swing,club,rehearsal',
    pre:[
      {k:'social', l:'Casual social dancing', mins:45, met:4.5, cardio:30, ms:['calves','quads'], guard:['calves'], legCut:.1, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch']},
      {k:'class', l:'45–60 min dance class', mins:55, met:6.0, cardio:50, ms:['calves','quads','glutes','abs'], guard:['calves','quads'], legCut:.25, hingeSwap:0, cool:['calf_stretch','figure_four_stretch','hip_flexor_stretch']},
      {k:'rehearsal', l:'Intense rehearsal / performance', mins:120, met:7.3, cardio:90, ms:['calves','quads','glutes','hamstrings','lower_back'], guard:['calves','quads','hamstrings'], legCut:.4, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','childs_pose']}
    ]},
  {k:'rowing', n:'Rowing', kw:'rowing,erg,concept2,crew,sculling,rower',
    pre:[
      {k:'easy', l:'Easy 20 min row', mins:20, met:4.8, cardio:20, ms:['upper_back','lats','quads'], guard:[], legCut:.1, hingeSwap:0, cool:['chest_stretch','hamstring_stretch']},
      {k:'steady', l:'Steady 30–45 min row', mins:40, met:7.0, cardio:40, ms:['upper_back','lats','quads','hamstrings','lower_back','forearms'], guard:['lower_back','lats','forearms'], legCut:.25, hingeSwap:1, cool:['childs_pose','hamstring_stretch','chest_stretch']},
      {k:'hard', l:'Hard intervals / race', mins:45, met:8.8, cardio:45, ms:['upper_back','lats','quads','hamstrings','lower_back','forearms'], guard:['lower_back','lats','forearms','quads'], legCut:.35, hingeSwap:1, cool:['childs_pose','hamstring_stretch','figure_four_stretch']}
    ]},
  {k:'walking', n:'Walking / Rucking', kw:'walking,walk,stroll,dog walk,ruck,rucking,steps,10k steps',
    pre:[
      {k:'brisk', l:'30–45 min brisk walk', mins:40, met:3.8, cardio:35, ms:['calves','glutes'], guard:[], legCut:0, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch']},
      {k:'long', l:'Long walk (60–90 min)', mins:75, met:4.0, cardio:65, ms:['calves','quads','glutes'], guard:['calves'], legCut:.2, hingeSwap:0, cool:['calf_stretch','hamstring_stretch']},
      {k:'ruck', l:'Weighted ruck (45–60 min)', mins:55, met:6.0, cardio:55, ms:['calves','quads','glutes','traps','lower_back'], guard:['calves','lower_back'], legCut:.3, hingeSwap:1, cool:['calf_stretch','childs_pose','hip_flexor_stretch']}
    ]},
  {k:'volleyball', n:'Volleyball', sp:'court', kw:'volleyball,beach volleyball,sand,spiking',
    pre:[
      {k:'casual', l:'Casual game', mins:50, met:4.0, cardio:30, ms:['calves','quads','side_delts'], guard:['calves'], legCut:.15, hingeSwap:0, cool:['calf_stretch','chest_stretch']},
      {k:'league', l:'League match', mins:75, met:6.0, cardio:55, ms:['calves','quads','glutes','side_delts'], guard:['calves','quads','front_delts'], legCut:.3, hingeSwap:0, cool:['calf_stretch','figure_four_stretch','chest_stretch']},
      {k:'sand', l:'Sand / tournament', mins:120, met:8.0, cardio:95, ms:['calves','quads','glutes','hamstrings','side_delts'], guard:['calves','quads','hamstrings','front_delts'], legCut:.45, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','childs_pose']}
    ]},
  {k:'skating', n:'Skating / Hockey', kw:'skating,ice skating,hockey,rollerblading,roller,inline,skateboard',
    pre:[
      {k:'casual', l:'Casual skate', mins:45, met:5.5, cardio:35, ms:['quads','glutes','adductors'], guard:['quads'], legCut:.15, hingeSwap:0, cool:['butterfly_stretch','hip_flexor_stretch']},
      {k:'hard', l:'Hard skate / rollerblade', mins:60, met:7.5, cardio:55, ms:['quads','glutes','adductors','calves','lower_back'], guard:['quads','adductors','lower_back'], legCut:.35, hingeSwap:1, cool:['butterfly_stretch','figure_four_stretch','childs_pose']},
      {k:'hockey', l:'Hockey / pickup game', mins:75, met:8.0, cardio:70, ms:['quads','glutes','adductors','lower_back','forearms'], guard:['quads','adductors','lower_back','forearms'], legCut:.45, hingeSwap:1, cool:['butterfly_stretch','figure_four_stretch','childs_pose']}
    ]},
  {k:'surfing', n:'Surfing', sp:'paddle', kw:'surfing,surf,waves,boogie,bodyboard,ocean',
    pre:[
      {k:'small', l:'Small swell (45 min)', mins:45, met:3.5, cardio:25, ms:['lats','side_delts','upper_back'], guard:['lats','front_delts'], legCut:0, hingeSwap:0, cool:['chest_stretch','cobra_stretch']},
      {k:'full', l:'Full session (90 min)', mins:90, met:5.0, cardio:55, ms:['lats','side_delts','upper_back','triceps','lower_back'], guard:['lats','front_delts','side_delts','lower_back'], legCut:.15, hingeSwap:1, cool:['chest_stretch','childs_pose','cobra_stretch']},
      {k:'heavy', l:'Heavy paddle-out (2+ hr)', mins:135, met:6.0, cardio:90, ms:['lats','side_delts','upper_back','triceps','lower_back','quads'], guard:['lats','front_delts','side_delts','lower_back'], legCut:.25, hingeSwap:1, cool:['chest_stretch','childs_pose','mob_thoracic_open_book']}
    ]},
  {k:'yoga_class', n:'Yoga / Pilates Class', kw:'yoga,hot yoga,vinyasa,pilates,reformer,barre,studio',
    pre:[
      {k:'gentle', l:'Gentle flow / stretch', mins:45, met:2.5, cardio:10, ms:['abs','lower_back'], guard:[], legCut:0, hingeSwap:0, cool:['childs_pose']},
      {k:'vinyasa', l:'Vinyasa / mat Pilates', mins:60, met:4.0, cardio:25, ms:['abs','obliques','glutes','side_delts'], guard:['abs'], legCut:.1, hingeSwap:0, cool:['figure_four_stretch','childs_pose']},
      {k:'power', l:'Power yoga / reformer', mins:60, met:5.0, cardio:35, ms:['abs','glutes','quads','side_delts','triceps'], guard:['abs','front_delts'], legCut:.2, hingeSwap:0, cool:['hip_flexor_stretch','chest_stretch']}
    ]},
  {k:'stairs', n:'Stair Climbing', kw:'stairs,stairmaster,bleachers,stepmill',
    pre:[
      {k:'quick', l:'Quick 15–20 min climb', mins:20, met:6.0, cardio:20, ms:['quads','glutes','calves'], guard:['calves'], legCut:.15, hingeSwap:0, cool:['calf_stretch','hip_flexor_stretch']},
      {k:'steady', l:'Steady 30–45 min climb', mins:35, met:8.0, cardio:35, ms:['quads','glutes','calves'], guard:['quads','calves'], legCut:.35, hingeSwap:0, cool:['calf_stretch','figure_four_stretch','hip_flexor_stretch']},
      {k:'hard', l:'Hard bleacher workout', mins:45, met:9.3, cardio:45, ms:['quads','glutes','calves','hamstrings'], guard:['quads','calves','glutes'], legCut:.45, hingeSwap:0, cool:['calf_stretch','hamstring_stretch','figure_four_stretch']}
    ]},
  {k:'elliptical', n:'Elliptical / Cross-Trainer', kw:'elliptical,cross trainer,arc trainer,cardio machine',
    pre:[
      {k:'easy', l:'Easy 25 min', mins:25, met:5.0, cardio:25, ms:['quads','glutes'], guard:[], legCut:.1, hingeSwap:0, cool:['hip_flexor_stretch']},
      {k:'steady', l:'Steady 45 min', mins:45, met:6.0, cardio:45, ms:['quads','glutes','calves'], guard:['quads'], legCut:.2, hingeSwap:0, cool:['hip_flexor_stretch','calf_stretch']},
      {k:'hard', l:'High-resistance 60 min', mins:60, met:7.5, cardio:60, ms:['quads','glutes','hamstrings','calves'], guard:['quads','calves'], legCut:.35, hingeSwap:0, cool:['hamstring_stretch','calf_stretch']}
    ]},
  {k:'baseball', n:'Baseball / Softball', kw:'baseball,softball,batting cage,catch,pitching',
    pre:[
      {k:'cage', l:'Batting cage / catch', mins:45, met:4.0, cardio:20, ms:['obliques','forearms','side_delts'], guard:['forearms','front_delts'], legCut:0, hingeSwap:0, cool:['mob_thoracic_open_book','chest_stretch']},
      {k:'game', l:'League game', mins:105, met:5.0, cardio:40, ms:['obliques','forearms','side_delts','quads','calves'], guard:['front_delts','forearms','calves'], legCut:.15, hingeSwap:0, cool:['mob_thoracic_open_book','calf_stretch']},
      {k:'double', l:'Doubleheader', mins:180, met:5.2, cardio:70, ms:['obliques','forearms','side_delts','quads','calves','lower_back'], guard:['front_delts','forearms','calves','lower_back'], legCut:.3, hingeSwap:1, cool:['mob_thoracic_open_book','calf_stretch','childs_pose']}
    ]},
  {k:'discgolf', n:'Disc Golf', kw:'disc golf,frisbee golf,frolf',
    pre:[
      {k:'9', l:'Casual 9 holes', mins:50, met:3.5, cardio:25, ms:['obliques','calves','side_delts'], guard:[], legCut:.1, hingeSwap:0, cool:['mob_thoracic_open_book','calf_stretch']},
      {k:'18', l:'Full 18 holes', mins:110, met:4.0, cardio:55, ms:['obliques','calves','quads','side_delts'], guard:['calves','front_delts'], legCut:.2, hingeSwap:0, cool:['mob_thoracic_open_book','calf_stretch']},
      {k:'hills', l:'Hilly 18+ holes', mins:150, met:4.8, cardio:85, ms:['obliques','calves','quads','glutes','lower_back'], guard:['calves','quads','lower_back'], legCut:.35, hingeSwap:1, cool:['calf_stretch','mob_thoracic_open_book','figure_four_stretch']}
    ]},
  {k:'horseback', n:'Horseback Riding', kw:'horseback,equestrian,riding,horse,trail ride',
    pre:[
      {k:'trail', l:'Easy trail ride', mins:60, met:3.8, cardio:25, ms:['adductors','abs','lower_back'], guard:['adductors'], legCut:.1, hingeSwap:0, cool:['butterfly_stretch','hip_flexor_stretch']},
      {k:'arena', l:'Trotting / arena work', mins:60, met:5.5, cardio:40, ms:['adductors','quads','abs','lower_back'], guard:['adductors','lower_back'], legCut:.25, hingeSwap:1, cool:['butterfly_stretch','figure_four_stretch','childs_pose']},
      {k:'long', l:'Long ride / schooling', mins:120, met:5.8, cardio:65, ms:['adductors','quads','glutes','lower_back','abs'], guard:['adductors','quads','lower_back'], legCut:.35, hingeSwap:1, cool:['butterfly_stretch','childs_pose','hip_flexor_stretch']}
    ]},
  {k:'play', n:'Active Play with Kids', kw:'kids,children,playground,park,trampoline,tag,chasing',
    pre:[
      {k:'park', l:'Park / playground (45 min)', mins:45, met:3.8, cardio:25, ms:['calves','quads','lower_back'], guard:[], legCut:.1, hingeSwap:0, cool:['hip_flexor_stretch','childs_pose']},
      {k:'active', l:'Active games / chasing (90 min)', mins:90, met:5.0, cardio:55, ms:['calves','quads','glutes','lower_back'], guard:['calves','lower_back'], legCut:.25, hingeSwap:0, cool:['calf_stretch','childs_pose','figure_four_stretch']},
      {k:'allday', l:'All-day outing', mins:210, met:4.0, cardio:80, ms:['calves','quads','lower_back'], guard:['calves','quads','lower_back'], legCut:.35, hingeSwap:1, cool:['calf_stretch','knee_to_chest','childs_pose']}
    ]},
  {k:'shift', n:'Heavy Work Shift', kw:'work,shift,warehouse,construction,nursing,standing,delivery,server,restaurant,trades',
    pre:[
      {k:'half', l:'Half-day on feet', mins:240, met:3.0, cardio:40, ms:['calves','quads','lower_back'], guard:['calves','lower_back'], legCut:.2, hingeSwap:0, cool:['calf_stretch','childs_pose']},
      {k:'full', l:'Full active shift (8 hr)', mins:420, met:3.5, cardio:75, ms:['calves','quads','lower_back','glutes'], guard:['calves','quads','lower_back'], legCut:.35, hingeSwap:1, cool:['calf_stretch','knee_to_chest','childs_pose']},
      {k:'heavy', l:'Heavy physical / lifting shift', mins:420, met:4.8, cardio:95, ms:['lower_back','quads','calves','upper_back','forearms'], guard:['lower_back','quads','calves','forearms'], legCut:.45, hingeSwap:1, cool:['calf_stretch','knee_to_chest','childs_pose','figure_four_stretch']}
    ]}
];

function actFind(k){ return ACTIVITIES.find(a=>a.k===k)||null; }
function actsFor(d){ return Array.isArray(S&&S.acts&&S.acts[d])? S.acts[d]: []; }
function weekActCardio(ws){ let tot=0; for(let i=0;i<7;i++){ const dt=addD(ws,i); for(const a of actsFor(dt)) tot+=(+a.cardioMin||0); } return Math.round(tot); }
// subtle "Worked outside the gym" note for weekly views (never adds fake lifting sets)
function actWorkedNote(ws){ const names=[], ms=new Set();
  for(let i=0;i<7;i++) for(const a of actsFor(addD(ws,i))){ names.push(`${a.name} (${a.label})`); for(const m of (a.muscles||[])) if(MUSCLES[m]) ms.add(m); }
  if(!names.length) return '';
  const ml=[...ms].slice(0,4).map(m=>mLow(m));
  return `Also this week: ${names.slice(0,3).join(', ')}${names.length>3? ` and ${names.length-3} more`: ''}.${ml.length? ` It worked your ${listJoin(ml)}.`: ''} It counts toward cardio and recovery. The bars above are lifting only.`; }

// build a concrete activity entry from a catalog preset or custom fallback, scaled by Session-RPE effort and body weight
function buildActEntry(spec){ const eff=EFFORT_M[spec.effort]? spec.effort: 'normal', E=EFFORT_M[eff];
  const kg=(S.body&&S.body.lb? S.body.lb: 170)*KG;
  const mins=Math.max(10,Math.min(600,Math.round(+spec.mins||60)));
  const met=Math.max(2,Math.min(14,+spec.met||4.5));
  // 2024 Adult Compendium net active kcal above resting: (MET - 1) * 3.5 * kg / 200 * mins
  // (never worked out in Teen Mode)
  const kcal= teenOn()? 0: Math.round((met-1)*3.5*kg/200*mins*E.cal/10)*10;
  const cardioMin=Math.round((+spec.cardio||0)*E.cal);
  // fueling & hydration nudges from active work
  const carbG=Math.max(0,Math.round(kcal*.11/5)*5);
  const waterOz=Math.max(8,Math.min(64,Math.round(mins/15*3.5*E.cal/4)*4));
  let legCut=Math.max(0,Math.min(.55,(+spec.legCut||0)*(eff==='easy'? .6: eff==='brutal'? 1.25: 1)));
  if(eff==='brutal'&&legCut===0&&(spec.ms||[]).some(m=>LOWER.includes(m))&&spec.preset!=='18_cart'&&spec.preset!=='9_cart') legCut=.2;
  const hingeSwap= spec.hingeSwap? 1: (eff==='brutal'&&(spec.ms||[]).includes('lower_back')? 1: 0);
  const guard=[...(spec.guard||[])];
  return {id:'a'+newId(), key:spec.key||'custom', name:String(spec.name||'Activity').slice(0,32), preset:spec.preset||'custom',
    label:String(spec.label||`${mins} min`).slice(0,36), mins, met:Math.round(met*10)/10, effort:eff,
    cardioMin, kcal, carbG, waterOz, muscles:(spec.ms||[]).filter(m=>MUSCLES[m]).slice(0,8),
    guard:guard.filter(m=>MUSCLES[m]).slice(0,8), legCut:Math.round(legCut*100)/100, hingeSwap,
    cool:(spec.cool||[]).filter(k=>EX[k]).slice(0,5), applied:1, why:String(spec.why||'').slice(0,260)}; }

// 24-48h readiness & smart-swap signal consumed by auto.js (genDay0) and coach.js (dayBlocks)
function actGuard(d){ const td=actsFor(d).filter(a=>a.applied!==0), yd=actsFor(addD(d,-1)).filter(a=>a.applied!==0);
  if(!td.length&&!yd.length) return null;
  const ms=new Set(), cool=[], why=[]; let lvl=1, legCut=0, hingeSwap=0, cardioDrop=0;
  for(const a of td){ const em=EFFORT_M[a.effort]||EFFORT_M.normal;
    const cap= em.rpe>=1.2? .25: em.rpe<=.8? .6: .4;
    for(const m of (a.guard||[])){ ms.add(m); }
    if((a.guard||[]).length) lvl=Math.min(lvl,cap);
    legCut=Math.max(legCut,+a.legCut||0);
    if(a.hingeSwap) hingeSwap=1;
    cardioDrop+= (+a.cardioMin||0);
    for(const k of (a.cool||[])) if(!cool.includes(k)) cool.push(k);
    why.push(a.why||`Logged ${a.name.toLowerCase()} (${a.label.toLowerCase()}): today adapts readiness, cardio and cool-down while keeping your week balanced.`); }
  // 24-48h carryover from yesterday's heavier activities
  for(const a of yd){ if((a.mins||0)<45&&a.effort!=='brutal') continue;
    for(const m of (a.guard||[])) ms.add(m);
    if((a.guard||[]).length) lvl=Math.min(lvl,.6);
    if((a.legCut||0)>=.35) legCut=Math.max(legCut,Math.round(a.legCut*.4*100)/100);
    if(a.hingeSwap&&a.effort==='brutal') hingeSwap=1;
    for(const k of (a.cool||[]).slice(0,1)) if(!cool.includes(k)) cool.push(k);
    if(!td.length) why.push(`Yesterday's ${a.name.toLowerCase()} (${a.label.toLowerCase()}) is still in your muscles, so today goes slightly easier on them.`); }
  return {ms, lvl, legCut:Math.min(.55,legCut), hingeSwap, cardioDrop, cool, why, entries:td.concat(yd)}; }

// fueling & hydration nudge for day d (consumed by body.js foodTargets)
function actFuel(d){ const list=actsFor(d||todayISO()); if(!list.length) return {kcal:0,carb:0,waterL:0,waterOz:0};
  const kcal=list.reduce((a,x)=>a+(+x.kcal||0),0), carb=list.reduce((a,x)=>a+(+x.carbG||0),0), waterOz=list.reduce((a,x)=>a+(+x.waterOz||0),0);
  return {kcal:Math.round(kcal/10)*10, carb:Math.round(carb/5)*5, waterOz, waterL:Math.round(waterOz*0.02957*10)/10}; }

// banner on Home showing today's logged activities with Remove/Undo
function actDayBanner(d){ const list=actsFor(d); if(!list.length) return '';
  return `<section class="card actban"><div class="actbh"><b>${ico('out')}Logged today</b><button class="btn xs ghost" data-act="actopen" data-d2="${d}">+ Add</button></div>
    <ul class="actbl">${list.map(a=>`<li><div><b>${esc(a.name)} · ${esc(a.label)}</b><small>${a.cardioMin?`${a.cardioMin} min of cardio · `:''}${calOn()&&a.kcal>=5? `${kcalTxt(a.kcal)} kcal · `: ''}${a.waterOz} oz more water${a.applied===0?' · original plan kept':''}</small></div>
      <button class="btn xs ghost" data-act="actdel" data-d2="${d}" data-aid="${a.id}" aria-label="Remove ${esc(a.name)}">Remove</button></li>`).join('')}</ul></section>`; }

/* ---------- 2-Tap UI + Offline Search + Unlisted Fallback + Preview Card ---------- */
function actFiltered(q){ q=String(q||'').trim().toLowerCase();
  if(!q) return ACTIVITIES;
  return ACTIVITIES.filter(a=>a.n.toLowerCase().includes(q)||a.kw.includes(q)||a.pre.some(p=>p.l.toLowerCase().includes(q))); }
function actGridHTML(d,q){ const list=actFiltered(q);
  const pinnedKeys=Object.keys(S.prof.sports||{}).filter(k=>S.prof.sports[k]&&S.prof.sports[k].s!=='pause');
  const pinned= !q? ACTIVITIES.filter(a=>a.sp&&pinnedKeys.includes(a.sp)): [];
  const rest= list.filter(a=>!pinned.includes(a));
  const btn=a=>`<button class="acttile" data-act="actpick" data-k="${a.k}"><b>${esc(a.n)}</b><small>${a.pre.length} presets</small></button>`;
  if(!list.length) return `<div class="actempty"><p class="note">No exact match for “${esc(q)}”. Log it in two quick taps instead:</p>
    <button class="btn mint" data-act="actcust">Log “${esc(q.slice(0,28))}”</button></div>`;
  return `${pinned.length?`<p class="lbl">Your sports</p><div class="actgrid">${pinned.map(btn).join('')}</div>`:''}
    <p class="lbl">${q?'Matches':'Everyday activities'}</p>
    <div class="actgrid">${rest.map(btn).join('')}</div>
    <div class="lrow"><button class="btn ghost sm" data-act="actcust">Something else not listed?</button></div>`; }

function openActivityLogger(d){ d=d||ui.date||todayISO();
  const U= ui.act&&ui.act.d===d? ui.act: (ui.act={d, step:'pick', q:'', k:'', pre:'', effort:'normal', custName:'', area:'whole', dur:60});
  let body='';
  if(U.step==='pick'){
    body=`<div class="shh"><h2>Log activity</h2><button class="btn ghost sm" data-act="close">Close</button></div>
      <p class="note">Tap what you did. Spotter shows how it changes today's workout, cardio and food before anything is saved.</p>
      <label class="field actsearch"><input id="actq" type="search" value="${esc(U.q||'')}" placeholder="Search golf, bouldering, paddling, shoveling snow..." autocomplete="off"></label>
      <div id="actlist">${actGridHTML(d,U.q)}</div>`; }
  else if(U.step==='preset'){
    const A=actFind(U.k); if(!A){ U.step='pick'; return openActivityLogger(d); }
    body=`<div class="shh"><h2>${esc(A.n)}</h2><button class="btn ghost sm" data-act="actback">Back</button></div>
      <p class="note">Pick the closest match. Spotter knows which muscles it works.</p>
      <div class="bigopts">${A.pre.map(p=>`<button class="bopt" data-act="actpre" data-p="${p.k}"><b>${esc(p.l)}</b><small>About ${p.mins} min${p.cardio? ` · ${p.cardio} count as cardio`: ''}</small></button>`).join('')}</div>`; }
  else if(U.step==='custom'){
    const areas=Object.entries(ACT_AREAS).map(([k,v])=>`<button class="chip" data-act="actarea" data-v="${k}" aria-pressed="${U.area===k}">${esc(v.n)}</button>`).join('');
    const durs=[[30,'30 min'],[60,'1 hr'],[120,'2+ hrs']].map(([m,l])=>`<button class="chip" data-act="actdur" data-v="${m}" aria-pressed="${U.dur===m}">${l}</button>`).join('');
    body=`<div class="shh"><h2>Log custom activity</h2><button class="btn ghost sm" data-act="actback">Back</button></div>
      <label class="field">Activity name<input id="actcn" maxlength="32" value="${esc(U.custName||U.q||'')}" placeholder="e.g., Snowshoeing, moving boxes"></label>
      <p class="lbl">Where did you feel it most?</p><div class="chips" role="group">${areas}</div>
      <p class="lbl">About how long?</p><div class="chips" role="group">${durs}</div>
      <div class="lrow"><button class="btn mint" data-act="actcprev">Preview adjustments</button></div>`; }
  else if(U.step==='preview'){
    const entry=actDraftEntry(U); if(!entry){ U.step='pick'; return openActivityLogger(d); }
    const P=preview(d,()=>{ S.acts=S.acts||{}; S.acts[d]=(S.acts[d]||[]).concat(entry); delete S.gen[d]; });
    const effSeg=`<div class="seg sm" role="group" aria-label="Effort">${Object.entries(EFFORT_M).map(([k,v])=>`<button data-act="acteff" data-v="${k}" aria-pressed="${U.effort===k}">${esc(v.n)}</button>`).join('')}</div>`;
    const meta=`<div class="actmeta n${calOn()? 4: 2}"><span><b>${entry.cardioMin} min</b><small>as cardio</small></span>${calOn()? `<span><b>${kcalTxt(entry.kcal)}</b><small>kcal burned</small></span><span><b>+${entry.carbG} g</b><small>carbs to eat</small></span>`: ''}<span><b>+${entry.waterOz} oz</b><small>water</small></span></div>`;
    body=`<div class="shh"><h2>${esc(entry.name)}</h2><button class="btn ghost sm" data-act="actback">Back</button></div>
      <p class="note">${esc(entry.label)}, about ${entry.mins} min. It doesn't count toward your lifting sets.</p>
      <p class="lbl">How hard did it feel?</p>${effSeg}
      ${meta}
      ${tcard({ic:'out', h:`Adapt today for ${entry.name.toLowerCase()}`, why:entry.why||`Goes easy on the muscles it worked, counts ${entry.cardioMin} min of cardio, and adds a little food and water.`, P,
        applyAct:`data-act="actapply" data-mode="1"`, applyTxt:'Apply', keepAct:`data-act="actapply" data-mode="0"`, keepTxt:'Keep original'})}`; }
  openSheet(body); }

function actDraftEntry(U){
  if(U.k==='custom'){ const A=ACT_AREAS[U.area]||ACT_AREAS.whole, mins=U.dur||60, name=(U.custName||U.q||'Activity').trim().slice(0,32)||'Activity';
    return buildActEntry({key:'custom', name, preset:'custom', label:`${A.n} · ${mins>=120?'2+ hrs':mins>=60?'1 hr':'30 min'}`, mins, met:5.0, cardio:Math.round(mins*.6),
      ms:A.ms, guard:A.guard, legCut:A.legCut, hingeSwap:A.hingeSwap, cool:A.cool, effort:U.effort,
      why:`Logged ${name.toLowerCase()} (${A.n.toLowerCase()}). Today trims strain on worked areas, credits cardio, and adds recovery stretches.`}); }
  const A=actFind(U.k), P=A&&A.pre.find(p=>p.k===U.pre); if(!A||!P) return null;
  return buildActEntry({key:A.k, name:A.n, preset:P.k, label:P.l, mins:P.mins, met:P.met, cardio:P.cardio,
    ms:P.ms, guard:P.guard, legCut:P.legCut, hingeSwap:P.hingeSwap, cool:P.cool, effort:U.effort, why:P.why}); }

function applyActivity(applyPlan){ const U=ui.act; if(!U) return; const d=U.d||todayISO(), entry=actDraftEntry(U); if(!entry) return;
  const u=snapshot(); entry.applied= applyPlan? 1: 0;
  S.acts=S.acts||{}; S.acts[d]=(S.acts[d]||[]).concat(entry).slice(-6);
  if(applyPlan) unlockDay(d);
  GENV++; persist(); ui.act=null; closeAll(); render();
  toast(applyPlan? `${entry.name} logged. Today's workout and food changed to match.`: `${entry.name} logged. It counts toward cardio and food, and your workout stays as planned.`, u); }

function removeActivity(d,aid){ const list=actsFor(d); if(!list.length) return; const u=snapshot();
  const next=list.filter(x=>x.id!==aid); if(next.length) S.acts[d]=next; else delete S.acts[d];
  unlockDay(d); GENV++; persist(); render(); toast('Activity removed.', u); }
