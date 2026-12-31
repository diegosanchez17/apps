import '@fontsource-variable/archivo/wdth.css';
import { coinMini } from './coin-art';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './gym.css';
import './home.css';
import { animate, navigate, pop, prefersReducedMotion, type NavKind } from '../shared/motion';
import { askChoice, askConfirm } from '../shared/confirm';
import { celebrate, type CelebrationStyle } from './celebrate';
import { nextPending, openExercise } from './focus';
import { setupMoreMenus } from './more-menu';
import { formatSets, isSided, missingField, nextWeight, previousSet, restsAfter, shouldRaiseWeight, type SideOrder } from './sides';
import { openSessionEditor, type SessionEditorContext } from './session-editor';
import { closeGames, isGamesOpen, openGames, refreshGamesHeader, type RestClock } from './games/screen';
import { dailyBlock, syncBlock } from './blocks';
import { blockDay, passedIn, playedOn, recordPlay, type GamesToday } from './daily-games';
import { updateCorner } from './games-corner';
import { markFound, type Corner } from './home-tags';
import { BLOCK_SIZE, type GameId } from './games/state';
import { createRng, randomSeed } from './games/random';
import { balance, coinsFor, recordGame, shopItem, type ShopItem, type ShopKind } from './shop';
import { minimiOf, ownedItems } from './held';
import { homeOf, ownedHomes, type HomeId } from './homes';
import { ownedPets, petOf, type PetId } from './pets';
import { openStatusSheet } from './status-sheet';
import { coinsButton, medalSheet, navAvatar, renderMedals, renderProfile, sayLabel, saysButton } from './profile';
import { medalsFor } from './achievements';
import { renderFriendLists, renderFriends, requestsButton } from './friends-view';
import { meFrom, moodOf, peopleOf, pickIds, skyAt } from './plaza';
import { comeNear, enterPlaza, flowerInPlaza, leavePlaza, mountPlaza, plazaSlot, updatePlaza } from './plaza-stage';
import { flowerInCard, plazaCard, type Point } from './plaza-view';
import { friendsState, handleFriendsClick, onFriendsChange, openFriend, receivedCount, redrawList, refreshFriends, submitRequest, suggest } from './friends-screen';
import { startCardSync } from './card-sync';
import { NAV_ITEMS, navFor, navHtml, scrollPageTop, watchKeyboard } from './nav';
import { parentOf, titleOf, type View } from './screens';
import { goingDay } from './today-home';
import { renderHome } from './today-home-view';
import { stepReps, stepWeight } from './set-steps';
import { isTimed } from './timed';
import { isMark, startWatch, watchSeconds, type Watch } from './watch';
import { isTryingOther, lightenSets, lighterWeight, stallOf, type Stall } from './stall';
import { openStallSheet, stallLabel } from './stall-sheet';
import { openRestSheet } from './rest-sheet';
import { hasPast, pastHtml } from './past-sets';
import { fitName } from './fit-name';
import { canRemoveSet, exerciseHtml, figuresOf, noteButtonLabel, noteLabel, isGoalMet, stripHtml, watchFigure, type ExerciseView } from './workout-view';
import { levelFor } from './level';
import { closeCharacterEditor, isCharacterEditorOpen, openCharacterEditor } from './character-editor';
import { syncSplash } from './character-splash';
import { enableBuddies, restBuddyHtml } from './buddy';
import { DEFAULT_CHARACTER } from './character';
import { liveAtHome, pleasePet, settleSays } from './home-life';
import { fitHome } from './home-zoom';
import { openEarnSheet, openItemSheet, renderShop, yours } from './shop-view';
import { paintFor, paintStyle } from '../shared/color';
import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import {
  findRecords, formatRestLabel, isAssisted, thisWeek, weeklyGoal, historyItems, historyWeeks, renderByDay, renderConsistency, renderGeneral, renderMonth, sessionDay, showChartTip, type WeekMetric,
} from './progress';
import { showToast } from '../shared/toast';
import { openFinish } from './finish-sheet';
import { handFile } from '../shared/share';
import { drawPicture, type Picture } from './share-image';
import { lastMonth, monthNews, monthSummary, workoutSummary, type MonthSummary, type WorkoutSummary } from './summary';
import { monthButton, monthFigures, monthNewsHtml, monthSheetHtml, monthTitle, pickWellDone, recordText, workoutFigures } from './summary-view';
import { workoutsCsv } from './workouts-csv';
import { closeStretches, isStretching, openStretches } from './stretch-screen';
import { warmupFor, warmupNow } from './warmups';
import { minutesLabel } from './stretch-view';
import { stretchesOf } from './stretches';
import { createStore, createSyncedStore, keepStorage, onStoreChange } from '../shared/storage';
import { registerServiceWorker } from '../shared/pwa';
import { accountInfo, loadAccount, openPasswordSheet, signOut } from './account';
import {
  activeTools, editRoutine, handleRoutinesClick, isRoutineChanged, mountRoutines, renderRoutines, resetRoutines, routineNameHtml, routinesTitle, setArchivedOpen,
  type RoutinesContext, type RoutinesState,
} from './routines';
import { commitFocusedField, dismissSheet, isSheetOpen, openSheet } from './sheet';
import { editorExit } from './editor-exit';
import { saveRoutine } from './working-copy';
import { entryState } from './entry';
import { adoptBankNames, bankForDef, bankIfLoaded, bankSheetFor, loadBank } from './bank';
import { openBankSheet } from './bank-sheet';
import { exercisePicture } from './bank-rows';
import { bankCount } from './bank-views';
import { openTodayPicker } from './exercise-sheet';
import { typedTick } from './typed-tick';
import { addToday, canSkip, restToday, resumeToday, skipToday, swapToday, syncToday, todayDay, todayRows, undoableToday } from './today';
import {
  activeRoutine, draftKey, exerciseName, lastSetsOf, FALLBACK_COLOR, findDay, formatDuration, isBlankStart, markSetDone, markSetUndone, migrate, nextDayId,
  MAX_NOTE_LENGTH, sessionDuration, setsToday, updateExercise,
  type GymData, type RoutineDay, type RoutineExercise, type Session, type SetLog,
} from './data';
import { dropRest, keepRest, keptRest, type Rest } from './rest';
import { flashScreen } from './rest-flash';
import { applyTheme, keepScreenOn, looks, refreshSettings, renderSettings, restFinished, saveSettings, settings, type GymSettings } from './settings';
// Last, so that the shapes every screen shares win over each screen's own stylesheet.
import './ui.css';

const store = createSyncedStore<GymData>('gym', migrate({}));
let data: GymData = migrate(store.load());
let view: View = 'workout';
const routinesState = { screen: 'list' } as RoutinesState;
// The day picked in «Entreno», kept on this phone until midnight so reopening the app goes straight to it.
// The medals already looked at in «Perfil»: the others wear a red dot. Only on this phone.
const medalsSeen = createSyncedStore<string[]>('gym-medals-seen', []);
const todayStore = createStore<{ routineId?: string; dayId?: string; date?: string }>('gym-today', {});
let selectedDayId: string | undefined;
// Entreno shows its first screen (today-home-view.ts) instead of a workout: none under way and none picked today.
let picking = true;
// A fresh sign-in starts on the question, as «Cambiar entreno» does: the day picked today may be another
// account's on this phone, and a workout left in progress elsewhere stays one tap away under «A medias».
if (entryState.afterLogin) todayStore.save({ routineId: activeRoutine(data).id, date: new Date().toDateString() });
resetDay();
// The exercise open in Entreno when it is not simply the first incomplete one: tapped by the user, or the next
// pending after finishing one. Tied to its day, so changing day by any path drops it.
let chosen: { dayId: string; exerciseId: string } | undefined;
// A pending fold-and-advance after the open exercise is completed; cancelled when the day or view changes.
let refocusTimer = 0;
let restEndsAt = 0;
let restTotal = 0;
let restTimer = 0;
// The workout the rest belongs to.
let restOf = '';

const app = document.getElementById('app')!;
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

applyTheme(data);

const PROGRESS_TABS = { stats: 'General', days: 'Por entreno', history: 'Historial' } as const;
type ProgressTab = keyof typeof PROGRESS_TABS;
const isProgress = (id: string): id is ProgressTab => id in PROGRESS_TABS;

// Bottom tab bar. It lives outside #app so re-renders never cut its transitions; render() only marks the current tab.
const tabbar = document.createElement('nav');
tabbar.className = 'tabbar';
tabbar.setAttribute('aria-label', 'Secciones');
document.body.appendChild(tabbar);
const syncKeyboard = watchKeyboard(document.documentElement);
// Sheets, the character editor and the rest games switch #app off while they are open: the bar, outside it, follows.
new MutationObserver(() => { tabbar.inert = app.inert; }).observe(app, { attributes: true, attributeFilter: ['inert'] });
let tabbarAvatar = '';

// Marks the current tab and swaps the face when the Minimi changes; the buttons stay, so focus is never lost.
function updateTabbar(): void {
  const avatar = navAvatar(data);
  if (!tabbarAvatar) tabbar.innerHTML = navHtml(navFor(view), avatar);
  else if (avatar !== tabbarAvatar) tabbar.querySelector('.nav-face')!.outerHTML = avatar;
  tabbarAvatar = avatar;
  tabbar.querySelectorAll<HTMLElement>('[data-view]').forEach((tab) => {
    if (tab.dataset.view === navFor(view)) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  tabbar.style.setProperty('--at', String(NAV_ITEMS.findIndex((item) => item.id === navFor(view))));
  updateFriendsBadge();
  syncKeyboard();
}

// «Amigos» wears how many wait for an answer.
function updateFriendsBadge(): void {
  const tab = tabbar.querySelector<HTMLElement>('[data-view="friends"]');
  if (!tab) return;
  const waiting = receivedCount();
  if (waiting) {
    tab.dataset.badge = waiting > 9 ? '9+' : String(waiting);
    tab.setAttribute('aria-label', `Amigos, solicitudes de amistad: ${waiting}`);
  } else {
    delete tab.dataset.badge;
    tab.removeAttribute('aria-label');
  }
}

tabbar.addEventListener('click', (event) => {
  const item = (event.target as HTMLElement).closest<HTMLElement>('[data-view]');
  if (!item) return;
  const next = item.dataset.view as View;
  // Tapping the current tab goes back to its first screen, and once there, to its top.
  if (next === view) {
    if (workoutDay()) changeDay(); else scrollPageTop();
    return;
  }
  if (next === 'friends') void refreshFriends();
  leaveRoutine(() => {
    view = next;
    // Back in Entreno: the workout in progress or picked today, else the question again («Por entreno» may have moved the day).
    if (view === 'workout') resetDay();
    resetRoutines(routinesState);
    render(true);
    scrollPageTop();
  });
});

// Opened from the house for the first time: its label has done its job.
function foundCorner(corner: Corner, button: Element | null): void {
  if (!markFound(data, corner)) return;
  persist();
  button?.querySelector('.pf-tag')?.remove();
}

// Kept with «Listo», also for the opening screen of the next visit.
// `part`: where it was opened from — the Minimi, its name or the clothes at home — and where the focus goes back to.
function editCharacter(part = ''): void {
  if (part === 'ropa') foundCorner('ropa', app.querySelector('.pf-clothes'));
  openCharacterEditor({
    character: minimiOf(data),
    name: data.characterName,
    naming: part === 'name',
    // With none of its own yet, everything is there to make one.
    ...(data.character && { part: part === 'ropa' ? 'clothes' as const : 'me' as const }),
    ...(part === 'ropa' && { tab: part }),
    outfits: data.outfits ?? [],
    home: homeOf(data),
    homes: ownedHomes(data),
    items: ownedItems(data),
    pet: petOf(data),
    pets: ownedPets(data),
    onSave(character, name, home, pet, outfits) {
      if (character) data.character = character;
      else delete data.character;
      if (name) data.characterName = name;
      else delete data.characterName;
      // Untouched, a choice waiting for its purchase to come back stays as it was.
      if (home !== homeOf(data)) data.home = home;
      if (pet) data.pet = pet;
      else if (petOf(data)) delete data.pet;
      if (outfits.length) data.outfits = [...outfits];
      else delete data.outfits;
      persist();
      syncSplash(minimiOf(data));
    },
    onClose() {
      if (view !== 'profile') return;
      render();
      (app.querySelector<HTMLElement>(`[data-character="${part}"]`) ?? app.querySelector<HTMLElement>('[data-character]'))?.focus({ preventScroll: true });
    },
  });
}

function editStatus(): void {
  openStatusSheet(data.status, (status) => {
    if (status) data.status = status;
    else delete data.status;
    persist();
    // Only the bubble: drawing the whole card again would replay its entrance.
    const stage = app.querySelector('.pf-stage');
    const button = app.querySelector<HTMLElement>('.pf-say');
    if (!stage || !button) { render(); return; }
    stage.querySelector('.hm-says')?.remove();
    stage.insertAdjacentHTML('beforeend', saysButton(data));
    settleSays();
    button.setAttribute('aria-label', sayLabel(data));
    button.focus({ preventScroll: true });
  });
}

// By day the Minimi goes about its house while «Perfil» is on screen.
let stillAtHome = (): void => {};
let unfitHome = (): void => {};
function mountHome(): void {
  stillAtHome();
  unfitHome();
  unfitHome = fitHome(app);
  stillAtHome = view !== 'profile' ? () => {}
    : liveAtHome(app.querySelector<HTMLElement>('.pf-stage'), minimiOf(data) ?? DEFAULT_CHARACTER, { isLively: moodOf(meFrom(data, Date.now()), Date.now()) === 'today', stature: 0.5 });
}

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  // A question on top closes by itself, and only it.
  if (document.querySelector('dialog[open]')) return;
  // One layer per press, topmost first: rest games, character editor, then bottom sheet.
  // An open ⋯ menu keeps the key for itself (more-menu.ts).
  if (isStretching()) {
    closeStretches();
  } else if (isGamesOpen()) {
    closeGames();
  } else if (isCharacterEditorOpen()) {
    closeCharacterEditor();
  } else {
    dismissSheet();
  }
});

