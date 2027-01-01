// Round 4 click test at 390 x 844. Start the app first: npm run serve
// Run: npm run e2e:r4   (needs playwright chromium and the system libraries for it)
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:3000/';
const SHOTS = process.env.SHOTS || fileURLToPath(new URL('../screenshots', import.meta.url));
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));

const T = (id) => page.locator(`[data-testid="${id}"]`);
const click = async (id) => {
  await T(id).click();
  // The session screen locks taps for 300 ms against double taps.
  await page.waitForTimeout(340);
};
const fill = async (id, text) => {
  await T(id).click();
  await T(id).fill(text);
  await page.waitForTimeout(80);
};
const shot = async (name) => {
  await page.waitForTimeout(320);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
  console.log('shot', name);
};
const text = async (id) => (await T(id).innerText()).replace(/\\s+/g, ' ').trim();
const bodyText = async () => (await page.locator('body').innerText()).replace(/\\s+/g, ' ');
const toTop = async (id) => {
  await T(id).evaluate((el) => {
    for (const n of [el, ...el.querySelectorAll('*')]) if (n.scrollTop > 0) n.scrollTop = 0;
  });
  await page.waitForTimeout(220);
};
const scrollTo = async (id) => {
  await T(id).scrollIntoViewIfNeeded();
  await page.waitForTimeout(240);
};

const tapIssues = [];
const overflowIssues = [];
async function audit(label) {
  const res = await page.evaluate(() => {
    const bad = [];
    const els = document.querySelectorAll('[role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="imagebutton"], input');
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || s.visibility === 'hidden') continue;
      if (r.bottom < 0 || r.top > innerHeight) continue;
      if (r.width < 47.5 || r.height < 47.5) {
        bad.push({
          id: el.getAttribute('data-testid'),
          text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 26),
          w: Math.round(r.width),
          h: Math.round(r.height),
        });
      }
    }
    return { bad, scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth };
  });
  if (res.bad.length) tapIssues.push({ label, bad: res.bad });
  if (res.scrollW > res.innerW + 1) overflowIssues.push({ label, scrollW: res.scrollW });
}

const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('zerotobar.state.v1') || 'null'));
const running = () =>
  page.evaluate(() => {
    const raw = localStorage.getItem('zerotobar.session.v1');
    return raw ? JSON.parse(raw) : null;
  });
let okCount = 0;
function expect(cond, msg) {
  if (!cond) throw new Error('EXPECT FAILED: ' + msg);
  okCount += 1;
  console.log('ok  ', msg);
}

