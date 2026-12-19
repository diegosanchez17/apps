// How the app was entered, set by boot.ts before main.ts loads. Right after signing in, Entreno opens on
// «¿Qué toca?»: the day picked on this phone (maybe by another account) or a workout left in progress elsewhere
// would otherwise drop the person straight into a workout.
export const entryState = { afterLogin: false };
