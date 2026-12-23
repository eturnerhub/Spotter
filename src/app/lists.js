/* ---------- choices saved with your data ----------
   Every list sanitize() (core.js) checks saved choices against, for the newer systems. They live here, loaded before core.js,
   because core reads your saved data the moment it loads. Names only: what each one does is in the file it says. */
// how a machine counts (modes.js)
const IMODES={weight:'Weight', plates_per_side:'Plates each side', level:'Pin or level', dial_time:'Dial and time', band:'Band', bw:'No setting'};
const LV_MAX=20, DIAL_MAX=10;   // numbered stacks go to about 20; dials and dampers go to 10