// The workout to show without asking: the day picked today on this phone, else one left in progress.
function pickedToday(): string | undefined {
  const routine = activeRoutine(data);
  const saved = todayStore.load();
  const today = saved.date === new Date().toDateString() && saved.routineId === routine.id;
  if (today && findDay(data, routine.id, saved.dayId ?? '')) return saved.dayId;
  // Gone back to the first screen today: it stays until a day is picked, even with a workout under way.
  if (today && saved.dayId === undefined) return undefined;
  return goingDay(data, new Date())?.id;
}

// Entreno goes to that workout, or to its first screen; the selection (also used by «Por entreno») falls back to the next day.
function resetDay(): void {
  const picked = pickedToday();
  picking = picked === undefined;
  selectedDayId = picked ?? nextDayId(data);
}

function pickDay(dayId: string): void {
  todayStore.save({ routineId: activeRoutine(data).id, dayId, date: new Date().toDateString() });
  chosen = undefined;
  selectedSet = undefined;
  window.clearTimeout(refocusTimer);
  navigate('push', (animated) => {
    selectedDayId = dayId;
    picking = false;
    render(!animated);
    scrollPageTop();
    app.querySelector<HTMLElement>('.top-back')?.focus({ preventScroll: true });
  });
}

// Back to the first screen of Entreno, with the focus on the workout that was open.
function changeDay(): void {
  const from = selectedDayId;
  todayStore.save({ routineId: activeRoutine(data).id, date: new Date().toDateString() });
  window.clearTimeout(refocusTimer);
  navigate('pop', (animated) => {
    picking = true;
    render(!animated);
    scrollPageTop();
    app.querySelector<HTMLElement>(`[data-pick-day="${CSS.escape(from ?? '')}"]`)?.focus({ preventScroll: true });
  });
}

function currentDay(): RoutineDay | undefined {
  const routine = activeRoutine(data);
  const day = findDay(data, routine.id, selectedDayId ?? '') ?? routine.days[0];
  // A stale selection (day removed, routine switched) is replaced so a tab shows as active.
  if (day && day.id !== selectedDayId) selectedDayId = day.id;
  return day;
}

// Last time's sets of an exercise, or, before its first workout, those of the similar one it replaced (data.ts).
const lastSetsFor = (exerciseId: string): SetLog[] | undefined => lastSetsOf(data, exerciseId)?.sets;
// The exercise whose weights are shown as a guide, when they are not this one's own.
function borrowedFrom(exerciseId: string): string | undefined {
  const from = lastSetsOf(data, exerciseId)?.from;
  return from && from !== exerciseId ? from : undefined;
}

function ensureDraft(day: RoutineDay): Session {
  const routineId = activeRoutine(data).id;
  const draft = data.drafts[draftKey(routineId, day.id)] ??= {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    routineId,
    dayId: day.id,
    entries: {},
  };
  // Make sure every exercise of the day has its rows, also for drafts saved before a routine change.
  syncToday(draft, findDay(data, routineId, day.id) ?? day, data.exercises, new Date());
  // This workout's 6 rest games, different from one day to the next. Saved at once, so a reload keeps them.
  if (syncBlock(data, draft, createRng(randomSeed()), new Date())) persist();
  return draft;
}

// The current day with the changes made for today only (today.ts): what is trained, counted and saved.
function dayNow(): RoutineDay | undefined {
  const day = currentDay();
  return day && todayDay(day, ensureDraft(day));
}

function persist(): void {
  store.save(data);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

function dayProgress(): { done: number; total: number } {
  const day = dayNow();
  if (!day) return { done: 0, total: 0 };
  const draft = ensureDraft(day);
  const sets = day.exercises.flatMap((exercise) => draft.entries[exercise.exerciseId]);
  return { done: sets.filter((set) => set.done).length, total: sets.length };
}

function applyDayColor(): void {
  // The history view invites to the next workout, so it takes that day's colour.
  const routine = activeRoutine(data);
  const color = (view === 'routines' ? routine.days[0] : view === 'history' ? findDay(data, routine.id, nextDayId(data) ?? '') : currentDay())?.color ?? FALLBACK_COLOR;
  const paint = paintFor(color);
  const root = document.documentElement.style;
  root.setProperty('--day', color);
  root.setProperty('--day-on', paint.on);
  root.setProperty('--day-from', paint.from);
  root.setProperty('--day-to', paint.to);
  themeMeta?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || color);
}

// The exercise on screen: the one tapped, also one skipped today; else the first with sets left, or the last of all.
function openId(day: RoutineDay): string | undefined {
  const { entries } = ensureDraft(day);
  const rows = todayRows(day, ensureDraft(day));
  const tapped = chosen?.dayId === day.id ? chosen.exerciseId : undefined;
  if (tapped && rows.some((row) => row.exercise.exerciseId === tapped)) return tapped;
  const live = rows.filter((row) => !row.skipped).map((row) => row.exercise.exerciseId);
  return openExercise(live, entries) ?? live.at(-1) ?? rows[0]?.exercise.exerciseId;
}

// What comes after one of them, skipped or not: the next with sets left, wrapping round to the top.
function nextAfter(day: RoutineDay, exerciseId: string): string | undefined {
  const draft = ensureDraft(day);
  const order = todayRows(day, draft).filter((row) => !row.skipped || row.exercise.exerciseId === exerciseId).map((row) => row.exercise.exerciseId);
  return nextPending(order, draft.entries, exerciseId);
}

// The bank's equipment of an exercise, once the bank has loaded.
function equipmentOf(exerciseId: string): string | undefined {
  const bank = bankIfLoaded();
  const def = data.exercises[exerciseId];
  return bank && def ? bankForDef(def, bank)?.equipment : undefined;
}

// The smallest jump that gym kit usually allows: dumbbells go in 2 kg, stacks in 5 kg, discs in 2,5 kg.
function weightStep(exerciseId: string): number {
  const equipment = equipmentOf(exerciseId);
  if (equipment === 'Mancuernas' || equipment === 'Kettlebell') return 2;
  if (equipment === 'Máquina' || equipment === 'Polea') return 5;
  return 2.5;
}

// Double progression: every set of last time at the top of the range. With weights, the weight to try now
// (less help in assisted ones); with the body's own weight, `weight` is undefined and it is time to add some.
function progression(exercise: RoutineExercise, previous: readonly SetLog[] | undefined): { weight?: string } | undefined {
  // Another exercise's sets are a guide, not a reason to go up.
  if (!previous || isTimed(data.exercises[exercise.exerciseId]) || borrowedFrom(exercise.exerciseId) || !shouldRaiseWeight(exercise, previous)) return undefined;
  return { weight: nextWeight(previous, weightStep(exercise.exerciseId), isAssisted(data.exercises[exercise.exerciseId])) };
}

function progressionLabel(exerciseId: string, next: { weight?: string }): string {
  if (next.weight === undefined) return 'Añade lastre';
  return isAssisted(data.exercises[exerciseId]) ? `Prueba con ${next.weight} kg de ayuda` : `Prueba con ${next.weight} kg`;
}

// It has stopped going up, and nothing has been changed today to move it (stall.ts).
function stallNow(exerciseId: string, sets: readonly SetLog[]): Stall | undefined {
  const stall = sets.every((set) => set.done) ? undefined : stallOf(data, exerciseId);
  return stall && !isTryingOther(sets, stall) ? stall : undefined;
}

function openStall(exerciseId: string): void {
  const day = currentDay();
  const draft = day && ensureDraft(day);
  const sets = draft?.entries[exerciseId];
  const stall = sets && stallNow(exerciseId, sets);
  if (!day || !sets || !stall) return;
  const step = weightStep(exerciseId);
  const assisted = stall.mode === 'assisted';
  const lighter = lighterWeight(stall.weight, step, assisted);
  openStallSheet(exerciseName(data, exerciseId), stall, lighter, {
    swap: () => swapForToday(exerciseId),
    lighten() {
      const previous = lastSetsFor(exerciseId);
      const before = lightenSets(sets, (index) => previousSet(previous, sets, index), step, assisted);
      persist();
      drawExercise();
      showToast('Hoy, más suave', `${exerciseName(data, exerciseId)} con ${lighter} kg${assisted ? ' de ayuda' : ''}`, { icon: icon('leaf'), color: day.color, action: undoAction(day, draft.id, exerciseId, (now) => {
        now.entries[exerciseId]?.forEach((set, index) => { if (!set.done && before[index] !== undefined) set.weight = before[index]; });
      }) });
    },
  });
}

// Kept in the routine, or in this workout for an exercise that is only there today. A rest under way goes on as it was.
function changeRest(exerciseId: string): void {
  const day = currentDay();
  const row = day && todayRows(day, ensureDraft(day)).find((item) => item.exercise.exerciseId === exerciseId);
  if (!day || !row) return;
  openRestSheet(exerciseName(data, exerciseId), row.exercise.restSeconds, row.extra, (restSeconds) => {
    if (!restToday(ensureDraft(day), exerciseId, restSeconds)) {
      const index = day.exercises.findIndex((item) => item.exerciseId === exerciseId);
      if (index < 0) return;
      updateExercise(data, activeRoutine(data).id, day.id, index, { restSeconds });
    }
    persist();
    drawExercise();
  });
}

// The note left on this exercise in the latest workout that has one.
function lastNoteFor(exerciseId: string): { text: string; date: string } | undefined {
  for (let i = data.sessions.length - 1; i >= 0; i--) {
    const text = data.sessions[i].notes?.[exerciseId];
    if (text) return { text, date: data.sessions[i].date };
  }
  return undefined;
}

const sideOrder = (exerciseId: string): SideOrder => data.exercises[exerciseId]?.sideOrder ?? 'alternate';

// ---- The open exercise ----

// The set opened by hand. Forgotten once ticked, closed or on another exercise.
let selectedSet: { exerciseId: string; index: number } | undefined;
// Sets whose weight was taken down to nothing by hand, so last time's does not come back. Only while the app is open.
const clearedWeights = new Set<string>();
const clearedKey = (draft: Session, exerciseId: string, index: number): string => [draft.id, exerciseId, index].join('|');

// The stopwatch under way, if any (watch.ts). Only while its exercise is on screen.
let watch: Watch | undefined;
let watchTimer = 0;

const setsView = (draft: Session, exerciseId: string): Pick<ExerciseView, 'sets' | 'previous' | 'cleared' | 'timed'> => {
  const sets = draft.entries[exerciseId] ?? [];
  return { sets, timed: isTimed(data.exercises[exerciseId]), previous: lastSetsFor(exerciseId), cleared: new Set(sets.flatMap((_, index) => (clearedWeights.has(clearedKey(draft, exerciseId, index)) ? [index] : []))) };
};

function exerciseView(day: RoutineDay, exerciseId: string): ExerciseView {
  const draft = ensureDraft(day);
  const row = todayRows(day, draft).find((item) => item.exercise.exerciseId === exerciseId)!;
  const shared = setsView(draft, exerciseId);
  const raise = progression(row.exercise, shared.previous);
  const guide = shared.previous ? borrowedFrom(exerciseId) : undefined;
  const bank = bankIfLoaded();
  const def = data.exercises[exerciseId];
  const last = lastNoteFor(exerciseId);
  const stall = raise || row.stopped ? undefined : stallNow(exerciseId, shared.sets);
  const next = nextAfter(day, exerciseId);
  return {
    row, name: exerciseName(data, exerciseId), ...shared, order: sideOrder(exerciseId),
    ...(watch?.exerciseId === exerciseId && watch.workout === draft.id && { watch: watchSeconds(watch, Date.now()) }),
    selected: watch?.exerciseId === exerciseId && watch.workout === draft.id ? watch.index : selectedSet?.exerciseId === exerciseId && shared.sets[selectedSet.index] ? selectedSet.index : undefined,
    tags: [
      ...(row.extra ? [{ kind: 'today' as const, text: 'Solo hoy' }] : []),
      ...(raise ? [{ kind: 'raise' as const, text: progressionLabel(exerciseId, raise) }] : []),
      ...(guide ? [{ kind: 'guide' as const, text: `${shared.timed ? 'Tiempos' : 'Pesos'} de ${exerciseName(data, guide)}` }] : []),
    ],
    ...(stall && { stall: stallLabel(stall) }),
    sheetId: bank && def ? bankSheetFor(def, bank)?.id : undefined, hasPast: hasPast(data, exerciseId),
    note: draft.notes?.[exerciseId], lastNote: last && { date: formatDate(last.date), text: last.text },
    changedToday: !!draft.extraSets?.[exerciseId], canSkip: canSkip(draft, day, exerciseId),
    next: next ? { id: next, name: exerciseName(data, next) } : undefined,
  };
}

