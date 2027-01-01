// Round 5 click test at 390 x 844. Start the app first: npm run serve
// Run: npm run e2e:r5   (needs playwright chromium and the system libraries for it)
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
let okCount = 0;
function expect(cond, msg) {
  if (!cond) throw new Error('EXPECT FAILED: ' + msg);
  okCount += 1;
  console.log('ok  ', msg);
}

const WEEKDAYS_DE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const pad = (n) => String(n).padStart(2, '0');
const todayISO = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};
const addDaysISO = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};
const todayWeekday = () => (new Date().getDay() + 6) % 7;
const shortDE = (iso) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;

// Finishes all sets of the open session. Rest screens are skipped. Hold sets run their timer.
async function finishSession() {
  let guard = 0;
  while ((await T('session-summary').count()) === 0) {
    guard += 1;
    if (guard > 90) throw new Error('session did not finish');
    if (await T('session-rest').count()) {
      await click('session-skip');
      continue;
    }
    if ((await T('session-active').count()) && (await T('hold-timer').count())) {
      await click('hold-toggle');
      await page.waitForTimeout(1300);
    }
    await click('session-next');
  }
}

const today = todayISO();
const weekday = todayWeekday();
const weekStart = addDaysISO(today, -weekday);
const weekEnd = addDaysISO(weekStart, 6);
const restDay = (weekday + 1) % 7;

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

// ---------- Today card and daily streak on a fresh start ----------
const fresh = await state();
expect(fresh.version === 3 && fresh.streakPauses.length === 0 && fresh.streakRestartOn === null, 'fresh state is schema 3 without pauses or restart');
expect(fresh.reminder.enabled === false && fresh.reminder.hour === 18 && fresh.reminder.minute === 0, 'reminder starts off at 18:00');
expect((await T('today-card').count()) === 1, 'start screen opens with the today card');
expect((await text('today-title')) === 'Ganzkörper ohne Geräte', 'without a plan the today card suggests the main session');
expect(/^Geschätzte Dauer: ca\\. \\d+ Min\\.$/.test(await text('today-duration')), `today card shows an estimated duration (${await text('today-duration')})`);
expect((await text('today-start')) === 'Starten' && (await T('today-start').count()) === 1, 'today card offers a start button');
expect((await T('today-pause').count()) === 1 && (await T('today-pause-undo').count()) === 0, 'today card offers the pause mark');
expect((await T('habit-card').count()) === 1, 'start screen shows the daily streak card');
expect((await text('streak-current')) === '0 Tage' && (await text('streak-longest')) === '0 Tage', 'streak starts at 0 days, current and longest');
expect((await text('streak-state')) === 'Ein Tag zählt mit erledigter Einheit oder markierter Pause.', 'streak explains what makes a day count');
expect((await page.locator('[data-testid^="streak-day-"]').count()) === 28, 'streak band shows 27 days plus today');
expect((await page.locator(`[data-testid="streak-day-${today}"]`).count()) === 1 && (await page.locator(`[data-testid="streak-day-${addDaysISO(today, -27)}"]`).count()) === 1, 'band ends with today and starts 27 days back');
expect((await T('programs-entry').count()) === 1, 'program entry still sits below the habits');
await audit('plan-fresh-light');
await shot('r5-01-plan-habit-light');
await scrollTo('habit-card');
await audit('habit-fresh-light');
await shot('r5-02-habit-band-light');
await toTop('plan-screen');

// ---------- Mark today as pause: counts for the streak and survives a reload ----------
await scrollTo('today-pause');
await click('today-pause');
let st = await state();
expect(st.streakPauses.includes(today), 'marking today as pause is stored');
expect((await text('today-paused')) === 'Heute ist als Pause markiert.' && (await T('today-pause-undo').count()) === 1, 'today card shows the pause mark with an undo');
expect((await text('streak-current')) === '1 Tag' && (await text('streak-state')) === 'Heute zählt.', 'a marked pause makes the day count');
await toTop('plan-screen');
await audit('plan-paused-light');
await shot('r5-03-plan-paused-light');
await scrollTo('habit-card');
await shot('r5-04-habit-paused-light');
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.streakPauses.includes(today) && (await text('streak-current')) === '1 Tag', 'the pause and the streak survive a reload');
expect((await T('today-pause-undo').count()) === 1, 'reload keeps the undo for the pause');
await click('today-pause-undo');
st = await state();
expect(st.streakPauses.length === 0 && (await text('streak-current')) === '0 Tage' && (await T('today-pause').count()) === 1, 'undo removes the pause and the streak returns to 0');