const WEEKDAYS_DE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const todayISO = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};
const todayWeekday = () => (new Date().getDay() + 6) % 7;
const nextInfo = (weekday) => {
  const n = new Date();
  const diff = (weekday - todayWeekday() + 7) % 7;
  const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + diff);
  return { diff, dayName: WEEKDAYS_DE[weekday], short: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.` };
};
const clockSec = (s) => {
  const [m, sec] = s.split(':').map(Number);
  return m * 60 + sec;
};

// Finishes all sets of the open session. Rest screens are skipped. Hold sets run their timer.
async function finishSession({ holdHook } = {}) {
  let guard = 0;
  let holds = 0;
  while ((await T('session-summary').count()) === 0) {
    guard += 1;
    if (guard > 90) throw new Error('session did not finish');
    if (await T('session-rest').count()) {
      await click('session-skip');
      continue;
    }
    if ((await T('session-active').count()) && (await T('hold-timer').count())) {
      holds += 1;
      if (holdHook && holds === 1) await holdHook();
      else {
        await click('hold-toggle');
        await page.waitForTimeout(1300);
      }
    }
    await click('session-next');
  }
  return holds;
}

// ---------- Onboarding (keep goal, no pre-phase) ----------
await page.goto(BASE, { waitUntil: 'networkidle' });
await T('ob-next').waitFor();
await click('ob-next');
await fill('ob-weight-input', '78');
await click('ob-next');
await fill('ob-height-input', '178');
await click('ob-next');
await click('ob-goal-keep');
await click('ob-next');
await click('ob-exp-new');
await click('ob-next');
await click('ob-place-home');
await click('ob-next');
await click('ob-days-3');
await click('ob-next');
await T('plan-screen').waitFor();
expect((await T('programs-entry').count()) === 1 && (await text('programs-entry')).includes('Geführte Programme'), 'start screen offers the guided programs before one is started');

// ---------- Programs list: three cards with duration, goal and description ----------
await scrollTo('programs-open');
await click('programs-open');
await T('programs-screen').waitFor();
const cardStart = await text('program-card-start-zero');
expect(cardStart.includes('Einstieg') && cardStart.includes('Start von Null'), 'Start von Null card names goal and title');
expect(cardStart.includes('4 Wochen · 3 Einheiten pro Woche'), 'Start von Null card shows duration and effort');
expect(cardStart.includes('Sanfte Übungen, kurze Runden und viel Gehen. Für den Einstieg mit hohem Körpergewicht.'), 'Start von Null card describes the program');
const cardGrund = await text('program-card-grundkraft-8');
expect(cardGrund.includes('Kraft aufbauen') && cardGrund.includes('8 Wochen Grundkraft'), 'Grundkraft card names goal and title');
expect(cardGrund.includes('8 Wochen · 3 Einheiten pro Woche'), 'Grundkraft card shows 8 weeks and 3 sessions per week');
expect(cardGrund.includes('Die Übungen werden alle zwei Wochen schwerer.'), 'Grundkraft card describes rising load');
const cardSpider = await text('program-card-spider-physique');
expect(cardSpider.includes('Fortgeschritten') && cardSpider.includes('Spider-Man-Physique'), 'Spider-Man card names goal and title');
expect(cardSpider.includes('8 Wochen · 4 Einheiten pro Woche'), 'Spider-Man card shows 8 weeks and 4 sessions per week');
expect(cardSpider.includes('Für Fortgeschrittene.'), 'Spider-Man card describes the audience');
await audit('programs-light');
await shot('r4-01-programs-light');

// ---------- Program detail with all weeks and fixed days ----------
await scrollTo('program-open-start-zero');
await click('program-open-start-zero');
await T('program-detail').waitFor();
expect((await text('program-detail-meta')) === '4 Wochen · 3 Einheiten pro Woche', 'detail repeats duration and effort');
expect((await T('program-week-1').count()) === 1 && (await T('program-week-4').count()) === 1 && (await T('program-week-5').count()) === 0, 'Start von Null lists weeks 1 to 4');
expect((await text('program-week-1-day-0')) === 'Mo · Sanfter Start A', 'week 1 Monday is Sanfter Start A');
expect((await text('program-week-1-day-1')) === 'Mi · Sanfter Start B', 'week 1 Wednesday is Sanfter Start B');
expect((await text('program-week-1-day-2')) === 'Sa · Gehen und Haltung', 'week 1 Saturday is Gehen und Haltung');
expect((await text('program-week-3-day-0')) === 'Mo · Sanfter Start A plus', 'week 3 raises the session to Sanfter Start A plus');
await audit('program-detail-light');
await shot('r4-02-program-detail-light');
await scrollTo('program-week-4');
await audit('program-detail-weeks-light');
await shot('r4-03-program-weeks-light');
await toTop('program-detail');
await click('program-back');
await T('programs-screen').waitFor();

await scrollTo('program-open-grundkraft-8');
await click('program-open-grundkraft-8');
await T('program-detail').waitFor();
expect((await T('program-week-8').count()) === 1 && (await T('program-week-9').count()) === 0, 'Grundkraft lists weeks 1 to 8');
expect((await text('program-week-8-day-0')) === 'Mo · Ganzkörper ohne Geräte', 'Grundkraft week 8 keeps its fixed Monday session');
expect((await text('program-week-1-day-2')) === 'Fr · Ziehen und Rücken', 'Grundkraft trains Monday, Wednesday and Friday');
await click('program-back');
await T('programs-screen').waitFor();

await scrollTo('program-open-spider-physique');
await click('program-open-spider-physique');
await T('program-detail').waitFor();
expect((await T('program-week-1-day-3').count()) === 1 && (await T('program-week-1-day-4').count()) === 0, 'Spider-Man trains four days per week');
expect((await text('program-week-1-day-1')) === 'Di · Zug und Rumpf', 'Spider-Man Tuesday is the pull and core session');
expect((await text('program-week-1-day-2')) === 'Do · Ziehen und Rücken', 'Spider-Man Thursday is pull and back');
await click('program-back');
await T('programs-screen').waitFor();

// ---------- Start the program, pause, resume, return to start screen ----------
await scrollTo('program-open-start-zero');
await click('program-open-start-zero');
await T('program-detail').waitFor();
await click('program-start-start-zero');
await T('program-status').waitFor();
expect((await text('program-status')).includes('Programm läuft') && (await text('program-status-week')) === 'Woche 1 von 4', 'starting the program shows week 1 of 4 as running');
expect((await text('program-status-progress')) === '0 von 12 Einheiten', 'program progress starts at 0 of 12 sessions');
let st = await state();
expect(
  st.program && st.program.programId === 'start-zero' && st.program.week === 1 && st.program.dayIndex === 0 && !st.program.paused && !st.program.completed && st.program.startedOn === todayISO(),
  'program progress is stored with week 1 and next day 0',
);
expect(st.version === 3, 'state is stored with schema version 3');
await audit('program-active-detail-light');
await shot('r4-04-program-active-light');
await click('program-back');
await T('programs-screen').waitFor();
expect((await text('program-card-status-start-zero')) === 'Programm läuft', 'program card marks the running program');
expect((await T('program-active').count()) === 1 && (await T('program-next-start').count()) === 1, 'program list shows the active panel with the next session button');
await audit('programs-active-light');
await shot('r4-05-programs-active-light');

await scrollTo('program-pause');
await click('program-pause');
expect((await text('program-card-status-start-zero')) === 'Programm pausiert' && (await text('program-status')).includes('Programm pausiert'), 'pause is visible on the panel and the card');
st = await state();
expect(st.program.paused === true && st.program.dayIndex === 0, 'pause is stored and keeps the next day');
await shot('r4-06-programs-paused-light');
await scrollTo('program-resume');
await click('program-resume');
st = await state();
expect(st.program.paused === false, 'resume clears the pause');

await click('programs-back');
await T('plan-screen').waitFor();
expect((await text('program-home-title')) === 'Start von Null', 'start screen names the running program');
expect((await text('program-home-week')) === 'Woche 1 von 4', 'start screen shows the current week');
let expMon = nextInfo(0);
if (expMon.diff === 0) {
  expect((await text('program-home-today')) === 'Heute dran: Sanfter Start A' && (await T('program-start-today').count()) === 1, 'start screen shows the session due today with a start button');
} else {
  expect((await text('program-home-rest')) === 'Heute ist Ruhetag.', 'start screen marks a rest day');
  expect((await text('program-home-next')) === `Weiter am ${expMon.dayName}, ${expMon.short} mit Sanfter Start A.`, `start screen names the next day (${expMon.dayName})`);
}
await audit('plan-program-light');
await shot('r4-07-plan-program-light');

// Reload keeps the running program on the start screen.
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await text('program-home-title')) === 'Start von Null' && (await text('program-home-week')) === 'Woche 1 von 4', 'reload keeps the running program and its week');
st = await state();
expect(st.program.programId === 'start-zero' && st.program.week === 1 && st.program.dayIndex === 0, 'reload keeps stored program progress');
await scrollTo('program-pause');
await click('program-pause');
expect((await text('program-home')).includes('Programm pausiert') && (await text('program-home-next')) === 'Als Nächstes: Sanfter Start A', 'paused start card shows the next session');
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await text('program-home')).includes('Programm pausiert'), 'reload keeps the pause');
await click('program-resume');
expect((await text('program-home')).includes('Programm läuft'), 'resume from the start screen works');

// ---------- Finish the first program session: next day moves on ----------
if (expMon.diff === 0) {
  await click('program-start-today');
} else {
  await scrollTo('programs-open');
  await click('programs-open');
  await T('programs-screen').waitFor();
  await scrollTo('program-next-start');
  await click('program-next-start');
}
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Wand-Liegestütz', 'first program session starts with the wall push-up');
expect((await bodyText()).includes('Sanfter Start A'), 'session shows the program session name');
await audit('program-session-active');
let holds = await finishSession();
expect(holds === 0, 'Sanfter Start A has no hold set');
await T('session-summary').waitFor();
expect((await bodyText()).includes('Sanfter Start A'), 'summary names the program session');
await click('session-done');
await T('plan-screen').waitFor();
st = await state();
expect(st.sessions.length === 1 && st.sessions[0].routineId === 'start-a', 'finished program session is logged with its routine id');
expect(st.program.dayIndex === 1 && st.program.week === 1, 'finishing the planned session moves the program to the next day in the same week');
expect(st.sessions[0].entries.find((e) => e.exerciseId === 'walk')?.values.length === 2, 'two rounds log two walk sets');
const expWed = nextInfo(2);
if (expWed.diff === 0) {
  expect((await text('program-home-today')) === 'Heute dran: Sanfter Start B', 'next day is Sanfter Start B and due today');
} else {
  expect((await text('program-home-next')) === `Weiter am ${expWed.dayName}, ${expWed.short} mit Sanfter Start B.`, `start screen moves to Wednesday with Sanfter Start B (${expWed.dayName}, ${expWed.short})`);
}
await audit('plan-next-day-light');
await shot('r4-08-plan-next-day-light');

await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await bodyText()).includes('Sanfter Start B'), 'reload keeps the advanced program day');
st = await state();
expect(st.program.dayIndex === 1, 'reload keeps day index 1');

// ---------- Second session: hold timer in a program session, survives reload ----------
await scrollTo('programs-open');
await click('programs-open');
await T('programs-screen').waitFor();
await scrollTo('program-next-start');
await click('program-next-start');
await T('session-active').waitFor();
expect((await bodyText()).includes('Sanfter Start B'), 'second program session is Sanfter Start B');
let holdFirst = null;
const holdHook = async () => {
  // First wall sit: timer must run before the set counts.
  expect((await text('session-exercise')) === 'Wandsitz', 'hold exercise shows its name');
  expect(await T('session-next').isDisabled(), 'hold set cannot be logged before the timer ran');
  expect((await T('hold-need-time').count()) === 1 && (await text('hold-need-time')).includes('Die Zeit zählt als Satz'), 'hold set explains that the timer must run first');
  expect((await text('hold-target')) === 'Ziel: 20 Sek.', 'hold set shows the target time');
  await audit('hold-session-light');
  await click('hold-toggle');
  await page.waitForTimeout(1250);
  expect((await text('hold-timer')).match(/^0:0[12]$/) !== null, `hold timer counts up while running (${await text('hold-timer')})`);
  expect((await T('hold-running').count()) === 1 && (await text('hold-toggle')) === 'Pause', 'running hold shows the running hint and a pause button');
  let run = await running();
  expect(run && run.hold && run.hold.startedAt > 0, 'running hold timer is stored with an absolute start time');
  await shot('r4-09-hold-timer-light');
  await click('hold-toggle');
  expect((await T('hold-running').count()) === 0 && (await T('hold-reset').count()) === 1, 'pause stops the hold timer and offers a reset');
  holdFirst = await text('hold-timer');
  run = await running();
  expect(run.hold && run.hold.startedAt === null && run.hold.elapsedMs >= 1000, 'paused hold timer stores the held time');
  await page.reload({ waitUntil: 'networkidle' });
  await T('session-active').waitFor();
  expect((await text('session-exercise')) === 'Wandsitz' && (await text('hold-timer')) === holdFirst, 'reload during a hold set keeps exercise and held time');
  expect((await T('hold-reset').count()) === 1 && (await T('hold-running').count()) === 0, 'reload keeps the timer paused');
  await click('hold-toggle');
  await page.waitForTimeout(1150);
  await click('hold-toggle');
  const later = await text('hold-timer');
  expect(clockSec(later) > clockSec(holdFirst), `resume continues from the held time (${holdFirst} to ${later})`);
  await click('hold-reset');
  expect((await text('hold-timer')) === '0:00' && (await T('session-next').isDisabled()), 'reset clears the held time and locks the set again');
  await click('hold-toggle');
  await page.waitForTimeout(1250);
  expect(!(await T('session-next').isDisabled()), 'hold set unlocks after one second on the timer');
};
holds = await finishSession({ holdHook });
expect(holds === 2, `Sanfter Start B has two wall sit sets (${holds})`);
await T('session-summary').waitFor();
await click('session-done');
await T('plan-screen').waitFor();
st = await state();
expect(st.sessions.length === 2 && st.sessions[1].routineId === 'start-b', 'second program session is logged');
const wallSitEntry = st.sessions[1].entries.find((e) => e.exerciseId === 'wall-sit');
expect(!!wallSitEntry && wallSitEntry.values.length === 2 && wallSitEntry.values.every((v) => v >= 1), `hold time counts as two sets in the session (${wallSitEntry?.values.join(', ')} Sek.)`);
expect(st.program.dayIndex === 2 && st.program.week === 1, 'program moves to Saturday after the Wednesday session');
const expSat = nextInfo(5);
if (expSat.diff === 0) {
  expect((await text('program-home-today')) === 'Heute dran: Gehen und Haltung', 'third day is Gehen und Haltung and due today');
} else {
  expect((await text('program-home-next')) === `Weiter am ${expSat.dayName}, ${expSat.short} mit Gehen und Haltung.`, `start screen moves to Saturday with Gehen und Haltung (${expSat.dayName}, ${expSat.short})`);
}

// Hold time appears in the history and in the personal bests.
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTo('history-card');
await click('history-0');
await T('history-sheet').waitFor();
expect((await T('history-entry-wall-sit').count()) === 1, 'history detail lists the hold exercise');
const histHold = await text('history-entry-wall-sit');
expect(histHold.includes('Wandsitz') && histHold.includes('Sek.'), `history lists the hold time in seconds (${histHold})`);
await shot('r4-10-history-hold-light');
await T('history-sheet-close').click();
await page.waitForTimeout(300);
await scrollTo('records-open');
await click('records-open');
await T('records-screen').waitFor();
await scrollTo('best-card-wall-sit');
expect((await T('best-card-wall-sit').count()) === 1 && (await text('best-value-wall-sit')).includes('Sek.'), 'personal bests include the hold exercise with seconds');
await shot('r4-11-best-wall-sit-light');
await toTop('records-screen');
await click('records-back');
await T('progress-screen').waitFor();

// ---------- Library, exercise levels and muscle knowledge ----------
await click('tab-train');
await T('train-screen').waitFor();
await scrollTo('library-open');
await click('library-open');
await T('library-screen').waitFor();
for (const m of ['chest', 'back', 'shoulders', 'arms', 'core', 'legs']) {
  expect((await T(`muscle-open-${m}`).count()) === 1, `muscle guide ${m} is listed`);
}
expect((await T('library-exercise-pushup').count()) === 1 && (await text('library-exercise-pushup')).includes('Stufe 1 von 10'), 'exercise list shows every exercise with its level');
expect((await T('library-exercise-wall-sit').count()) === 1 && (await text('library-exercise-wall-sit')).includes('Wandsitz'), 'hold exercise appears in the library');
await audit('library-light');
await shot('r4-12-library-light');

await scrollTo('library-exercise-pushup');
await click('library-exercise-pushup');
await T('exercise-detail').waitFor();
expect((await text('level-current')) === 'Stufe 1 von 10', 'push-up detail starts at level 1 of 10');
expect((await text('level-next')) === 'Stufe 2: 3 × 6 Wdh.', 'next level names its clear criterion');
const gapFirst = await text('level-gap');
expect(gapFirst === 'Noch keine Bestleistung eingetragen.', `detail says that no best value exists yet (got: ${gapFirst})`);
expect((await text('level-row-1')).includes('3 Sätze × 4 Wdh.') && (await text('level-row-10')).includes('3 Sätze × 32 Wdh.'), 'all ten level criteria are listed from 4 to 32 reps');
expect(await T('level-minus').isDisabled(), 'level cannot go below 1');
expect((await bodyText()).includes('Du kannst die Stufe auch selbst setzen.'), 'detail says the level can be set manually');
await audit('exercise-detail-light');
await shot('r4-13-exercise-detail-light');

await scrollTo('level-plus');
await click('level-plus');
await click('level-plus');
expect((await text('level-current')) === 'Stufe 3 von 10' && (await text('level-adjust-value')) === 'Stufe 3', 'level can be set manually');
expect((await text('level-next')) === 'Stufe 4: 3 × 10 Wdh.', 'next level updates with the manual level');
expect((await text('level-gap')) === 'Noch keine Bestleistung eingetragen.', 'gap line stays until a best value exists');
st = await state();
expect(st.exerciseLevels.pushup === 3, 'manual level is stored in the state');
await scrollTo('level-row-3');
await shot('r4-14-exercise-level-manual-light');
await toTop('exercise-detail');

// Muscle pages linked from the exercise and back.
await scrollTo('exercise-muscle-chest');
await click('exercise-muscle-chest');
await T('muscle-screen').waitFor();
expect((await text('muscle-title')) === 'Brust', 'muscle link opens the chest page');
const chestText = await text('muscle-text');
expect(chestText.includes('Die Brust drückt die Arme nach vorn') && chestText.split('.').filter((s) => s.trim().length > 10).length >= 2, 'muscle page explains the group in two to three sentences');
expect((await T('muscle-exercise-pushup').count()) === 1 && (await T('muscle-exercise-wall-pushup').count()) === 1, 'muscle page links matching exercises from the app');
await audit('muscle-light');
await shot('r4-15-muscle-light');
await scrollTo('muscle-exercise-pushup');
await click('muscle-exercise-pushup');
await T('exercise-detail').waitFor();
expect((await text('level-current')) === 'Stufe 3 von 10', 'exercise opened from the muscle page keeps the manual level');
await click('exercise-back');
await T('muscle-screen').waitFor();
await click('muscle-back');
await T('library-screen').waitFor();
await scrollTo('library-exercise-pushup');
await click('library-exercise-pushup');
await T('exercise-detail').waitFor();
expect((await text('level-current')) === 'Stufe 3 von 10', 'level survives navigation');
await click('exercise-back');
await T('library-screen').waitFor();
await click('library-back');
await T('train-screen').waitFor();

// ---------- Program completion state ----------
await page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('zerotobar.state.v1'));
  s.program = { programId: 'start-zero', startedOn: s.program.startedOn, week: 4, dayIndex: 2, paused: false, completed: false, completedOn: null };
  localStorage.setItem('zerotobar.state.v1', JSON.stringify(s));
});
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
await click('tab-plan');
await T('plan-screen').waitFor();
expect((await text('program-home-week')) === 'Woche 4 von 4', 'last week of the program is shown');
await scrollTo('programs-open');
await click('programs-open');
await T('programs-screen').waitFor();
await scrollTo('program-next-start');
await click('program-next-start');
await T('session-active').waitFor();
expect((await bodyText()).includes('Gehen und Haltung'), 'last program day is Gehen und Haltung');
await finishSession();
await T('session-summary').waitFor();
await click('session-done');
await T('plan-screen').waitFor();
st = await state();
expect(st.program.completed === true && st.program.completedOn === todayISO(), 'finishing the last day completes the program');
expect((await text('program-home')).includes('Programm abgeschlossen') && (await text('program-home-done')) === 'Alle 4 Wochen sind geschafft.', 'start screen shows the completion state');
expect((await T('program-home-end').count()) === 1, 'completed program offers a way out');
await audit('plan-completed-light');
await shot('r4-16-program-completed-light');
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await text('program-home-done')) === 'Alle 4 Wochen sind geschafft.', 'reload keeps the completion state');
await click('program-home-end');
expect((await T('programs-entry').count()) === 1, 'ending the completed program returns to the program entry');
st = await state();
expect(st.program === null, 'ending the program clears it from the state');

// ---------- Dark theme: all new surfaces ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('theme-dark');
await page.waitForTimeout(220);
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
await audit('plan-dark');
await shot('r4-17-plan-dark');
await scrollTo('programs-open');
await click('programs-open');
await T('programs-screen').waitFor();
await audit('programs-dark');
await shot('r4-18-programs-dark');
await scrollTo('program-open-start-zero');
await click('program-open-start-zero');
await T('program-detail').waitFor();
await audit('program-detail-dark');
await shot('r4-19-program-detail-dark');
await click('program-back');
await T('programs-screen').waitFor();
await click('programs-back');
await T('plan-screen').waitFor();

await click('tab-train');
await T('train-screen').waitFor();
await toTop('train-screen');
await scrollTo('library-open');
await click('library-open');
await T('library-screen').waitFor();
await audit('library-dark');
await shot('r4-20-library-dark');
await toTop('library-screen');
await shot('r4-21-library-top-dark');
await scrollTo('muscle-open-back');
await click('muscle-open-back');
await T('muscle-screen').waitFor();
await toTop('muscle-screen');
await audit('muscle-dark');
await shot('r4-22-muscle-dark');
await scrollTo('muscle-exercise-pullup');
await click('muscle-exercise-pullup');
await T('exercise-detail').waitFor();
await audit('exercise-detail-dark');
await shot('r4-23-exercise-detail-dark');
await toTop('exercise-detail');
await click('exercise-back');
await T('muscle-screen').waitFor();
await click('muscle-back');
await T('library-screen').waitFor();
await click('library-back');
await T('train-screen').waitFor();

// Custom routine with one hold exercise: timer in dark mode, then best value.
await toTop('train-screen');
await page.evaluate(() => {
  const el = document.querySelector('[data-testid="train-screen"]');
  if (el) for (const n of [el, ...el.querySelectorAll('*')]) if (n.scrollTop > 0) n.scrollTop = 0;
});
await click('routine-new');
await T('routine-editor').waitFor();
await fill('routine-name', 'Halten');
await scrollTo('routine-add');
await click('routine-add');
await T('picker').waitFor();
await scrollTo('picker-item-wall-sit');
await click('picker-item-wall-sit');
await T('routine-save').waitFor();
await click('routine-save');
await T('train-screen').waitFor();
st = await state();
const rid = st.routines[0].id;
expect(st.routines[0].items.map((i) => i.exerciseId).join(',') === 'wall-sit', 'custom routine stores the hold exercise');
await scrollTo(`routine-start-${rid}`);
await click(`routine-start-${rid}`);
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Wandsitz' && (await T('hold-timer').count()) === 1, 'routine with a hold exercise opens the timer');
await audit('hold-routine-dark');
await click('hold-toggle');
await page.waitForTimeout(1250);
await shot('r4-24-hold-timer-dark');
await click('session-next');
await finishSession();
await T('session-summary').waitFor();
await click('session-done');
await T('train-screen').waitFor();

await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTo('records-open');
await click('records-open');
await T('records-screen').waitFor();
await scrollTo('best-card-wall-sit');
expect((await text('best-value-wall-sit')).includes('Sek.'), 'hold best value is listed in dark mode');
await shot('r4-25-best-wall-sit-dark');
await toTop('records-screen');
await click('records-back');
await T('progress-screen').waitFor();

// ---------- Light, 150 % text: no overflow, all new surfaces ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('theme-light');
await click('scale-150');
await page.waitForTimeout(260);
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
await audit('plan-150');
await shot('r4-26-plan-150');
await scrollTo('programs-open');
await click('programs-open');
await T('programs-screen').waitFor();
await audit('programs-150');
await shot('r4-27-programs-150');
await scrollTo('program-open-start-zero');
await click('program-open-start-zero');
await T('program-detail').waitFor();
await audit('program-detail-150');
await shot('r4-28-program-detail-150');
await scrollTo('program-week-2');
await audit('program-weeks-150');
await shot('r4-29-program-weeks-150');
await toTop('program-detail');
await click('program-back');
await T('programs-screen').waitFor();
await click('programs-back');
await T('plan-screen').waitFor();

await click('tab-train');
await T('train-screen').waitFor();
await toTop('train-screen');
await scrollTo('library-open');
await click('library-open');
await T('library-screen').waitFor();
await audit('library-150');
await shot('r4-30-library-150');
await scrollTo('muscle-open-core');
await click('muscle-open-core');
await T('muscle-screen').waitFor();
await toTop('muscle-screen');
await audit('muscle-150');
await shot('r4-31-muscle-150');
await scrollTo('muscle-exercise-plank');
await click('muscle-exercise-plank');
await T('exercise-detail').waitFor();
await audit('exercise-detail-150');
await shot('r4-32-exercise-detail-150');
await scrollTo('level-row-3');
await audit('level-criteria-150');
await shot('r4-33-level-criteria-150');
await toTop('exercise-detail');
await click('exercise-back');
await T('muscle-screen').waitFor();
await click('muscle-back');
await T('library-screen').waitFor();
await click('library-back');
await T('train-screen').waitFor();

// Hold timer at 150 % text size.
await toTop('train-screen');
await scrollTo(`routine-start-${rid}`);
await click(`routine-start-${rid}`);
await T('session-active').waitFor();
await audit('hold-session-150');
await shot('r4-34-hold-timer-150');
await click('hold-toggle');
await page.waitForTimeout(1250);
await click('session-next');
await finishSession();
await T('session-summary').waitFor();
await audit('session-summary-150');
await click('session-done');
await T('train-screen').waitFor();

// ---------- English at 100 % ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('scale-100');
await click('lang-en');
await page.waitForTimeout(220);
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
expect((await text('programs-entry')).includes('Guided programs') && (await text('programs-entry')).includes('See programs'), 'program entry is translated');
await shot('r4-35-plan-en');
await scrollTo('programs-open');
await click('programs-open');
await T('programs-screen').waitFor();
const enStart = await text('program-card-start-zero');
expect(enStart.includes('Start from zero') && enStart.includes('Getting started') && enStart.includes('4 weeks · 3 sessions per week'), 'program card is translated');
const enSpider = await text('program-card-spider-physique');
expect(enSpider.includes('Spider-Man physique') && enSpider.includes('Advanced') && enSpider.includes('4 sessions per week'), 'advanced program card is translated');
await audit('programs-en');
await shot('r4-36-programs-en');
await scrollTo('program-open-start-zero');
await click('program-open-start-zero');
await T('program-detail').waitFor();
const enDetail = await bodyText();
expect(enDetail.includes('Weekly plan') && enDetail.includes('Gentle start A') && enDetail.includes('Start program'), 'program detail is translated');
await click('program-back');
await T('programs-screen').waitFor();
await click('programs-back');
await T('plan-screen').waitFor();

await click('tab-train');
await T('train-screen').waitFor();
await toTop('train-screen');
await scrollTo('library-open');
await click('library-open');
await T('library-screen').waitFor();
expect((await bodyText()).includes('Exercises and muscles') && (await bodyText()).includes('Muscle guide'), 'library is translated');
await scrollTo('muscle-open-chest');
await click('muscle-open-chest');
await T('muscle-screen').waitFor();
expect((await text('muscle-title')) === 'Chest' && (await text('muscle-text')).includes('The chest pushes the arms forward'), 'muscle page is translated');
await shot('r4-37-muscle-en');
await scrollTo('muscle-exercise-pushup');
await click('muscle-exercise-pushup');
await T('exercise-detail').waitFor();
expect((await text('level-current')) === 'Level 3 of 10', 'level is translated');
expect((await text('level-next')) === 'Level 4: 3 × 10 reps', 'next level criterion is translated');
expect((await text('level-gap')) === 'No best log yet.', 'gap line is translated');
expect((await text('level-row-2')).includes('3 sets × 6 reps'), 'level criteria are translated');
await shot('r4-38-exercise-detail-en');
await toTop('exercise-detail');
await click('exercise-back');
await T('muscle-screen').waitFor();
await click('muscle-back');
await T('library-screen').waitFor();
await click('library-back');
await T('train-screen').waitFor();

// Hold timer in English.
await toTop('train-screen');
await scrollTo(`routine-start-${rid}`);
await click(`routine-start-${rid}`);
await T('session-active').waitFor();
const enHold = await bodyText();
expect(enHold.includes('Hold time') && enHold.includes('Target: 30 sec') && enHold.includes('Start the timer and hold the position') && enHold.includes('Start'), 'hold timer is translated');
await shot('r4-39-hold-timer-en');
await click('hold-toggle');
await page.waitForTimeout(1250);
await click('session-next');
await finishSession();
await T('session-summary').waitFor();
await click('session-done');
await T('train-screen').waitFor();

await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('lang-de');
await page.waitForTimeout(220);
expect((await bodyText()).includes('Dein Profil'), 'back to German');

// ---------- Reload: schema 2, levels and history stay ----------
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.version === 3, 'stored state keeps schema version 3 after reload');
expect(st.exerciseLevels.pushup === 3, 'manual level survives the reload');
expect(st.program === null, 'no program is running after it was ended');
expect(st.sessions.length >= 5, `all sessions are kept (${st.sessions.length})`);
expect(st.sessions.some((s) => s.entries.some((e) => e.exerciseId === 'wall-sit')), 'hold sessions are kept in the history');
console.log('\\nlocalStorage keys:', await page.evaluate(() => Object.keys(localStorage)));
if (tapIssues.length) console.log('TAP TARGET ISSUES:', JSON.stringify(tapIssues, null, 1));
if (overflowIssues.length) console.log('HORIZONTAL OVERFLOW:', JSON.stringify(overflowIssues, null, 1));
console.log('console errors/warnings:', JSON.stringify(errors, null, 1));
expect(errors.length === 0, 'console is free of errors and warnings');
expect(tapIssues.length === 0, 'all visible tap targets are at least 48 px in both directions');
expect(overflowIssues.length === 0, 'no horizontal overflow at 390 px at 100 % and 150 %');
console.log(`\\nE2E R4 PASSED (${okCount} checks)`);
await browser.close();