const stripOf = (day: RoutineDay, open: string): string => {
  const draft = ensureDraft(day);
  return stripHtml(todayRows(day, draft), draft.entries, open, (id) => exerciseName(data, id), (id) => exercisePicture(data.exercises[id], bankIfLoaded()));
};

// The strip keeps the open one in the middle, as far as it can slide.
function showInStrip(figure: HTMLElement | null | undefined, behavior: ScrollBehavior): void {
  const strip = figure?.parentElement;
  if (figure && strip) strip.scrollTo({ left: figure.offsetLeft - (strip.clientWidth - figure.offsetWidth) / 2, behavior: prefersReducedMotion() ? 'auto' : behavior });
}
const openFigure = (): HTMLElement | null => app.querySelector<HTMLElement>('.wk-strip [aria-current]');
// The pill that is on in «Por entreno» and in «Tienda».
const openDayTab = (): HTMLElement | null => app.querySelector<HTMLElement>(':is(.stats-day, .shop) .day-tab.active');

// What «Tienda» shows, for as long as the app is open.
let family: ShopKind = 'home';

// Its pictures stay where they are while the exercises are the same; only their marks change.
function drawStrip(day: RoutineDay, open: string): void {
  const strip = app.querySelector<HTMLElement>('.wk-strip');
  if (!strip) return;
  const fresh = document.createElement('div');
  fresh.innerHTML = stripOf(day, open);
  const figures = [...strip.children] as HTMLElement[];
  const next = [...fresh.children] as HTMLElement[];
  if (figures.length !== next.length || figures.some((figure, i) => figure.dataset.open !== next[i].dataset.open)) strip.replaceChildren(...next);
  else figures.forEach((figure, i) => {
    for (const name of ['class', 'aria-label', 'aria-current']) {
      const value = next[i].getAttribute(name);
      if (value === null) figure.removeAttribute(name); else figure.setAttribute(name, value);
    }
  });
  showInStrip(openFigure(), 'smooth');
}