// ---------- Rest day from the weekly plan ----------
await click('tab-train');
await T('train-screen').waitFor();
await scrollTo('week-edit');
await click('week-edit');
await T('week-picker').waitFor();
await click(`week-toggle-${restDay}`);
await click('week-picker-close');
await page.waitForTimeout(220);
st = await state();
expect(st.weekPlan.length === 1 && st.weekPlan[0].day === restDay, 'weekly plan holds only tomorrow as training day');
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
expect((await text('today-title')) === 'Heute ist Ruhetag.', 'today card shows a rest day');
expect((await text('today-rest-hint')).includes('Markiere den Ruhetag als Pause'), 'rest day explains the pause mark');
const nextDate = addDaysISO(today, 1);
expect((await text('today-next')) === `Weiter am ${WEEKDAYS_DE[restDay]}, ${shortDE(nextDate)} mit Ganzkörper ohne Geräte.`, 'rest day names the next session with its date');
expect(/^Geschätzte Dauer: ca\\. \\d+ Min\\.$/.test(await text('today-duration')), 'rest day shows the estimated time of the next session');
expect((await T('today-start').count()) === 0 && (await T('today-pause').count()) === 1 && (await T('today-done').count()) === 0, 'rest day has no start button but a pause mark');
expect((await text('streak-current')) === '0 Tage', 'the rest day is not counted before it is marked or a session is done');
await audit('plan-rest-light');
await shot('r5-05-plan-rest-light');
await scrollTo('today-pause');
await click('today-pause');
expect((await text('streak-current')) === '1 Tag' && (await T('today-pause-undo').count()) === 1, 'a rest day marked as pause continues the streak');
await click('today-pause-undo');
expect((await text('streak-current')) === '0 Tage', 'undo clears the rest day mark again');
// Back to no weekly plan: the main session is suggested again.
await click('tab-train');
await T('train-screen').waitFor();
await scrollTo('week-edit');
await click('week-edit');
await T('week-picker').waitFor();
await click(`week-toggle-${restDay}`);
await click('week-picker-close');
await page.waitForTimeout(220);
st = await state();
expect(st.weekPlan.length === 0, 'weekly plan is empty again');
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
expect((await text('today-title')) === 'Ganzkörper ohne Geräte' && (await T('today-start').count()) === 1, 'without a plan the main session is back');

// ---------- Finish a session from the today card ----------
await click('today-start');
await T('session-active').waitFor();
expect((await bodyText()).includes('Ganzkörper ohne Geräte'), 'today card starts the suggested session');
await finishSession();
await T('session-summary').waitFor();
await click('session-done');
await T('plan-screen').waitFor();
st = await state();
expect(st.sessions.length === 1 && st.sessions[0].routineId === 'full-body' && st.sessions[0].date === today, 'the session from the today card is logged for today');
expect((await text('streak-current')) === '1 Tag' && (await text('streak-state')) === 'Heute zählt.', 'a finished session makes the day count');
expect((await T('today-done').count()) === 1 && (await text('today-done')) === 'Heute erledigt.' && (await T('today-pause').count()) === 0, 'today card marks today as done and hides the pause mark');
expect((await T('today-start').count()) === 1, 'today card still offers a session');
await toTop('plan-screen');
await audit('plan-done-light');
await shot('r5-06-plan-done-light');
await scrollTo('habit-card');
await shot('r5-07-habit-done-light');
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await text('streak-current')) === '1 Tag' && (await text('streak-longest')) === '1 Tag', 'streak survives a reload');
expect((await T('today-done').count()) === 1, 'reload keeps today marked as done');

