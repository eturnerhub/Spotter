/* ---------- choices saved with your data ----------
   Every list sanitize() (core.js) checks saved choices against, for the newer systems. They live here, loaded before core.js,
   because core reads your saved data the moment it loads. Names only: what each one does is in the file it says. */
// how a machine counts (modes.js)
const IMODES={weight:'Weight', plates_per_side:'Plates/side', level:'Pin / Level', dial_time:'Dial + Time', band:'Band', bw:'BW'};
const LV_MAX=20, DIAL_MAX=10;   // numbered stacks go to about 20; dials and dampers go to 10

/* what someone opened Spotter for (S.appFocus): both sides, only training, only food, or lifting with a light food target.
   appview.js turns this into what shows on each page. */
const APPFOCI={both:'Training and food', workout:'Training only', diet:'Food only', lifting_light_fuel:'Lifting, light on food'};
// how a muscle is treated for this 4-week block (S.musclePriority): left to Spotter, brought up, or kept where it is
const PRIOS={auto:'Auto', focus:'Focus', maintain:'Maintain'}, PRIO_MAX=2;

/* how Spotter looks (S.appearance, looks.js). The first ones in each list are open to everyone, the first of all is the
   default; the rest open with a milestone. Names shown to people are here too. The muscle map's colours (heatPalette) are a
   choice of their own: changing the theme never touches them. */
const LOOKS={
  theme:{'synth-pulse':'Synth Pulse','kinetic-carbon':'Kinetic Carbon','warm-forge':'Warm Forge','daylight':'Daylight','ultraviolet':'Ultraviolet','arctic-glass':'Arctic Glass','solar-flare':'Solar Flare','emerald-volt':'Emerald Volt'},
  heatPalette:{'classic-ember':'Classic Ember','glacier-pulse':'Glacier Pulse','plasma-violet':'Plasma Violet','emerald-surge':'Emerald Surge','solar-gold':'Solar Gold'},
  ambient:{lush:'Lush',subtle:'Subtle',off:'Off'},
  pattern:{smooth:'Smooth Lush Glow',matte:'Clean Matte','tactical-grid':'Tactical Grid','carbon-weave':'Carbon Weave','topo-contours':'Topo Contours','aurora-drift':'Aurora Drift'},
  finish:{satin:'Satin Border','frosted-rim':'Frosted Glass Rim','prism-shimmer':'Prism Shimmer','brushed-gold':'Brushed Gold Edge'}};
// which look needs which milestone (computeMilestoneUnlocks works out how far along each one is)
const LOOK_NEEDS={ultraviolet:'block1','emerald-volt':'w25','solar-flare':'pr10','arctic-glass':'w50','tactical-grid':'pr25','carbon-weave':'lb100k','topo-contours':'cardio300','aurora-drift':'weeks12','frosted-rim':'stretch25','prism-shimmer':'sets500','brushed-gold':'w100','plasma-violet':'w10','emerald-surge':'weeks6','solar-gold':'sets1000'};
const LOOK_DEF={theme:'synth-pulse',heatPalette:'classic-ember',ambient:'lush',pattern:'smooth',finish:'satin'};