// Redraws the open exercise in place, with the strip and the bar. The focus goes on where it makes sense.
function drawExercise(): void {
  const day = workoutDay();
  const box = app.querySelector<HTMLElement>('.wk-ex');
  const open = day && openId(day);
  if (!day || !box || !open) return;
  const had = box.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
  const { set, check, action } = had?.dataset ?? {};
  const before = box.querySelector<HTMLElement>('.wk-cur')?.dataset.set;
  box.classList.remove('is-advancing');
  box.innerHTML = exerciseHtml(exerciseView(day, open));
  fitName(app);
  drawStrip(day, open);
  updateProgress();
  const current = box.querySelector<HTMLElement>('.wk-cur');
  if (current && current.dataset.set !== before && !prefersReducedMotion()) {
    animate(current, [{ opacity: 0.4, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
  }
  if (!had) return;
  const same = check ? box.querySelector<HTMLElement>(`.wk-check[data-set="${set}"]`) : action === 'set-close' ? box.querySelector<HTMLElement>(`.wk-line[data-set="${before}"]`)
    : action === 'rest' ? box.querySelector<HTMLElement>('[data-action="rest"]') : null;
  (same ?? current?.querySelector<HTMLElement>('.go') ?? box.querySelector<HTMLElement>('.wk-next .go') ?? box.querySelector<HTMLElement>('#wk-name'))?.focus({ preventScroll: true });
}

// Moves to the exercise now in `chosen`. By touch the focus follows; when it goes on by itself, it is left alone.
function refocusExercises(focus?: 'strip' | 'title'): void {
  window.clearTimeout(refocusTimer);
  const box = app.querySelector<HTMLElement>('.wk-ex');
  if (!workoutDay() || !box) return;
  app.querySelector('main')?.classList.remove('enter');
  selectedSet = undefined;
  drawExercise();
  const still = prefersReducedMotion();
  app.querySelector('main.container')?.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  (focus === 'strip' ? openFigure() : focus === 'title' ? box.querySelector<HTMLElement>('#wk-name') : null)?.focus({ preventScroll: true });
  // Gone on by itself, the only word of it is said aloud.
  const said = app.querySelector<HTMLElement>('[data-said]');
  if (!focus && said) said.textContent = `Siguiente: ${box.querySelector('#wk-name')?.firstChild?.textContent ?? ''}`;
  if (!still) animate(box, [{ opacity: 0.4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.23,1,.32,1)' });
}

// Leaves the finished exercise a beat after its last tick, so the tick is seen. Never while something is being typed
// in it: it waits for that field to lose the focus, so neither the keyboard nor the text is thrown away.
function scheduleAdvance(dayId: string, exerciseId: string): void {
  window.clearTimeout(refocusTimer);
  refocusTimer = window.setTimeout(() => {
    if (workoutDay()?.id !== dayId) return;
    const field = document.activeElement;
    if (field instanceof HTMLElement && field.matches('.wk-ex input, .wk-ex textarea')) {
      field.addEventListener('blur', () => scheduleAdvance(dayId, exerciseId), { once: true });
      return;
    }
    chosen = { dayId, exerciseId };
    refocusExercises();
  }, prefersReducedMotion() ? 0 : 450);
}

function renderWorkout(): string {
  const day = currentDay();
  if (picking || !day) {
    const news = monthNews(data, Date.now(), settings.monthSeen);
    return renderHome(data, bankIfLoaded(), new Date(), news && monthNewsHtml(news));
  }
  const open = openId(day);
  if (!open) {
    return `<section class="hm-block"><h2 class="x">Este día aún no tiene ejercicios</h2>
      <button type="button" class="go" data-action="edit-routine">${icon('edit')}Editar rutina</button></section>`;
  }
  const { done, total } = dayProgress();
  return `
    <div class="wk">
      <div class="wk-strip" role="group" aria-label="Ejercicios">${stripOf(day, open)}</div>
      <div class="wk-bar" role="progressbar" aria-label="Series hechas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" style="--pct:${total ? (done / total) * 100 : 0}%"><i></i></div>
      <section class="wk-ex" aria-labelledby="wk-name">${exerciseHtml(exerciseView(day, open))}</section>
      <p class="sr-only" aria-live="polite" data-said></p>
    </div>`;
}

// A way out of a workout left half done (a busy machine, no time): only once something is ticked and
// while «Terminar» is not there yet. Quiet on purpose: finishing everything stays the main path.
const canFinishEarly = (): boolean => { const { done, total } = dayProgress(); return done > 0 && done < total; };
const isDayComplete = (): boolean => { const { done, total } = dayProgress(); return total > 0 && done === total; };

// «Terminar» in the corner of the top bar, next to the title: quiet while sets are left («con lo hecho», it asks
// first), filled in the day's colour once every set is done. Not there before the first tick.
const finishLabel = (complete: boolean): string => (complete ? 'Terminar entreno' : 'Terminar con lo hecho');
const finishTopHtml = (): string => {
  const complete = isDayComplete();
  return `<button type="button" class="pill top-finish${complete ? ' is-ready' : ''}" data-action="${complete ? 'finish' : 'finish-early'}"
            aria-label="${finishLabel(complete)}"${complete || canFinishEarly() ? '' : ' hidden'}>Terminar</button>`;
};

// «Calentar» in that same corner until the first tick, on any day: also on one that is not the next of the routine.
const canWarm = (): boolean => {
  const day = currentDay();
  return !!day && warmupNow(data, day, bankIfLoaded()).length > 0;
};
const warmTopHtml = (day: RoutineDay): string =>
  `<button type="button" class="pill top-warm" data-action="warm" data-id="${escapeHtml(day.id)}"${canWarm() ? '' : ' hidden'}>Calentar</button>`;

async function finishEarly(): Promise<void> {
  const { done, total } = dayProgress();
  const answer = await askChoice({
    title: '¿Terminar el entreno ya?',
    detail: `Llevas ${done} de ${total} series. Se guardan solo las marcadas como hechas.`,
    icon: 'check', danger: false,
    choices: [{ label: 'Seguir', value: 'cancel' }, { label: 'Terminar', value: 'ok', tone: 'primary' }],
  });
  if (answer === 'ok') finishWorkout(true);
}

// «General | Por entreno | Historial» under the title of «Progreso».
function progressTabs(): string {
  const tabs = Object.entries(PROGRESS_TABS).map(([id, label]) =>
    `<button type="button" class="seg-tab" role="tab" data-action="progress-tab" data-tab="${id}" aria-selected="${view === id}">${label}</button>`);
  return `<div class="seg" role="tablist" aria-label="Progreso">${tabs.join('')}</div>`;
}

// Progreso remembers, while the app is open, which weekly chart is shown and which exercises are unfolded.
let chartMetric: WeekMetric = 'count';
// The month on the calendar, counted back from this one.
let monthBack = 0;
const openExercises = new Set<string>();

const monthMore = (): string => monthButton(monthSummary(data, monthBack, Date.now()), activeRoutine(data).days[0]?.color ?? FALLBACK_COLOR);
const renderStats = (): string => `<div class="history stats-all">${renderGeneral(data, chartMetric, bankIfLoaded(), Date.now(), monthBack, monthMore())}</div>`;
const renderDays = (): string => `<div class="history stats-day">${renderByDay(data, currentDay(), openExercises, (id) => exercisePicture(data.exercises[id], bankIfLoaded()))}</div>`;

// Sessions whose exercises are unfolded in «Historial». Kept across re-renders, forgotten on reload.
const openSessions = new Set<string>();

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

function renderSessionRow(session: Session, records: Set<string> | undefined, index: number): string {
  const day = sessionDay(data, session);
  const items = historyItems(data, session);
  const series = items.reduce((sum, item) => sum + item.sets.filter((set) => set.weight || set.reps).length, 0);
  const open = openSessions.has(session.id);
  // From the position, not the id: an imported id may hold spaces, which aria-controls would split.
  const bodyId = `session-body-${index}`;
  const date = new Date(session.date);
  const rows = items.map((item) => {
    const record = records?.has(item.id);
    const note = session.notes?.[item.id];
    return `<li${record ? ' class="is-record"' : ''}><span>${escapeHtml(item.name)}</span>
      <span>${record ? `${icon('trophy')}<span class="sr-only">Récord: </span>` : ''}${escapeHtml(formatSets(item.sets, isTimed(data.exercises[item.id]))).replace(' · Der ', '<br>Der ')}</span>
      ${note ? `<p class="session-ex-note">${escapeHtml(note)}</p>` : ''}</li>`;
  }).join('');
  const meta = [plural(series, 'serie', 'series'), ...(records?.size ? [plural(records.size, 'marca', 'marcas')] : []), ...(session.stretched ? ['estirado'] : [])].join(', ');
  // Tapping the row unfolds its exercises, with «Editar» and «Borrar» under them.
  return `
      <section class="session${open ? ' is-expanded' : ''}" style="${escapeHtml(paintStyle(day.color))}">
        <button class="session-row" data-action="toggle-session" data-id="${escapeHtml(session.id)}"
                aria-expanded="${open}" aria-controls="${bodyId}">
          <span class="session-tile" aria-hidden="true">
            <small>${date.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')}</small><b>${date.getDate()}</b>
          </span>
          <span class="session-main">
            <strong>${escapeHtml(day.name)}</strong>
            <span class="sr-only">${formatDate(session.date)}, </span>
            <span class="session-meta">${meta}</span>
          </span>
          ${session.durationSeconds !== undefined ? `<span class="session-time">${formatDuration(session.durationSeconds)}</span>` : ''}
          <span class="session-chevron" aria-hidden="true">${icon('chevron')}</span>
        </button>
        <div class="session-body" id="${bodyId}"><div>
          ${session.note ? `<p class="session-note">${icon('edit')}<span>${escapeHtml(session.note)}</span></p>` : ''}
          <ul>${rows}</ul>
          <div class="session-acts">
            <button type="button" class="ic" data-action="share-session" data-id="${escapeHtml(session.id)}"
                    aria-label="Compartir entreno: ${escapeHtml(day.name)}, ${formatDate(session.date)}">${icon('share')}</button>
            <button type="button" class="ic" data-action="edit-session" data-id="${escapeHtml(session.id)}" aria-haspopup="dialog"
                    aria-label="Editar entreno: ${escapeHtml(day.name)}, ${formatDate(session.date)}">${icon('edit')}</button>
            <button type="button" class="ic" data-action="delete-session" data-id="${escapeHtml(session.id)}"
                    aria-label="Borrar entreno: ${escapeHtml(day.name)}, ${formatDate(session.date)}">${icon('trash')}</button>
          </div>
        </div></div>
      </section>`;
}

// For a workout done without the app: it goes into the history on its date.
const addSessionHtml = `
      <button type="button" class="go is-soft" data-action="add-session" aria-haspopup="dialog">${icon('plus')}Añadir un entreno pasado</button>`;

const sessionEditorContext = (): SessionEditorContext => ({ data, persist, rerender: () => { resetDay(); render(); } });

function renderHistory(): string {
  if (data.sessions.length === 0) {
    return `
      <div class="history"><section class="hm-block"><h2 class="x">Aún no hay entrenos guardados</h2>
        <p class="hm-detail">Cuando termines uno, aquí verás qué hiciste.</p>${addSessionHtml}</section></div>`;
  }
  const records = new Map<string, Set<string>>();
  for (const record of findRecords(data)) {
    records.set(record.sessionId, (records.get(record.sessionId) ?? new Set()).add(record.exercise.id));
  }
  let index = 0;
  const weeks = historyWeeks(data.sessions, Date.now()).map((week) => {
    const totals = [plural(week.sessions.length, 'entreno', 'entrenos'), ...(week.seconds !== undefined ? [formatDuration(week.seconds)] : [])];
    return `
      <section class="week" aria-labelledby="week-${week.start}">
        <header class="week-head"><h2 id="week-${week.start}">${escapeHtml(week.label)}</h2><span>${totals.join(', ')}</span></header>
        <div class="week-list blk">${week.sessions.map((session) => renderSessionRow(session, records.get(session.id), index++)).join('')}</div>
      </section>`;
  }).join('');

  return `
    <div class="history">${addSessionHtml}${weeks}</div>`;
}

// The rest: a dark bar over the tabs that fills up as it runs, and slides away between rests.
const secondsLeft = (): number => Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000));

const restHtml = (time: string): string => `
      ${restBuddyHtml()}
      <span class="rest-time x" role="timer" aria-label="Descanso">${time}</span>
      <button type="button" class="rest-btn" data-action="rest-add">+15 s</button>
      <button type="button" class="rest-btn" data-action="rest-skip">Saltar</button>
      <button type="button" class="rest-btn is-play" data-action="games" aria-label="Jugar mientras descansas">Jugar</button>`;

let isResting: boolean | undefined;

// Patches the bar in place, so that it moves instead of being rebuilt.
function refreshBottom(): void {
  const footer = document.getElementById('bottom');
  const inner = document.getElementById('bottom-inner');
  const fill = document.getElementById('bar-fill');
  if (!footer || !inner || !fill) return;
  const left = secondsLeft();
  const time = formatRestLabel(left);
  if (left) fill.style.transform = `scaleX(${1 - left / restTotal})`;
  // The last seconds: the character gets up, ready for the next set.
  footer.classList.toggle('is-ready', left > 0 && restEndsAt - Date.now() <= 3000);
  if ((left > 0) !== isResting) {
    const isStarting = left > 0 && isResting === false;
    isResting = left > 0;
    footer.classList.toggle('is-rest', isResting);
    footer.classList.toggle('is-hidden', !isResting);
    if (!isResting) return;
    inner.innerHTML = restHtml(time);
    // It rises with a small spring, so the eye catches it.
    if (isStarting && !prefersReducedMotion()) {
      animate(footer, [{ transform: 'translateY(calc(100% + 24px))' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.34,1.4,.64,1)' });
    }
    return;
  }
  const clock = inner.querySelector('.rest-time');
  if (left && clock && clock.textContent !== time) clock.textContent = time;
}

// During a workout its name is the title of the top bar.
const workoutDay = (): RoutineDay | undefined => (view === 'workout' && !picking ? currentDay() : undefined);

// The right of the top bar: what can be done from here.
function topActions(day: RoutineDay | undefined): string {
  if (day) return warmTopHtml(day) + finishTopHtml();
  if (isEditingRoutine()) return '<button class="btn rt-save" data-action="rt-save">Listo</button>';
  if (view === 'workout' && !isBlankStart(data)) {
    const name = escapeHtml(activeRoutine(data).name);
    return `<button type="button" class="pill top-routine" data-action="open" data-view="routines" aria-label="Rutina activa: ${name}. Ver rutinas">${icon('calendar')}<span>${name}</span></button>`;
  }
  if (view === 'routines' && !isBlankStart(data)) return activeTools(data);
  if (view === 'shop') {
    const coins = balance(data);
    return `<button type="button" class="pill" data-action="shop-earn" aria-label="Tienes ${coins} ${coins === 1 ? 'moneda' : 'monedas'}. Cómo se ganan">${coinMini()}${coins}</button>`;
  }
  return '';
}

// The line under the top bar shows only once something has gone under it.
function markScrolled(): void {
  app.querySelector('.top')?.classList.toggle('is-scrolled', (app.querySelector('main.container')?.scrollTop ?? 0) > 2);
}
app.addEventListener('scroll', markScrolled, { capture: true, passive: true });

// How much of the workout is done: the bar under the strip and «Terminar» in the corner.
function updateProgress(): void {
  const { done, total } = dayProgress();
  const bar = app.querySelector<HTMLElement>('.wk-bar');
  bar?.style.setProperty('--pct', `${total ? (done / total) * 100 : 0}%`);
  bar?.setAttribute('aria-valuenow', String(done));
  const warm = app.querySelector<HTMLButtonElement>('.top-warm');
  if (warm) warm.hidden = !canWarm();
  const finish = app.querySelector<HTMLButtonElement>('.top-finish');
  if (finish) {
    const complete = isDayComplete();
    const shown = complete || canFinishEarly();
    // It appears with the first tick and fills with the last one: a short pop so the eye finds the corner.
    if (finish.hidden === shown || finish.classList.contains('is-ready') !== complete) {
      const arriving = finish.hidden || complete;
      finish.hidden = !shown;
      finish.classList.toggle('is-ready', complete);
      finish.dataset.action = complete ? 'finish' : 'finish-early';
      finish.setAttribute('aria-label', finishLabel(complete));
      if (shown && arriving) pop(finish);
    }
  }
}

// The phone's copy changed from outside: another phone saved something, or another tab. It comes in the next time the
// screen is drawn, which is right away unless something is open on top or being written. Until then nothing can be
// lost: every save joins both (createSyncedStore).
let isBehind = false;
const isBusy = (): boolean => isGamesOpen() || isStretching() || isCharacterEditorOpen() || isSheetOpen() || isEditingRoutine()
  || !!document.querySelector('dialog[open]') || !!app.querySelector('input:focus, textarea:focus, select:focus');

function catchUp(): void {
  if (isBehind && !isBusy()) render();
}

onStoreChange((namespace) => {
  if (namespace !== 'gym' && namespace !== 'gym-settings') return;
  isBehind = true;
  // After whatever is saving now has finished with the screen.
  window.setTimeout(catchUp, 0);
});
app.addEventListener('focusout', () => { if (isBehind) window.setTimeout(catchUp, 0); });

// Letters that fit on one line beside the arrow and «Terminar»; a longer name takes two smaller ones.
const LONG_TITLE = 10;

function render(animateEntry = false): void {
  // A routine-name field still focused would lose its edit when the markup below replaces it.
  commitFocusedField(app);
  if (isBehind && !isBusy()) {
    isBehind = false;
    store.refresh(data);
    refreshSettings();
    applyTheme(data);
    syncSplash(minimiOf(data));
  }
  applyDayColor();
  const day = workoutDay();
  const parent = parentOf(view);
  const title = day ? day.name : view === 'routines' ? routinesTitle(routinesState, routinesContext().data) : titleOf(view);

  const content = {
    workout: renderWorkout, history: renderHistory, stats: renderStats, days: renderDays,
    routines: () => renderRoutines(routinesState, routinesContext().data),
    shop: () => renderShop(data, family),
    profile: () => renderProfile(data, new Set(medalsSeen.load()), Date.now(), gamesToday()),
    settings: () => renderSettings(data, accountInfo()),
    medals: () => renderMedals(data, new Set(medalsSeen.load())),
    friends: () => renderFriends(friendsState(), plazaEntry()),
    plaza: () => plazaSlot,
  }[view]();
  updateTabbar();

  // Redrawing replaces the scrolling content: it keeps its place, as the page did when it scrolled itself.
  const scrolled = app.querySelector('main.container')?.scrollTop ?? 0;
  app.innerHTML = `
    <header class="top${parent || day ? ' is-inner' : ''}${view === 'profile' || view === 'friends' ? ' is-bare' : ''}">
      <div class="top-inner">
        <div class="top-row">
          ${view === 'plaza' ? `<button class="top-back" data-action="plaza" aria-label="Volver a Amigos">${icon('back')}</button>`
            : isEditingRoutine() ? `<button class="rt-leave" data-action="rt-back" aria-label="Volver sin guardar">${icon('back')}</button>`
            : parent ? `<button class="top-back" data-action="back" aria-label="Volver a ${titleOf(parent)}">${icon('back')}</button>`
            : day ? `<button class="top-back" data-action="change-day" aria-label="Volver a Entreno">${icon('back')}</button>` : ''}
          <h1 class="top-title${title.length > LONG_TITLE ? ' is-long' : ''}">${isEditingRoutine() ? routineNameHtml(routinesState, routinesContext().data) : escapeHtml(title)}</h1>
          <div class="top-side">${topActions(day)}</div>
        </div>
      </div>
    </header>
    <main class="container ${animateEntry ? 'enter' : ''}">${isProgress(view) ? progressTabs() : ''}${content}</main>
    ${view !== 'workout' || picking ? '' : `<footer class="bottom${restEndsAt > Date.now() ? '' : ' is-hidden'}" id="bottom">
      <div class="bar" id="bar-fill"></div>
      <div class="bottom-inner" id="bottom-inner"></div>
    </footer>`}`;
  fitName(app);
  const main = app.querySelector('main.container');
  if (main) main.scrollTop = scrolled;
  markScrolled();
  if (view === 'plaza') mountPlaza(app); else leavePlaza();
  mountHome();
  // Seen once drawn in «Logros»: the red dots stay for this visit and are gone on the next one.
  if (view === 'medals') medalsSeen.save(medalsFor(data).filter((medal) => medal.unlocked).map((medal) => medal.id));
  isResting = undefined;
  refreshBottom();
  showInStrip(openFigure() ?? openDayTab(), 'auto');
  mountRoutines(view === 'routines' ? app : null, routinesContext());
  void keepScreenOn(view === 'workout');
}

// Another day in «Por entreno»: redrawn in place, with the focus back on its button.
function showStatsDay(dayId: string): void {
  selectedDayId = dayId;
  window.clearTimeout(refocusTimer);
  redrawUnderPills();
}

// The row of pills slides on from where it was, with the focus back on the one that was touched.
function redrawUnderPills(): void {
  const from = openDayTab()?.parentElement?.scrollLeft ?? 0;
  render();
  const tab = openDayTab();
  if (tab?.parentElement) tab.parentElement.scrollLeft = from;
  showInStrip(tab, 'smooth');
  tab?.focus({ preventScroll: true });
}

// A screen that hangs from another one: its button opens it and its arrow goes back, with the focus on that button.
function openView(next: View): void {
  if (next === 'medals') foundCorner('logros', app.querySelector('.pf-cups'));
  leaveRoutine(() => navigate('push', (animated) => {
    resetRoutines(routinesState);
    view = next;
    render(!animated);
    scrollPageTop();
    app.querySelector<HTMLElement>('[data-action="back"]')?.focus({ preventScroll: true });
  }));
}

function goBack(): void {
  const from = view;
  const parent = parentOf(from);
  if (!parent) return;
  leaveRoutine(() => navigate('pop', (animated) => {
    resetRoutines(routinesState);
    view = parent;
    if (parent === 'workout') resetDay();
    render(!animated);
    scrollPageTop();
    app.querySelector<HTMLElement>(`[data-action="open"][data-view="${from}"]`)?.focus({ preventScroll: true });
  }));
}

const plazaEntry = (): string => {
  const now = Date.now();
  const { friends } = friendsState();
  return plazaCard(peopleOf(meFrom(data, now), friends, pickIds(friends, 0)).map((person) => person.character), skyAt(now));
};

// Where both screens of the way in and out turn, for plaza.css.
function aimPlaza(card: Point, plaza: Point): void {
  const { style } = document.documentElement;
  for (const [name, { x, y }] of [['card', card], ['plaza', plaza]] as const) {
    style.setProperty(`--${name}-x`, `${x}px`);
    style.setProperty(`--${name}-y`, `${y}px`);
  }
}

// The plaza opens from its card in «Amigos», as if walking into it, and goes back to it.
function togglePlaza(): void {
  const isOpen = view === 'plaza';
  void refreshFriends();
  const entry = app.querySelector<HTMLElement>('.plaza-card');
  const before = isOpen ? flowerInPlaza() : entry && flowerInCard(entry);
  navigate(isOpen ? 'surface' : 'dive', (animated) => {
    view = isOpen ? 'friends' : 'plaza';
    if (!isOpen) enterPlaza({ me: () => meFrom(data, Date.now()), state: friendsState, openCard: openFriend });
    render(!animated);
    scrollPageTop();
    const card = app.querySelector<HTMLElement>('.plaza-card');
    if (before && card) aimPlaza(flowerInCard(card), before);
    else if (before) {
      aimPlaza(before, flowerInPlaza());
      comeNear(before);
    }
    app.querySelector<HTMLElement>('[data-action="plaza"]')?.focus({ preventScroll: true });
  });
}

// News of the friends: only their part is redrawn, so a username being typed stays as it is.
function showFriends(): void {
  updateFriendsBadge();
  if (view === 'plaza') {
    updatePlaza();
    return;
  }
  const entry = app.querySelector<HTMLElement>('.plaza-card');
  if (entry) {
    const hadFocus = entry === document.activeElement;
    entry.outerHTML = plazaEntry();
    if (hadFocus) app.querySelector<HTMLElement>('.plaza-card')?.focus({ preventScroll: true });
  }
  const lists = app.querySelector<HTMLElement>('.fr-lists');
  if (lists) {
    const bell = app.querySelector<HTMLElement>('.fr-bell');
    if (bell) {
      const hadFocus = bell === document.activeElement;
      bell.outerHTML = requestsButton(friendsState());
      if (hadFocus) app.querySelector<HTMLElement>('.fr-bell')?.focus({ preventScroll: true });
    }
    redrawList(lists, renderFriendLists(friendsState()));
  }
}

// Moves to another screen with an iOS-style transition; without View Transitions it falls back to the entry animation.
function go(kind: NavKind, change: () => void, scrollTop = true): void {
  navigate(kind, (animated) => {
    change();
    render(!animated);
    if (scrollTop) scrollPageTop();
  });
}

// ---- Editor of a routine: works on a copy until «Listo» ----

const isEditingRoutine = (): boolean => view === 'routines' && routinesState.screen === 'edit';
const editedRoutine = (): string | undefined => (routinesState.screen === 'edit' ? routinesState.routineId : undefined);
// Where to go once the editor is left; by default, back to the list.
let afterRoutine: (() => void) | undefined;
const routineExit = editorExit('routine', {
  isOpen: isEditingRoutine,
  isChanged: () => isRoutineChanged(routinesState),
  detail: () => (!data.routines.some(({ id }) => id === editedRoutine())
    ? 'La rutina no se añadirá. Para guardarla, pulsa Listo.' : 'La rutina se quedará como estaba. Para guardarlos, pulsa Listo.'),
  hide() {
    const next = afterRoutine ?? (() => go('pop', () => resetRoutines(routinesState)));
    afterRoutine = undefined;
    next();
  },
  onStay() { afterRoutine = undefined; },
});

// Anything that moves to another screen goes through here: with changes in the routine, it asks first.
function leaveRoutine(next: () => void): void {
  if (!isEditingRoutine()) { next(); return; }
  if (routineExit.isLeaving()) return;
  commitFocusedField(app);
  afterRoutine = next;
  routineExit.close();
}

function keepRoutine(): void {
  if (routinesState.screen !== 'edit' || routineExit.isLeaving()) return;
  const { copy, routineId } = routinesState;
  if (isRoutineChanged(routinesState) || isBlankStart(data) || !data.routines.some(({ id }) => id === routineId)) {
    saveRoutine(copy, routineId, data);
    persist();
  }
  routineExit.leave();
}

function routinesContext(): RoutinesContext {
  const copy = routinesState.screen === 'edit' ? routinesState.copy : undefined;
  return {
    data: copy?.data ?? data,
    state: routinesState,
    // What is being edited is not saved yet. A «Deshacer» tapped after «Listo» is.
    persist() { if (!copy || routinesState.screen !== 'edit' || routinesState.copy !== copy) persist(); },
    rerender: render, goWorkout, opened: routineExit.opened, leave: routineExit.close, save: keepRoutine,
  };
}

function startRest(seconds: number, workout: string): void {
  const rest = { endsAt: Date.now() + seconds * 1000, total: seconds, workout };
  keepRest(rest);
  runRest(rest);
}

function runRest({ endsAt, total, workout }: Rest): void {
  restTotal = total;
  restEndsAt = endsAt;
  restOf = workout;
  clearInterval(restTimer);
  refreshBottom();
  restTimer = window.setInterval(() => {
    refreshBottom();
    refreshGamesHeader();
    if (Date.now() >= restEndsAt) {
      clearInterval(restTimer);
      dropRest();
      restFinished();
      flashScreen();
    }
  }, 1000);
}

function stopRest(): void {
  restEndsAt = 0;
  clearInterval(restTimer);
  dropRest();
  refreshBottom();
  refreshGamesHeader();
}

function addRest(): void {
  restEndsAt += 15_000;
  restTotal += 15;
  keepRest({ endsAt: restEndsAt, total: restTotal, workout: restOf });
  refreshBottom();
}

// What the rest games see of the rest: the same countdown and buttons as the bottom bar.
const restClock: RestClock = {
  secondsLeft,
  totalSeconds: () => restTotal,
  addFifteen: addRest,
  skip: stopRest,
};

// ---- Stopwatch of the sets by time ----

function dropWatch(): void {
  watch = undefined;
  window.clearInterval(watchTimer);
}

function openWatch(exerciseId: string, index: number): void {
  const day = workoutDay();
  if (!day) return;
  // The next set has begun: the rest is over.
  stopRest();
  dropWatch();
  watch = startWatch(ensureDraft(day).id, exerciseId, index, Date.now());
  runWatch();
}

function runWatch(): void {
  let before = watchSeconds(watch!, Date.now());
  window.clearInterval(watchTimer);
  drawExercise();
  watchTimer = window.setInterval(() => {
    const day = workoutDay();
    const draft = day && ensureDraft(day);
    // Gone to another exercise or screen, or its set taken away.
    if (!watch || !day || draft?.id !== watch.workout || openId(day) !== watch.exerciseId || !draft.entries[watch.exerciseId]?.[watch.index]) { dropWatch(); return; }
    const seconds = watchSeconds(watch, Date.now());
    if (seconds === before) return;
    const goal = todayRows(day, draft).find((row) => row.exercise.exerciseId === watch!.exerciseId)?.exercise.reps ?? '';
    // Nobody looks at the phone from a plank: the screen lights up when it starts and at the goal.
    if (isMark(goal, before, seconds)) { restFinished(); flashScreen(); }
    if (before < 0 && seconds >= 0) drawExercise();
    before = seconds;
    const figure = app.querySelector<HTMLElement>('[data-watch]');
    if (!figure) return;
    figure.textContent = watchFigure(seconds);
    figure.parentElement!.classList.toggle('is-met', isGoalMet(goal, seconds));
  }, 100);
}

// Without waiting to be in place.
function startWatchNow(): void {
  if (!watch || watchSeconds(watch, Date.now()) >= 0) return;
  watch.from = Date.now();
  runWatch();
}

// Writes down what was held and ticks the set, which starts the rest.
function stopWatch(): void {
  const day = workoutDay();
  if (!watch || !day) return;
  const { exerciseId, index } = watch;
  const seconds = watchSeconds(watch, Date.now());
  const log = ensureDraft(day).entries[exerciseId]?.[index];
  // A second tap of the one that started it.
  if (seconds < 1 || !log) return;
  dropWatch();
  log.reps = String(seconds);
  log.done = false;
  toggleSet(exerciseId, index);
  const said = app.querySelector('[data-said]');
  if (said) said.textContent = `${seconds} segundos`;
}

// Ticks a set, or takes its tick back. What it shows is what is saved, last time's figures included.
function toggleSet(exerciseId: string, index: number): void {
  const day = currentDay();
  const exercise = day && dayNow()?.exercises.find((item) => item.exerciseId === exerciseId);
  if (!day || !exercise) return;
  window.clearTimeout(refocusTimer);
  const draft = ensureDraft(day);
  const shared = setsView(draft, exerciseId);
  const { sets, previous } = shared;
  const log = sets[index];
  if (!log) return;
  dropWatch();
  if (log.done) {
    log.done = false;
    // One that still holds last time's figures, copied by the tick, is left empty again: a stray tick leaves nothing.
    const before = previousSet(previous, sets, index);
    if (before && log.weight === before.weight && log.reps === before.reps) { log.weight = ''; log.reps = ''; }
    markSetUndone(draft);
  } else {
    const shown = figuresOf(shared, index);
    const unweighted = shared.timed || shared.cleared.has(index) || (!!previous?.some((set) => set.reps) && previous.every((set) => !set.weight));
    const missing = missingField({ ...log, ...shown }, unweighted);
    // Nothing to save yet: instead of ticking, it goes to the figure that is missing.
    if (missing) { askFigure(exerciseId, index, missing); return; }
    Object.assign(log, shown);
    log.done = true;
    // The workout's length runs from the first tick to the latest one; it is never shown while training.
    markSetDone(draft, new Date());
  }
  persist();
  selectedSet = undefined;
  const isFinished = log.done && sets.every((set) => set.done);
  // It stays on screen for a beat, with its last tick, before going on by itself.
  if (isFinished) chosen = { dayId: day.id, exerciseId };
  drawExercise();
  // Alternating sides, the rest waits for the other one.
  if (log.done && restsAfter(sets, index, sideOrder(exerciseId))) startRest(exercise.restSeconds, draft.id); else refreshBottom();
  const box = app.querySelector<HTMLElement>('.wk-ex');
  if (log.done) pop(box?.querySelector(`.wk-check[data-set="${index}"] i`));
  const next = isFinished ? nextAfter(day, exerciseId) : undefined;
  if (next) {
    box?.classList.add('is-advancing');
    scheduleAdvance(day.id, next);
  } else if (log.done) {
    // The bar of the rest may have risen over the set to do now (.is-rest sets the room under it).
    box?.querySelector('.wk-cur, .wk-next')?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }
}

function openSet(exerciseId: string, index: number): void {
  dropWatch();
  window.clearTimeout(refocusTimer);
  selectedSet = { exerciseId, index };
  drawExercise();
  app.querySelector('.wk-cur')?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function askFigure(exerciseId: string, index: number, field: 'weight' | 'reps'): void {
  openSet(exerciseId, index);
  const input = app.querySelector<HTMLInputElement>(`.wk-cur input[data-field="${field}"]`);
  input?.setAttribute('aria-invalid', 'true');
  input?.focus();
}

// ---- − and + ----

// Where the control of a figure points to: its set, in the workout on screen.
function figureAt({ dataset }: HTMLElement): { draft: Session; exerciseId: string; index: number; field: 'weight' | 'reps'; log: SetLog } | undefined {
  const day = workoutDay();
  if (!day || !dataset.ex || dataset.set === undefined || (dataset.field !== 'weight' && dataset.field !== 'reps')) return undefined;
  const draft = ensureDraft(day);
  const index = Number(dataset.set);
  const log = draft.entries[dataset.ex]?.[index];
  return log && { draft, exerciseId: dataset.ex, index, field: dataset.field, log };
}

// Writes down a figure without ticking the set, and says whether it had to change.
function writeFigure(at: NonNullable<ReturnType<typeof figureAt>>, text: string): void {
  at.log[at.field] = text;
  if (at.field === 'weight') {
    const key = clearedKey(at.draft, at.exerciseId, at.index);
    if (text.trim()) clearedWeights.delete(key); else clearedWeights.add(key);
  }
  persist();
}

function showFigure(input: HTMLInputElement, at: NonNullable<ReturnType<typeof figureAt>>): void {
  if (input.value !== at.log[at.field]) input.value = at.log[at.field];
  input.placeholder = figuresOf(setsView(at.draft, at.exerciseId), at.index)[at.field] || '–';
  input.style.setProperty('--len', String((input.value || input.placeholder).length));
  input.removeAttribute('aria-invalid');
}

function stepFigure(button: HTMLElement): void {
  const at = figureAt(button);
  const input = button.closest('.wk-num')?.querySelector('input');
  if (!at || !input) return;
  const by = button.dataset.step === '1' ? 1 : -1;
  const shared = setsView(at.draft, at.exerciseId);
  const shown = figuresOf(shared, at.index)[at.field];
  const next = at.field === 'reps' ? stepReps(shown, by, shared.timed) : stepWeight(shown, by, weightStep(at.exerciseId), isAssisted(data.exercises[at.exerciseId]));
  // One rep is the least of a set that is done, or of one that would go back to last time's.
  if (next === shown || (at.field === 'reps' && !next && (at.log.done || previousSet(shared.previous, shared.sets, at.index)?.reps))) return;
  writeFigure(at, next);
  showFigure(input, at);
  const said = app.querySelector('[data-said]');
  if (said) said.textContent = next ? `${next} ${at.field === 'weight' ? 'kilos' : shared.timed ? 'segundos' : 'repeticiones'}` : 'Sin peso';
}

// Held down, they go on by themselves; the click that comes when it is let go is then not one more step.
const HOLD_MS = 400;
const REPEAT_MS = 90;
let holdTimer = 0;
let wasHeld = false;
function stopHold(): void {
  window.clearTimeout(holdTimer);
  window.clearInterval(holdTimer);
}
app.addEventListener('pointerdown', (event) => {
  stopHold();
  wasHeld = false;
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-step]');
  if (!button || event.button !== 0) return;
  holdTimer = window.setTimeout(() => {
    wasHeld = true;
    stepFigure(button);
    holdTimer = window.setInterval(() => { if (button.isConnected) stepFigure(button); else stopHold(); }, REPEAT_MS);
  }, HOLD_MS);
});
for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, stopHold);
app.addEventListener('contextmenu', (event) => { if ((event.target as HTMLElement).closest('[data-step]')) event.preventDefault(); });
// A finger that slides off the button lets it go.
app.addEventListener('pointermove', (event) => {
  if (!holdTimer || !wasHeld) return;
  if (!document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-step]')) stopHold();
});

// The games of the day, drawn and kept the first time they are asked for.
function gamesToday(now = new Date()): GamesToday {
  const drawn = data.blocks?.at(-1);
  const block = dailyBlock(data, createRng(randomSeed()), now);
  if (data.blocks?.at(-1) !== drawn) persist();
  return { block, done: playedOn(data, now) };
}

// The coin of the day, told once the games are out of the way.
let hasWonGames = false;
function gamesClosed(): void {
  const corner = app.querySelector('.pf-games');
  if (corner) {
    updateCorner(corner, homeOf(data), gamesToday());
    app.querySelector('.pf-coins')!.outerHTML = coinsButton(data);
  }
  if (hasWonGames) showToast(`¡Los ${BLOCK_SIZE} juegos de hoy, completados!`, '+1 moneda', { icon: coinMini() });
  hasWonGames = false;
}

// From «Minimi», with no workout. They count for the day they were opened, also past midnight.
function openGamesToday(): void {
  const now = new Date();
  foundCorner('juegos', app.querySelector('.pf-games'));
  openGames(restClock, {
    free: true, style: celebrationStyle, onClose: gamesClosed, block: () => gamesToday(now).block, completed: () => playedOn(data, now),
    onFinished: (id) => {
      hasWonGames = recordPlay(data, gamesToday(now).block, [id], now) || hasWonGames;
      persist();
    },
  });
}

// Rest games already passed, or undefined with no workout open (then nothing locks).
const gamesDone = (): GameId[] | undefined => {
  const day = currentDay();
  return day && data.drafts[draftKey(activeRoutine(data).id, day.id)] ? passedIn(data, ensureDraft(day)) : undefined;
};

// The games of the open workout's block (see gym/blocks.ts).
const gamesBlock = (): GameId[] | undefined => {
  const day = currentDay();
  return day && data.drafts[draftKey(activeRoutine(data).id, day.id)] ? ensureDraft(day).block : undefined;
};

const celebrationStyle = (): CelebrationStyle => looks(data).celebration as CelebrationStyle;

// An item of «Tienda» in its sheet. Using a theme or celebration puts it on right there; a palette's colours are
// picked per day, so «Usar» takes you to Rutinas.
function openShopItem(id: string): void {
  const takeHome = (item: ShopItem): void => {
    data.pet = item.id as PetId;
    persist();
    render();
    showToast('¡Ya está en casa!', `${item.name} · míralo en Minimi`, { icon: icon('check') });
  };
  const hold = (item: ShopItem): void => {
    data.character = { ...(data.character ?? DEFAULT_CHARACTER), item: item.id };
    persist();
    syncSplash(minimiOf(data));
    render();
    showToast('¡A la mano!', `${item.name} · míralo en Minimi`, { icon: icon('check') });
  };
  openItemSheet(data, id, {
    bought(item) {
      // Bought to be held: it goes straight to the hand. What was there is kept, in the editor.
      if (item.kind === 'item') { hold(item); return; }
      // With no other there, a new pet goes straight home.
      if (item.kind === 'pet' && !petOf(data)) { takeHome(item); return; }
      persist();
      // A choice kept from before (say, after restoring an older backup) applies again as soon as it is owned.
      applyTheme(data);
      render();
      showToast(`¡Es ${yours(item.kind)}!`, `${item.name} · ya puedes ${item.kind === 'pet' ? 'llevarla a casa' : item.kind === 'theme' ? 'usarlo' : 'usarla'}`, { icon: coinMini() });
    },
    use(item) {
      if (item.kind === 'palette') {
        go('push', () => { resetRoutines(routinesState); view = 'routines'; });
        return;
      }
      if (item.kind === 'home') {
        data.home = item.id as HomeId;
        persist();
        render();
        showToast('¡Mudanza hecha!', `${item.name} · míralo en Minimi`, { icon: icon('check') });
        return;
      }
      if (item.kind === 'pet') { takeHome(item); return; }
      if (item.kind === 'item') { hold(item); return; }
      if (item.kind === 'theme') settings.theme = item.id as GymSettings['theme'];
      else settings.celebration = item.id;
      saveSettings();
      applyTheme(data);
      render();
      showToast('Puesta', item.kind === 'theme' ? `Tema ${item.name}` : `${item.name} al terminar el entreno`, { icon: icon('check') });
    },
    tryIt: (item) => tryItem(item.id),
    inUse: (item) => (item.kind === 'home' ? homeOf(data) : item.kind === 'pet' ? petOf(data) : item.kind === 'item' ? (minimiOf(data) ?? DEFAULT_CHARACTER).item : item.kind === 'theme' ? looks(data).theme : looks(data).celebration) === item.id,
  });
}

// «Probar» and «Escuchar» in «Tienda» play the item as it would really run.
function tryItem(id: string): void {
  const item = shopItem(id);
  if (item?.kind === 'celebration') celebrate(activeRoutine(data).days.map((day) => day.color), { bursts: 3, style: id as CelebrationStyle });
}

// A finished rest game counts for the workout on screen, if one is open; it never opens a new one.
function countGame(id: GameId): void {
  const day = currentDay();
  if (!day) return;
  const draft = data.drafts[draftKey(activeRoutine(data).id, day.id)];
  recordGame(draft, id);
  if (draft) hasWonGames = recordPlay(data, draft.block ?? [], [id], blockDay(draft)) || hasWonGames;
  persist();
}

// The warm-up of a day, before its workout. It leaves no trace, so it can be done again.
function warmBefore(dayId: string): void {
  const routineId = activeRoutine(data).id;
  const day = findDay(data, routineId, dayId);
  const bank = bankIfLoaded();
  if (!day || !bank) return;
  openStretches({
    title: 'Calentar', list: warmupFor(day, data, bank), color: day.color, onClose: catchUp,
    next: { text: `A por ${escapeHtml(day.name)}.`, label: 'Empezar entreno', run: () => {
      // Opened from the day itself, it is already there.
      if (workoutDay()?.id === dayId) app.querySelector<HTMLElement>('#wk-name')?.focus({ preventScroll: true });
      else if (findDay(data, routineId, dayId)) pickDay(dayId);
    } },
  });
}

// `early`: finishing a workout with sets still to do. Those rows are saved blank (rows keep their place,
// so one-sided pairs stay whole), and weights typed but never ticked do not count.
// The stretches of a workout just saved or done earlier today; to the end, it stays marked in «Historial».
function stretchAfter(id: string): void {
  const session = data.sessions.find((item) => item.id === id);
  if (!session) return;
  const { color } = sessionDay(data, session);
  openStretches({
    list: stretchesOf(data, bankIfLoaded(), session), color, onClose: catchUp,
    onDone: () => {
      // Looked up again: another phone may have changed the data meanwhile.
      const done = data.sessions.find((item) => item.id === id);
      if (!done) return;
      done.stretched = true;
      persist();
      render();
      showToast('Estirado', 'Queda apuntado en el Historial', { color });
    },
  });
}

// ---- Taking things out of the app: the picture of a workout or of a month, and every workout as a spreadsheet ----

const isoDay = (date: string | number): string => { const at = new Date(date); return [at.getFullYear(), at.getMonth() + 1, at.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };

const pictureOfWorkout = (summary: WorkoutSummary): Promise<File> => drawPicture({
  title: summary.name, over: new Date(summary.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }), color: summary.color,
  figures: workoutFigures(summary), lines: summary.records.map((record) => ({ text: `Récord: ${record.exercise.name}`, value: recordText(record) })),
  muscles: summary.muscles, character: minimiOf(data) ?? DEFAULT_CHARACTER, file: `gimchop-${isoDay(summary.date)}.png`,
});

function pictureOfMonth(month: MonthSummary, now: number): Promise<File> {
  const most = month.muscles.filter(({ sets }) => sets > 0);
  const muscles: Picture['muscles'] = new Map(most.map(({ name, sets }) => [name, sets >= most[0].sets / 2 ? 'main' : 'secondary']));
  return drawPicture({
    title: monthTitle(month).replace('Tu', 'Mi'), over: month.isNow ? `Hasta el ${new Date(now).getDate()}` : 'Resumen del mes', color: activeRoutine(data).days[0]?.color ?? FALLBACK_COLOR,
    figures: monthFigures(month), lines: month.best.map((record) => ({ text: record.exercise.name, value: recordText(record) })),
    muscles, character: minimiOf(data) ?? DEFAULT_CHARACTER, file: `gimchop-${month.label.replace(/ /g, '-')}.png`,
  });
}

// Gives what to say about it, if anything: the phone's own sheet says the rest.
async function hand(file: Promise<File>, title: string): Promise<string | undefined> {
  try {
    return await handFile(await file, title) === 'downloaded' ? 'Guardada' : undefined;
  } catch {
    return 'No se ha podido';
  }
}

async function shareSession(button: HTMLButtonElement): Promise<void> {
  const session = data.sessions.find((item) => item.id === button.dataset.id);
  if (!session) return;
  const summary = workoutSummary(data, session, bankIfLoaded());
  button.disabled = true;
  const said = await hand(pictureOfWorkout(summary), summary.name);
  button.disabled = false;
  if (said) showToast(said === 'Guardada' ? 'Imagen guardada' : 'No se ha podido crear la imagen', summary.name, { icon: icon('share'), color: summary.color });
}

// The month just over has been looked at, or its notice closed: it is not news any more, here or on another phone.
function markMonthSeen(): void {
  settings.monthSeen = lastMonth(Date.now());
  saveSettings();
}

// Takes its notice away, and what was under it slides up to its place.
function dropMonthNews(): void {
  const news = app.querySelector<HTMLElement>('.hm-news');
  const under = news?.nextElementSibling;
  if (!news || !under) return;
  const before = under.getBoundingClientRect().top;
  const rest = [...news.parentElement!.children].filter((el) => el !== news);
  news.remove();
  const gap = before - under.getBoundingClientRect().top;
  if (!prefersReducedMotion()) for (const el of rest) animate(el as HTMLElement, [{ transform: `translateY(${gap}px)` }, { transform: 'none' }], { duration: 280 });
}

function openMonth(back = monthBack): void {
  const now = Date.now();
  const month = monthSummary(data, back, now, bankIfLoaded());
  if (back === -1) markMonthSeen();
  openSheet(monthSheetHtml(month), {
    setup(body) {
      // Drawn ahead, so that the tap opens the phone's sheet at once: browsers only allow it right after one.
      let file: Promise<File> | undefined;
      const picture = (): Promise<File> => (file ??= pictureOfMonth(month, now));
      window.setTimeout(() => { if (body.isConnected) picture().catch(() => { file = undefined; }); }, 700);
      const button = body.querySelector<HTMLButtonElement>('[data-share-month]')!;
      button.addEventListener('click', async () => {
        button.disabled = true;
        const said = await hand(picture(), monthTitle(month));
        button.disabled = false;
        if (said) button.querySelector('span')!.textContent = said;
      });
    },
    onClose: dropMonthNews,
    returnFocus: () => app.querySelector<HTMLElement>('[data-action="month-summary"], .hm-block .go'),
  });
}

async function downloadWorkouts(button: HTMLButtonElement): Promise<void> {
  const file = new File([workoutsCsv(data)], `gimchop-entrenos-${isoDay(Date.now())}.csv`, { type: 'text/csv' });
  button.disabled = true;
  const how = await handFile(file, 'Entrenos de Gimchop');
  button.disabled = false;
  if (how === 'downloaded') showToast('Entrenos descargados', file.name, { icon: icon('download') });
}

function finishWorkout(early = false): void {
  const day = dayNow();
  if (!day) return;
  const routineId = activeRoutine(data).id;
  const draft = ensureDraft(day);
  const { done, total } = dayProgress();
  if (early ? done === 0 : done < total) return;
  const dayExercises = new Set(day.exercises.map((exercise) => exercise.exerciseId));
  const entries = Object.fromEntries(Object.entries(draft.entries).filter(([id]) => dayExercises.has(id))
    .map(([id, sets]) => [id, early ? sets.map((set) => (set.done ? set : { ...set, weight: '', reps: '' })) : sets]));
  const durationSeconds = sessionDuration(draft);
  // What changed for today is already in its sets.
  const { today: _, ...logged } = draft;
  const saved: Session = {
    ...logged, entries, routineId, dayId: day.id, day: { name: day.name, color: day.color }, date: new Date().toISOString(),
    ...(durationSeconds !== undefined && { durationSeconds }),
  };
  const weekBefore = thisWeek(data, Date.now()).count;
  const medalsBefore = new Set(medalsFor(data).filter((medal) => medal.unlocked).map((medal) => medal.id));
  data.sessions = [...data.sessions, saved];
  // Records and the week are read with the workout already in: what it beat, and whether it is the one that reaches the goal.
  const records = findRecords(data).filter((record) => record.sessionId === saved.id);
  const goal = weeklyGoal(data);
  const weekDone = weekBefore < goal && thisWeek(data, Date.now()).count >= goal;
  const { coins } = coinsFor({ records: records.length, weekDone });
  saved.coins = coins;
  // Games passed before the day kept them (a workout begun with an older version) pay now.
  recordPlay(data, draft.block ?? [], draft.games ?? [], blockDay(draft));
  const passed = passedIn(data, draft);
  const isBlockDone = !!draft.block?.length && draft.block.every((id) => passed.includes(id));
  delete data.drafts[draftKey(routineId, day.id)];
  chosen = undefined;
  window.clearTimeout(refocusTimer);
  stopRest();
  todayStore.save({});
  go('fade', () => {
    selectedDayId = nextDayId(data);
    picking = true;
    persist();
  });
  navigator.vibrate?.([30, 60, 30, 60, 60]);
  // Going up a level takes the title of the sheet: a toast would stay hidden behind it.
  const { level } = levelFor(data.sessions.length);
  const levelUp = level > levelFor(data.sessions.length - 1).level;
  const stretches = stretchesOf(data, bankIfLoaded(), saved);
  // Everything it earned goes in the sheet, which waits to be closed: said in notices, it was gone before it was read.
  const summary = workoutSummary(data, saved, bankIfLoaded());
  const medals = medalsFor(data).filter((medal) => medal.unlocked && !medalsBefore.has(medal.id));
  // Drawn ahead, so that the tap opens the phone's sheet at once: browsers only allow it right after one.
  let picture: Promise<File> | undefined;
  const drawn = (): Promise<File> => (picture ??= pictureOfWorkout(summary));
  window.setTimeout(() => { drawn().catch(() => { picture = undefined; }); }, 900);
  openFinish(summary, { coins, medals, weekDone, gamesDone: isBlockDone }, {
    title: levelUp ? `¡Subes al nivel ${level}!` : pickWellDone(), character: minimiOf(data) ?? DEFAULT_CHARACTER,
    show: { colors: activeRoutine(data).days.map((item) => item.color), style: celebrationStyle() },
    share: () => hand(drawn(), summary.name),
    ...(stretches.length && { stretch: { label: `Estirar · ${minutesLabel(stretches)}`, run: () => stretchAfter(saved.id) } }),
    returnFocus: () => app.querySelector<HTMLElement>('.hm-block .go'),
  });
  void keepStorage();
}

// Touching or hovering a progress chart shows the value of the nearest session.
function scrubChart(event: PointerEvent): void {
  const chart = (event.target as Element).closest<HTMLElement>('.chart');
  if (chart) showChartTip(chart, event.clientX);
}
app.addEventListener('pointerdown', scrubChart);
app.addEventListener('pointermove', scrubChart);

app.addEventListener('change', (event) => {
  const select = event.target as HTMLSelectElement;
  const key = select.dataset.setting;
  if (key === 'theme') settings.theme = select.value as GymSettings['theme'];
  else if (key === 'celebration') settings.celebration = select.value;
  else return;
  saveSettings();
  applyTheme(data);
  applyDayColor();
});

// Takes a session out of the history, with «Deshacer» in the toast to put it back where it was.
async function deleteSession(button: HTMLElement): Promise<void> {
  const target = data.sessions.find((session) => session.id === button.dataset.id);
  if (!target) return;
  const ok = await askConfirm({ title: '¿Borrar este entreno?', detail: `${sessionDay(data, target).name} · ${formatDate(target.date)}`, action: 'Borrar' });
  const index = data.sessions.indexOf(target);
  if (!ok || index < 0 || !button.isConnected) return;
  const [removed] = data.sessions.splice(index, 1);
  resetDay();
  persist();
  const day = sessionDay(data, removed);
  const row = button.closest<HTMLElement>('.session')!;
  // The row folds away, then the list re-renders without it.
  const height = row.offsetHeight;
  row.style.overflow = 'hidden';
  const done = (): void => render();
  if (prefersReducedMotion()) done();
  else {
    row.animate(
      [{ height: `${height}px`, opacity: 1 }, { height: '0px', opacity: 0 }],
      { duration: 280, easing: 'cubic-bezier(.32,.72,0,1)' },
    ).finished.then(done, done);
  }
  showToast('Entreno borrado', `${day.name} · ${formatDate(removed.date)}`, {
    icon: icon('trash'),
    color: day.color,
    action: {
      label: 'Deshacer',
      onClick: () => {
        if (data.sessions.some((session) => session.id === removed.id)) return;
        data.sessions.splice(Math.min(index, data.sessions.length), 0, removed);
        resetDay();
        persist();
        render();
      },
    },
  });
}

// One set more or less in this workout only. The list is redrawn in place, keeping the open exercise.
function changeSetsToday(exerciseId: string, change: 1 | -1): void {
  const day = dayNow();
  const exercise = day?.exercises.find((item) => item.exerciseId === exerciseId);
  if (!day || !exercise) return;
  const draft = ensureDraft(day);
  const before = setsToday(draft, exercise);
  const extra = (draft.extraSets?.[exerciseId] ?? 0) + change;
  if (setsToday({ extraSets: { [exerciseId]: extra } }, exercise) === before) return;
  if (change < 0 && !canRemoveSet(draft.entries[exerciseId], isSided(draft.entries[exerciseId]) ? 2 : 1)) return;
  draft.extraSets = { ...draft.extraSets, [exerciseId]: extra };
  if (extra === 0) delete draft.extraSets[exerciseId];
  if (Object.keys(draft.extraSets).length === 0) delete draft.extraSets;
  ensureDraft(day);
  persist();
  chosen = { dayId: day.id, exerciseId };
  redrawExercises(exerciseId, change > 0 ? 'set-add' : 'set-remove');
}

// ---- Exercises changed for this workout only (today.ts) ----

// Draws the list after one of them, with `open` as the exercise to go on with.
function showToday(dayId: string, open: string | undefined): void {
  chosen = open ? { dayId, exerciseId: open } : undefined;
  persist();
  refocusExercises('title');
  refreshBottom();
}

// The «Deshacer» of a change; nothing happens once that workout is saved.
function undoAction(day: RoutineDay, draftId: string, exerciseId: string, undo: (draft: Session) => void): { label: string; onClick(): void } {
  const key = draftKey(activeRoutine(data).id, day.id);
  return {
    label: 'Deshacer',
    onClick() {
      const draft = data.drafts[key];
      if (draft?.id !== draftId) return;
      undo(draft);
      if (currentDay()?.id === day.id) showToday(day.id, exerciseId); else persist();
    },
  };
}

function swapForToday(from: string): void {
  const day = currentDay();
  if (!day) return;
  openPickerToday(day, from, ([to]) => {
    const draft = ensureDraft(day);
    const undo = undoableToday(draft, [from, to], () => swapToday(draft, day, from, to, new Date(), data.exercises), (now) => swapToday(now, day, to, from, new Date(), data.exercises));
    showToday(day.id, to);
    showToast('Cambiado solo hoy', `${exerciseName(data, from)} por ${exerciseName(data, to)}`, {
      icon: icon('swap'), color: day.color, action: undoAction(day, draft.id, from, undo),
    });
  });
}

function skipForToday(id: string): void {
  const day = currentDay();
  if (!day) return;
  const draft = ensureDraft(day);
  if (!canSkip(draft, day, id)) return;
  const next = nextPending(todayDay(day, draft).exercises.map((exercise) => exercise.exerciseId), draft.entries, id);
  const undo = undoableToday(draft, [id], () => skipToday(draft, day, id, new Date()), (now) => addToday(now, day, [id], new Date(), data.exercises));
  showToday(day.id, next);
  showToast('Hoy no', exerciseName(data, id), { icon: icon('skip'), color: day.color, action: undoAction(day, draft.id, id, undo) });
}

function resumeForToday(id: string): void {
  const day = currentDay();
  if (!day) return;
  resumeToday(ensureDraft(day), id);
  showToday(day.id, id);
}

function addForToday(): void {
  const day = currentDay();
  if (!day) return;
  openPickerToday(day, undefined, (ids) => {
    addToday(ensureDraft(day), day, ids, new Date(), data.exercises);
    persist();
    redrawExercises('', 'today-add');
  });
}

// The picker sees the exercises still being trained: one that was left can be chosen again.
function openPickerToday(day: RoutineDay, from: string | undefined, onPick: (ids: string[]) => void): void {
  const live = todayRows(day, ensureDraft(day)).filter((row) => !row.stopped).map((row) => row.exercise);
  openTodayPicker(routinesContext(), { ...day, exercises: live }, from, onPick);
}

// Redraws the exercise where it is (no scrolling), then puts the focus back on the tool that was used.
function redrawExercises(exerciseId: string, action: string): void {
  drawExercise();
  refreshBottom();
  const box = app.querySelector<HTMLElement>('.wk-ex');
  if (action === 'today-add') {
    // The new one and, behind it, the + that was used.
    const add = app.querySelector<HTMLElement>('.wk-add');
    add?.focus({ preventScroll: true });
    showInStrip(add, 'smooth');
    return;
  }
  const tool = box?.querySelector<HTMLButtonElement>(`[data-action="${action}"][data-ex-id="${CSS.escape(exerciseId)}"]`);
  (tool && !tool.disabled ? tool : box?.querySelector<HTMLElement>('#wk-name'))?.focus({ preventScroll: true });
}

// The note's field opens in place of its text, and folds back when it loses focus.
function noteParts(inside: Element): { field?: HTMLTextAreaElement; view?: HTMLElement; label?: HTMLElement; button?: HTMLElement } {
  const box = inside.closest('.wk-ex');
  return {
    field: box?.querySelector<HTMLTextAreaElement>('.ex-note') ?? undefined,
    view: box?.querySelector<HTMLElement>('.note-view') ?? undefined,
    label: box?.querySelector<HTMLElement>('.more-menu [data-action="note-open"] span') ?? undefined,
    button: box?.querySelector<HTMLElement>('.ic[data-action="note-open"]') ?? undefined,
  };
}

function openNote(button: HTMLElement): void {
  const { field, view } = noteParts(button);
  if (!field) return;
  if (view) view.hidden = true;
  field.hidden = false;
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}

function closeNote(field: HTMLTextAreaElement): void {
  const { view, label, button } = noteParts(field);
  const text = field.value.trim();
  field.hidden = true;
  if (view) {
    view.hidden = !text;
    view.querySelector('span')!.textContent = field.value;
    view.setAttribute('aria-label', `${field.getAttribute('aria-label')}: ${text}. Editar`);
  }
  if (label) label.textContent = noteLabel(text);
  button?.setAttribute('aria-label', noteButtonLabel(text, exerciseName(data, field.dataset.note!)));
}

app.addEventListener('focusout', (event) => {
  const field = event.target;
  if (field instanceof HTMLTextAreaElement && field.classList.contains('ex-note') && field.closest('.wk-ex')) closeNote(field);
});

app.addEventListener('input', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const at = figureAt(input);
  if (!at) return;
  writeFigure(at, input.value);
  showFigure(input, at);
});
// Touching a figure is to write another one: the first digit takes the place of what was there.
app.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.closest('.wk-cur')) event.target.select();
});