// ---------- Weekly review ----------
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTo('streak-card');
expect((await text('streak-value')) === '1 Tag' && (await text('streak-longest')) === '1 Tag', 'progress shows the same daily streak');
expect((await T('review-open').count()) === 1 && (await text('review-open')) === 'Wochenrückschau', 'progress offers the weekly review');
await audit('progress-streak-light');
await shot('r5-08-progress-streak-light');
await click('review-open');
await T('review-screen').waitFor();
expect((await text('review-range')) === `Mo, ${shortDE(weekStart)} bis So, ${shortDE(weekEnd)}`, 'review names the current week from Monday to Sunday');
const summary = await text('review-summary');
expect(summary.startsWith('Diese Woche: 1 Einheit, ') && summary.endsWith(', Serie bei 1 Tag.'), `summary is one sentence with sessions and streak (${summary})`);
expect(summary.includes('Stufenaufstieg') || summary.includes('kein Stufenaufstieg'), 'summary names the level-ups');
expect((await T('review-session-0').count()) === 1 && (await text('review-session-0')).includes('Ganzkörper ohne Geräte'), 'review lists the finished session of the week');
expect((await text('review-level-pushup')) === 'Liegestütz Stufe 1 → Stufe 3', 'review lists the level-up of push-ups');
expect((await T('review-level-pullup').count()) === 0, 'exercises without a level rise are not listed');
expect((await text('review-streak-line')) === 'Aktuell: 1 Tag · Längste: 1 Tag', 'review shows the streak line');
expect((await page.locator('[data-testid^="review-day-"]').count()) === 7, 'review shows the seven days of the week');
expect((await page.locator('[data-testid^="review-bar-"]').count()) === 4, 'review shows four week bars');
await audit('review-light');
await shot('r5-09-review-light');
await scrollTo('review-bars');
const barNow = await T('review-bar-3').evaluate((el) => Math.round(el.getBoundingClientRect().height));
const barOld = await T('review-bar-1').evaluate((el) => Math.round(el.getBoundingClientRect().height));
expect(barNow > barOld, `the current week bar is taller than an empty week (${barNow} vs ${barOld})`);
await audit('review-bars-light');
await shot('r5-10-review-bars-light');
await toTop('review-screen');
await click('review-back');
await T('progress-screen').waitFor();

// ---------- Dark mode: streak, today card, review, reminder ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await scrollTo('theme-dark');
await click('theme-dark');
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
await audit('plan-dark');
await shot('r5-11-plan-habit-dark');
await scrollTo('habit-card');
await shot('r5-12-habit-dark');
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTo('review-open');
await click('review-open');
await T('review-screen').waitFor();
await audit('review-dark');
await shot('r5-13-review-dark');
await scrollTo('review-bars');
await shot('r5-14-review-bars-dark');
await toTop('review-screen');
await click('review-back');
await T('progress-screen').waitFor();
await click('tab-settings');
await T('settings-screen').waitFor();
await scrollTo('reminder-card');
await audit('settings-reminder-dark');
await shot('r5-15-settings-reminder-dark');

// ---------- Reminder setting: off by default, time steps, reload, web note ----------
st = await state();
expect(st.reminder.enabled === false && st.reminder.hour === 18 && st.reminder.minute === 0, 'reminder is off at 18:00 by default');
expect((await text('reminder-time')) === '18:00', 'settings show the reminder time');
expect((await text('reminder-note')).includes('nur in der App auf dem Gerät'), 'web shows that reminders only work in the app on the device');
await click('reminder-on');
st = await state();
expect(st.reminder.enabled === true, 'reminder can be switched on');
await click('reminder-minus');
await click('reminder-plus');
await click('reminder-plus');
expect((await text('reminder-time')) === '18:15', 'time moves in 15 minute steps');
st = await state();
expect(st.reminder.hour === 18 && st.reminder.minute === 15, 'reminder time is stored');
await click('reminder-minus');
expect((await text('reminder-time')) === '18:00', 'time steps back');
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.reminder.enabled === true && st.reminder.hour === 18 && st.reminder.minute === 0, 'reminder settings survive a reload');
await click('tab-settings');
await T('settings-screen').waitFor();
await scrollTo('reminder-card');
expect((await text('reminder-time')) === '18:00', 'reload keeps the reminder time in the settings');
await click('reminder-off');
st = await state();
expect(st.reminder.enabled === false, 'reminder can be switched off again');
await click('theme-light');
await page.waitForTimeout(220);
await shot('r5-16-settings-reminder-light');

