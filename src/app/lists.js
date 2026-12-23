/* ---------- choices saved with your data ----------
   Every list sanitize() (core.js) checks saved choices against, for the newer systems. They live here, loaded before core.js,
   because core reads your saved data the moment it loads. Names only: what each one does is in the file it says. */
// how a machine counts (modes.js)
const IMODES={weight:'Weight', plates_per_side:'Plates each side', level:'Pin or level', dial_time:'Dial and time', band:'Band', bw:'No setting'};
const LV_MAX=20, DIAL_MAX=10;   // numbered stacks go to about 20; dials and dampers go to 10

/* what someone opened Spotter for (S.appFocus): both sides, only training, only food, or lifting with a light food target.
   appview.js turns this into what shows on each page. */
const APPFOCI={both:'Training and food', workout:'Training only', diet:'Food only', lifting_light_fuel:'Lifting, light on food'};
// how a muscle is treated for this 4-week block (S.musclePriority): left to Spotter, brought up, or kept where it is
const PRIOS={auto:'Auto', focus:'Focus', maintain:'Maintain'}, PRIO_MAX=2;