// Notes are kept as they are typed, so nothing is lost if the app is closed mid-sentence.
app.addEventListener('input', (event) => {
  const field = event.target as HTMLTextAreaElement;
  const day = currentDay();
  if (!day || !(field instanceof HTMLTextAreaElement)) return;
  const draft = ensureDraft(day);
  const text = field.value.slice(0, MAX_NOTE_LENGTH);
  if (field.dataset.note) {
    draft.notes = { ...draft.notes, [field.dataset.note]: text };
    if (!text.trim()) delete draft.notes[field.dataset.note];
    if (Object.keys(draft.notes).length === 0) delete draft.notes;
  } else return;
  persist();
});

// Writing the reps ticks the set once they are left (typed-tick.ts).
const typed = typedTick((run, ms) => window.setTimeout(run, ms));
document.addEventListener('pointerdown', (event) => typed.press(event.target), true);
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => typed.release(), true);
document.addEventListener('click', () => typed.click(), true);
document.addEventListener('input', () => typed.type(), true);

app.addEventListener('change', (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const at = figureAt(input);
  const dayId = currentDay()?.id;
  if (!at || at.field !== 'reps' || at.log.done || !at.log.reps.trim()) return;
  const block = input.closest('.wk-cur');
  typed.leave((target) => target instanceof Node && !!block?.contains(target), () => {
    const now = document.activeElement;
    if (now !== input && now instanceof HTMLInputElement && block?.contains(now)) return;
    if (!at.log.done && !watch && currentDay()?.id === dayId) toggleSet(at.exerciseId, at.index);
  });
});