// ---------- Broken streak: calm wording and restart, survives reload ----------
const realState = await state();
await page.evaluate(
  ({ d3, d4 }) => {
    const s = JSON.parse(localStorage.getItem('zerotobar.state.v1'));
    const sample = s.sessions[0];
    s.sessions = [
      { ...sample, id: 'seed-4', date: d4 },
      { ...sample, id: 'seed-3', date: d3 },
    ];
    s.streakPauses = [];
    s.streakRestartOn = null;
    s.weekPlan = [];
    localStorage.setItem('zerotobar.state.v1', JSON.stringify(s));
  },
  { d3: addDaysISO(today, -3), d4: addDaysISO(today, -4) },
);
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await text('streak-current')) === '0 Tage' && (await text('streak-longest')) === '2 Tage', 'a gap shows 0 current days and keeps the longest streak');
expect((await text('streak-state')) === 'Deine Serie ist beendet. Du kannst heute neu starten.', 'a broken streak is worded calmly');
expect((await T('streak-restart').count()) === 1 && (await text('streak-restart')) === 'Serie neu starten', 'a broken streak offers a restart');
await audit('habit-broken-light');
await scrollTo('habit-card');
await shot('r5-17-habit-broken-light');
await click('streak-restart');
st = await state();
expect(st.streakRestartOn === today, 'restarting the streak stores today');
expect((await text('streak-state')) === 'Neue Serie beginnt heute.' && (await T('streak-restart').count()) === 0, 'after the restart the card is calm and forward looking');
expect((await text('streak-current')) === '0 Tage' && (await text('streak-longest')) === '2 Tage', 'the longest streak is kept after a restart');
await shot('r5-18-habit-restarted-light');
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.streakRestartOn === today && (await text('streak-state')) === 'Neue Serie beginnt heute.', 'the streak restart survives a reload');
await page.evaluate((saved) => localStorage.setItem('zerotobar.state.v1', JSON.stringify(saved)), realState);
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.sessions.length === 1 && st.weekPlan.length === 0 && st.streakRestartOn === null, 'saved state is restored for the text size checks');

// ---------- 150 % text: German, then English ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('scale-150');
await page.waitForTimeout(220);
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
await audit('plan-150');
await shot('r5-19-plan-150');
await scrollTo('habit-card');
await audit('habit-150');
await shot('r5-20-habit-150');
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTo('review-open');
await click('review-open');
await T('review-screen').waitFor();
await audit('review-150');
await shot('r5-21-review-150');
await scrollTo('review-bars');
await audit('review-bars-150');
await shot('r5-22-review-bars-150');
await toTop('review-screen');
await click('review-back');
await T('progress-screen').waitFor();
await click('tab-settings');
await T('settings-screen').waitFor();
await scrollTo('reminder-card');
await click('lang-en');
await page.waitForTimeout(220);
expect((await text('reminder-note')).includes('only in the app on your device'), 'web note is translated');
await audit('settings-150-en');
await shot('r5-23-settings-reminder-150-en');
await click('tab-plan');
await T('plan-screen').waitFor();
await toTop('plan-screen');
expect((await text('today-title')) === 'Full body, no equipment', 'today card is translated');
expect((await text('streak-current')) === '1 day' && (await text('streak-longest')) === '1 day', 'streak is translated');
await audit('plan-150-en');
await shot('r5-24-plan-150-en');
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTo('review-open');
await click('review-open');
await T('review-screen').waitFor();
expect((await text('review-summary')).startsWith('This week: 1 session, '), 'review summary is translated');
await audit('review-150-en');
await shot('r5-25-review-150-en');
await toTop('review-screen');
await click('review-back');
await T('progress-screen').waitFor();
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('lang-de');
await click('scale-100');
await page.waitForTimeout(220);
expect((await bodyText()).includes('Einstellungen'), 'back to German and 100 %');

await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.version === 3, 'stored state keeps schema version 3 after reload');
expect(st.sessions.length === 1 && st.reminder.enabled === false, 'final state keeps the session and the reminder off');
console.log('\\nlocalStorage keys:', await page.evaluate(() => Object.keys(localStorage)));
if (tapIssues.length) console.log('TAP TARGET ISSUES:', JSON.stringify(tapIssues, null, 1));
if (overflowIssues.length) console.log('HORIZONTAL OVERFLOW:', JSON.stringify(overflowIssues, null, 1));
console.log('console errors/warnings:', JSON.stringify(errors, null, 1));
expect(errors.length === 0, 'console is free of errors and warnings');
expect(tapIssues.length === 0, 'all visible tap targets are at least 48 px in both directions');
expect(overflowIssues.length === 0, 'no horizontal overflow at 390 px at 100 % and 150 %');
console.log(`\\nE2E R5 PASSED (${okCount} checks)`);
await browser.close();