// The archived routines <details> keeps its state across list re-renders.
app.addEventListener('toggle', (event) => {
  const details = event.target as HTMLDetailsElement;
  if (details.classList.contains('rt-archived')) setArchivedOpen(details.open);
}, true);

function goWorkout(): void {
  // The active routine changed: resume or suggest a day of the new routine, not the old selection.
  // From the notice of a routine just created, another one may be open in the editor by now.
  leaveRoutine(() => go('fade', () => {
    resetRoutines(routinesState);
    resetDay();
    view = 'workout';
  }));
}

setupMoreMenus(app);
app.addEventListener('click', async (event) => {
  const at = event.target as HTMLElement;
  // The whole block of the day opens its workout, not only its button.
  const target = at.closest('button') ?? at.closest('.hm-block.is-day')?.querySelector('button');
  if (!target) return;

  // From «Entreno» too: the app makes the first routine, and the bank.
  if ((view === 'routines' || view === 'workout') && handleRoutinesClick(target, routinesContext())) return;
  if (handleFriendsClick(target)) return;

  if (target.dataset.action === 'edit-routine') {
    go('push', () => {
      resetRoutines(routinesState, editRoutine(data, activeRoutine(data).id));
      view = 'routines';
    });
    routineExit.opened();
  } else if (target.dataset.action === 'progress-tab') {
    const tab = target.dataset.tab!;
    if (isProgress(tab) && tab !== view) { view = tab; render(); scrollPageTop(); }
  } else if (target.dataset.action === 'open') {
    openView(target.dataset.view as View);
  } else if (target.dataset.action === 'back') {
    goBack();
  } else if (target.dataset.action === 'plaza') {
    togglePlaza();
  } else if (target.dataset.action === 'bank-info') {
    const { bank, exId } = target.dataset;
    const past = pastHtml(data, exId!);
    const exercise = bankIfLoaded()?.byId.get(bank!);
    if (exercise || past) openBankSheet(exercise, { name: exerciseName(data, exId!), past });
  } else if (target.dataset.action === 'shop-item') {
    openShopItem(target.dataset.id!);
  } else if (target.dataset.action === 'status') {
    editStatus();
  } else if (target.dataset.action === 'pet') {
    navigator.vibrate?.(15);
    pleasePet(target);
  } else if (target.dataset.shopFamily) {
    if (target.dataset.shopFamily === family) return;
    family = target.dataset.shopFamily as ShopKind;
    redrawUnderPills();
    scrollPageTop();
  } else if (target.dataset.action === 'shop-earn') {
    openEarnSheet();
  } else if (target.dataset.open) {
    const day = currentDay();
    if (day) chosen = { dayId: day.id, exerciseId: target.dataset.open };
    refocusExercises(target.closest('.wk-strip') ? 'strip' : 'title');
  } else if (target.dataset.pickDay) {
    pickDay(target.dataset.pickDay);
  } else if (target.dataset.action === 'change-day') {
    changeDay();
  } else if (target.dataset.day) {
    if (target.dataset.day === selectedDayId) return;
    showStatsDay(target.dataset.day);
  } else if (target.dataset.check) {
    toggleSet(target.dataset.check, Number(target.dataset.set));
  } else if (target.dataset.step) {
    if (!wasHeld) stepFigure(target);
    wasHeld = false;
  } else if (target.dataset.action === 'set-done') {
    const day = currentDay();
    const open = day && openId(day);
    const index = Number(target.dataset.set);
    // Leaving the reps may have ticked it already.
    if (day && open && !ensureDraft(day).entries[open][index]?.done) toggleSet(open, index);
  } else if (target.dataset.action === 'set-open') {
    const day = currentDay();
    const open = day && openId(day);
    if (open) openSet(open, Number(target.dataset.set));
  } else if (target.dataset.action === 'watch-start') {
    const day = currentDay();
    const open = day && openId(day);
    if (open) openWatch(open, Number(target.dataset.set));
  } else if (target.dataset.action === 'watch-now') {
    startWatchNow();
  } else if (target.dataset.action === 'watch-stop') {
    stopWatch();
  } else if (target.dataset.action === 'watch-cancel') {
    dropWatch();
    drawExercise();
  } else if (target.dataset.action === 'set-close') {
    selectedSet = undefined;
    drawExercise();
  } else if (target.dataset.action === 'rest-add') {
    addRest();
  } else if (target.dataset.action === 'games') {
    openGames(restClock, { onFinished: countGame, style: celebrationStyle, completed: gamesDone, block: gamesBlock, onClose: gamesClosed });
  } else if (target.dataset.action === 'warm') {
    warmBefore(target.dataset.id!);
  } else if (target.dataset.action === 'stretch') {
    stretchAfter(target.dataset.id!);
  } else if (target.dataset.action === 'games-today') {
    openGamesToday();
  } else if (target.dataset.action === 'rest-skip') {
    stopRest();
  } else if (target.dataset.action === 'delete-session') {
    void deleteSession(target);
  } else if (target.dataset.action === 'toggle-session' || target.dataset.action === 'toggle-exercise') {
    // History sessions and «Por entreno» exercises fold the same way; each remembers its own open rows.
    const set = target.dataset.action === 'toggle-session' ? openSessions : openExercises;
    const id = target.dataset.id!;
    const open = !set.delete(id);
    if (open) set.add(id);
    target.setAttribute('aria-expanded', String(open));
    target.closest('.session, .exp')?.classList.toggle('is-expanded', open);
    // A chart tip left showing would still be there when the row reopens.
    if (!open) {
      target.closest('.exp')?.querySelectorAll<HTMLElement>('.chart-tip').forEach((tip) => { tip.hidden = true; });
      target.closest('.exp')?.querySelector('.crosshair')?.classList.remove('on');
    }
  } else if (target.dataset.action === 'chart-metric') {
    const metric = target.dataset.metric === 'seconds' ? 'seconds' : 'count';
    if (metric === chartMetric) return;
    chartMetric = metric;
    // Only the chart card is redrawn, so the page keeps its place; without the entry animation, and with
    // focus back on the switch, so keyboard and screen reader users stay where they were.
    app.querySelector('main')?.classList.remove('enter');
    target.closest('.consistency')!.outerHTML = renderConsistency(data, chartMetric);
    app.querySelector<HTMLElement>(`.consistency [data-metric="${chartMetric}"]`)?.focus();
  } else if (target.dataset.action === 'month') {
    const { by } = target.dataset;
    monthBack += Number(by);
    app.querySelector('main')?.classList.remove('enter');
    target.closest('.month')!.outerHTML = renderMonth(data, monthBack, Date.now(), monthMore());
    // At either end the button just pressed is off: the focus goes to the other one.
    (app.querySelector<HTMLElement>(`.month [data-by="${by}"]:not(:disabled)`) ?? app.querySelector<HTMLElement>('.month [data-by]:not(:disabled)'))?.focus();
  } else if (target.dataset.action === 'share-session') {
    void shareSession(target);
  } else if (target.dataset.action === 'month-summary') {
    openMonth();
  } else if (target.dataset.action === 'month-news') {
    openMonth(-1);
  } else if (target.dataset.action === 'month-news-close') {
    markMonthSeen();
    dropMonthNews();
    app.querySelector<HTMLElement>('.hm-block .go')?.focus({ preventScroll: true });
  } else if (target.dataset.action === 'download-workouts') {
    void downloadWorkouts(target);
  } else if (target.dataset.action === 'edit-session') {
    openSessionEditor(sessionEditorContext(), target.dataset.id);
  } else if (target.dataset.action === 'add-session') {
    openSessionEditor(sessionEditorContext());
  } else if (target.dataset.action === 'set-add' || target.dataset.action === 'set-remove') {
    changeSetsToday(target.dataset.exId!, target.dataset.action === 'set-add' ? 1 : -1);
  } else if (target.dataset.action === 'rest') {
    changeRest(target.dataset.exId!);
  } else if (target.dataset.action === 'stall') {
    openStall(target.dataset.exId!);
  } else if (target.dataset.action === 'today-swap') {
    swapForToday(target.dataset.exId!);
  } else if (target.dataset.action === 'today-skip') {
    skipForToday(target.dataset.exId!);
  } else if (target.dataset.action === 'today-resume') {
    resumeForToday(target.dataset.exId!);
  } else if (target.dataset.action === 'today-add') {
    addForToday();
  } else if (target.dataset.action === 'note-open') {
    openNote(target);
  } else if (target.dataset.action === 'finish') {
    finishWorkout();
  } else if (target.dataset.action === 'finish-early') {
    void finishEarly();
  } else if (target.dataset.action === 'logout') {
    void signOut();
  } else if (target.dataset.action === 'change-password') {
    openPasswordSheet();
  } else if (target.dataset.action === 'character') {
    editCharacter();
  } else if (target.dataset.medal) {
    const medal = medalsFor(data).find(({ id }) => id === target.dataset.medal);
    if (medal) openSheet(medalSheet(medal));
  } else if (target.dataset.character !== undefined) {
    editCharacter(target.dataset.character);
  }
});

app.addEventListener('input', (event) => {
  const form = (event.target as HTMLElement).closest<HTMLFormElement>('.fr-form');
  if (form) void suggest(form);
});

app.addEventListener('submit', (event) => {
  const form = (event.target as HTMLElement).closest<HTMLFormElement>('.fr-form');
  if (!form) return;
  event.preventDefault();
  void submitRequest(form);
});

loadAccount(() => { if (view === 'settings' && !isSheetOpen()) render(); });
enableBuddies(() => minimiOf(data) ?? DEFAULT_CHARACTER, () => data.characterName);
render();
// Reloaded in the middle of a rest: it goes on where it was.
const rest = keptRest(new Set(Object.values(data.drafts).map(({ id }) => id)), Date.now());
if (rest) runRest(rest);
// The bank is its own chunk: once it arrives, the exercises on screen get their photo and their «ficha técnica».
void loadBank().then((bank) => {
  // Exercises of the bank take its name (ids stay, so history and records keep going).
  if (adoptBankNames(data, bank)) { persist(); render(); return; }
  // «General» was drawn without the muscles of each exercise: now it can count sets per muscle.
  if (view === 'stats' && !isSheetOpen()) { render(); return; }
  // «Entreno» was drawn without its figures, nor the way into the warm-up or the stretches.
  if (view === 'workout' && app.querySelector('.hm-block:is(.is-over, .is-day)') && !isBusy()) { render(); return; }
  // «Entreno» was drawn without its figures.
  for (const figure of document.querySelectorAll<HTMLElement>('[data-figure]')) figure.innerHTML = exercisePicture(data.exercises[figure.dataset.figure!], bank);
  // The way into the bank, without how many it has.
  document.querySelector('[data-bank-count]')?.replaceChildren(bankCount(bank.list.length));
  // The open exercise was drawn without its «ficha técnica», nor the step of its weight.
  if (!app.querySelector('.wk-ex :focus')) drawExercise();
  for (const thumb of document.querySelectorAll<HTMLElement>('.rt-ex .ex-thumb')) {
    thumb.innerHTML = exercisePicture(data.exercises[thumb.dataset.thumb!], bank);
  }
}, () => { /* Offline before the chunk was cached: plain names. */ });
registerServiceWorker();
// Friends come after everything else: without a connection, or without their tables, the app goes on as always.
onFriendsChange(showFriends);
startCardSync(() => data);
void refreshFriends();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshFriends(); });
window.addEventListener('online', () => void refreshFriends());
// The name of the exercise is measured: again when the width changes or its typeface arrives.
window.addEventListener('resize', () => fitName(app));
document.fonts.addEventListener('loadingdone', () => fitName(app));
// With workouts saved, ask the browser not to clear them (Safari does after 7 days without a visit).
if (data.sessions.length) void keepStorage();

// The opening screen (index.html) animates on its own; once it has faded, take it out of the page. A tap skips it.
// The drawing may have changed with an update of the app: the next opening screen gets the current one.
syncSplash(minimiOf(data));
const splash = document.getElementById('splash');
if (splash) {
  splash.addEventListener('animationend', (event) => { if (event.target === splash) splash.remove(); });
  splash.addEventListener('pointerdown', () => splash.classList.add('is-skip'), { once: true });
  window.setTimeout(() => splash.remove(), 5600);
}
