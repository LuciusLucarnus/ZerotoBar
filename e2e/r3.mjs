// Round 3 click test at 390 x 844. Start the app first: npm run serve
// Run: npm run e2e:r3   (needs playwright chromium and the system libraries for it)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:3000/';
const SHOTS = process.env.SHOTS || fileURLToPath(new URL('../screenshots', import.meta.url));
const NOISE_PHOTO = '/tmp/zerotobar-e2e-r3-noise.jpg';
const GRAD_PHOTO = '/tmp/zerotobar-e2e-r3-grad.jpg';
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
const scrollTop = async (id) => {
  await T(id).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(260);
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
function expect(cond, msg) {
  if (!cond) throw new Error('EXPECT FAILED: ' + msg);
  console.log('ok  ', msg);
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

// ---------- Running session survives reloads ----------
await click('tab-train');
await T('train-screen').waitFor();
await T('workout-start-short').scrollIntoViewIfNeeded();
await click('workout-start-short');
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Kniebeuge' && (await text('session-set')) === 'Satz 1 von 2', 'short session starts at set 1 of 2 squats');
await page.waitForTimeout(300);
let run = await running();
expect(!!run && run.routine.id === 'short' && run.idx === 0 && run.startedAt > 0 && run.restDeadline === null, 'starting a session stores the running state in zerotobar.session.v1');
const startedAt = run.startedAt;

// Finish the first set, then move to the push-up (set 1 of 2) and change its value.
await click('session-next');
await T('session-rest').waitFor();
await click('session-skip');
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Liegestütz' && (await text('session-position')) === 'Übung 2 von 5', 'second exercise is the push-up');
await click('session-plus');
expect((await text('session-value')) === '9', 'push-up value raised to 9 before the reload');
await page.waitForTimeout(350);
run = await running();
expect(run.idx === 1 && run.values[1] === 9, 'running state stores the current set and value');

// Reload in the middle of a set.
await page.reload({ waitUntil: 'networkidle' });
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Liegestütz', 'reload in the middle of a set returns to the same exercise');
expect((await text('session-set')) === 'Satz 1 von 2' && (await text('session-position')) === 'Übung 2 von 5', 'reload keeps the set and exercise position');
expect((await text('session-value')) === '9', 'reload keeps the changed value');
run = await running();
expect(run.idx === 1 && run.startedAt === startedAt, 'reload keeps the original start time');
await audit('session-reloaded-set');
await shot('r3-01-reload-mid-set');

// Finish the set and reload during the rest.
await click('session-next');
await T('session-rest').waitFor();
const restBefore = await text('rest-timer');
run = await running();
expect(!!run && run.idx === 2 && typeof run.restDeadline === 'number' && run.restDeadline > Date.now(), 'rest state stores an absolute deadline');
const deadline = run.restDeadline;
await page.waitForTimeout(1300);
const restLater = await text('rest-timer');
expect(restLater !== restBefore, `rest timer counts down before the reload (${restBefore} to ${restLater})`);
await page.reload({ waitUntil: 'networkidle' });
await T('session-rest').waitFor();
const restAfter = await text('rest-timer');
const leftAfter = Number(restAfter.split(':')[1]);
expect(leftAfter >= 12 && leftAfter <= 19, `reload during rest keeps the remaining rest time (${restBefore} to ${restAfter})`);
expect(restAfter !== restLater, 'rest timer keeps running down after the reload');
expect((await text('rest-next')) === 'Schräges Rudern', 'rest view still points at the next exercise after the reload');
run = await running();
expect(run.restDeadline === deadline, 'rest deadline survives the reload');
await audit('session-reloaded-rest');
await shot('r3-02-reload-rest');

// Go to the last set: skip the rest, then advance to set 2 of 2 of the last exercise.
await click('session-skip');
await T('session-active').waitFor();
for (let s = 2; s < 9; s++) {
  await click('session-next');
  await T('session-rest').waitFor();
  await click('session-skip');
  await T('session-active').waitFor();
}
expect((await text('session-exercise')) === 'Gesäßbrücke' && (await text('session-set')) === 'Satz 2 von 2', 'advanced to the last set');
await page.waitForTimeout(300);
expect((await running()).idx === 9, 'running state stores the last step');
// Reload on the last set, before tapping finish.
await page.reload({ waitUntil: 'networkidle' });
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Gesäßbrücke' && (await text('session-set')) === 'Satz 2 von 2', 'reload on the last set keeps the last set');
await shot('r3-03-reload-last-set');

// Finish the last set: the summary appears and the running state is deleted.
await click('session-next');
await T('session-summary').waitFor();
expect((await running()) === null, 'finishing the last set deletes the running state');
let st = await state();
expect(st.sessions.length === 1 && st.xp === 150, 'the restored session logs 10 sets and 150 XP once');
expect(st.sessions[0].entries.find((e) => e.exerciseId === 'pushup').values[0] === 9, 'the value entered before the reload is in the log');
expect(st.sessions[0].durationSec >= 2, 'duration counts from the original start time');
await shot('r3-04-summary-after-reload');
// Reload after the last set: the finished session is not running again.
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
expect((await running()) === null, 'reload after the last set does not reopen the session');
st = await state();
expect(st.sessions.length === 1 && st.xp === 150, 'finished session stays logged after the reload');

// Leaving a session with the exit confirmation also clears the running state.
await click('tab-train');
await T('train-screen').waitFor();
await T('workout-start-short').scrollIntoViewIfNeeded();
await click('workout-start-short');
await T('session-active').waitFor();
await page.waitForTimeout(300);
expect((await running()) !== null, 'a new session stores its running state');
await click('session-exit');
await T('session-exit-sheet').waitFor();
await click('session-exit-yes');
await T('train-screen').waitFor();
await page.waitForTimeout(200);
expect((await running()) === null, 'ending a session deletes the running state');
st = await state();
expect(st.sessions.length === 1, 'ending a session logs nothing');

// ---------- Seed history for paging, filters and bests ----------
const today = st.sessions[0].date;
const addDays = (iso, n) => {
  const t = new Date(`${iso}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const generated = [];
for (let i = 0; i < 26; i++) {
  const entries = [
    { exerciseId: 'pushup', values: [6 + (i % 7), 5 + (i % 4)] },
    { exerciseId: 'squat', values: [10 + (i % 4)] },
  ];
  if (i % 3 === 0) entries.push({ exerciseId: 'plank', values: [20 + i] });
  if (i === 25) entries.push({ exerciseId: 'leg-raise', values: [15] });
  generated.push({ id: `seed-${i}`, date: addDays(today, -i * 2), routineId: 'short', durationSec: 300 + i * 10, xp: 150, entries });
}
await page.evaluate((seeded) => {
  const s = JSON.parse(localStorage.getItem('zerotobar.state.v1'));
  s.sessions = [...s.sessions, ...seeded];
  localStorage.setItem('zerotobar.state.v1', JSON.stringify(s));
}, generated);
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
const allSessions = st.sessions;
expect(allSessions.length === 27, 'history seed holds 27 sessions');

const exInfo = {
  pushup: { name: 'Liegestütz', unit: 'Wdh.' },
  squat: { name: 'Kniebeuge', unit: 'Wdh.' },
  plank: { name: 'Unterarmstütz', unit: 'Sek.' },
  'incline-row': { name: 'Schräges Rudern', unit: 'Wdh.' },
  'glute-bridge': { name: 'Gesäßbrücke', unit: 'Wdh.' },
  'leg-raise': { name: 'Beinheben', unit: 'Wdh.' },
};
const setsOf = (s) => s.entries.reduce((n, e) => n + e.values.length, 0);
const fmtInt = (n) => new Intl.NumberFormat('de-DE').format(n);
const fmtDurDe = (sec) => (sec < 60 ? `${Math.max(1, Math.round(sec))} Sek.` : `${Math.max(1, Math.round(sec / 60))} Min.`);
const fmtLongDe = (iso) =>
  new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
const since = (days) => addDays(today, -(days - 1));
const filterSessions = (range, ex) =>
  allSessions
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => (range === 0 || s.date >= since(range)) && (ex === null || s.entries.some((e) => e.exerciseId === ex)))
    .sort((a, b) => b.s.date.localeCompare(a.s.date) || b.i - a.i)
    .map(({ s }) => s);
const summaryOf = (list) => ({
  sessions: String(list.length),
  sets: fmtInt(list.reduce((n, s) => n + setsOf(s), 0)),
  time: fmtDurDe(list.reduce((n, s) => n + s.durationSec, 0)),
});
const checkSummary = async (label, list) => {
  const exp = summaryOf(list);
  expect((await text('history-summary-sessions')) === exp.sessions, `${label}: summary sessions ${exp.sessions}`);
  expect((await text('history-summary-sets')) === exp.sets, `${label}: summary sets ${exp.sets}`);
  expect((await text('history-summary-time')) === exp.time, `${label}: summary total time ${exp.time}`);
};
const bestByExercise = {};
for (const s of allSessions) {
  for (const e of s.entries) {
    const top = Math.max(...e.values);
    if (!bestByExercise[e.exerciseId] || top > bestByExercise[e.exerciseId].value) {
      bestByExercise[e.exerciseId] = { value: top, date: s.date };
    }
  }
}
let bestVol = null;
for (const s of allSessions) {
  const volume = s.entries.reduce((n, e) => n + e.values.reduce((a, b) => a + b, 0), 0);
  if (volume > 0 && (!bestVol || volume >= bestVol.volume)) bestVol = { session: s, volume };
}

// ---------- History: summary, paging, filters ----------
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTop('history-card');
const allFiltered = filterSessions(0, null);
await checkSummary('all', allFiltered);
expect((await text('history-count')) === '20 von 27', 'first page shows 20 of 27 entries');
expect((await T('history-19').count()) === 1 && (await T('history-20').count()) === 0, 'only the first 20 entries are rendered');
expect((await T('history-more').count()) === 1, 'the load more button is shown when more entries exist');
await audit('history-first-page');
await shot('r3-05-history-top');
await click('history-more');
await page.waitForTimeout(260);
expect((await text('history-count')) === '27 von 27', 'load more shows all 27 entries');
expect((await T('history-19').count()) === 1 && (await T('history-26').count()) === 1 && (await T('history-27').count()) === 0, 'second page adds the remaining 7 entries');
expect((await T('history-more').count()) === 0, 'load more hides when everything is shown');
await checkSummary('all after more', allFiltered);

await scrollTop('history-card');
await click('history-range-7');
await page.waitForTimeout(260);
const seven = filterSessions(7, null);
expect(seven.length === 5, `seed check: 7 days hold 5 sessions (${seven.length})`);
await checkSummary('7 days', seven);
expect((await text('history-count')) === '5 von 5', '7 day filter shows 5 of 5 entries');
expect((await T('history-4').count()) === 1 && (await T('history-5').count()) === 0, '7 day filter limits the list to 5 entries');
await shot('r3-06-history-7-days');

await T('history-exercise-filter').scrollIntoViewIfNeeded();
await click('history-exercise-filter');
await T('history-exercise-sheet').waitFor();
await audit('history-exercise-sheet');
await shot('r3-07-history-exercise-sheet');
await click('history-exercise-plank');
await page.waitForTimeout(260);
const sevenPlank = filterSessions(7, 'plank');
expect(sevenPlank.length === 3, `seed check: 7 days with plank hold 3 sessions (${sevenPlank.length})`);
await checkSummary('7 days plank', sevenPlank);
expect((await text('history-exercise-filter')) === 'Unterarmstütz', 'exercise filter button shows the chosen exercise');
expect((await text('history-count')) === '3 von 3', 'exercise filter combines with the period filter');
await scrollTop('history-card');
await shot('r3-08-history-filter-exercise');

await click('history-range-30');
await page.waitForTimeout(260);
const thirtyPlank = filterSessions(30, 'plank');
expect(thirtyPlank.length === 6, `seed check: 30 days with plank hold 6 sessions (${thirtyPlank.length})`);
await checkSummary('30 days plank', thirtyPlank);
await click('history-exercise-filter');
await T('history-exercise-sheet').waitFor();
await click('history-exercise-all');
await page.waitForTimeout(260);
const thirty = filterSessions(30, null);
expect(thirty.length === 16, `seed check: 30 days hold 16 sessions (${thirty.length})`);
await checkSummary('30 days', thirty);
expect((await text('history-count')) === '16 von 16', '30 day filter without exercise shows 16 of 16');
expect((await T('history-more').count()) === 0, '16 entries fit on one page');
await click('history-range-all');
await page.waitForTimeout(260);
await checkSummary('all again', allFiltered);
expect((await text('history-count')) === '20 von 27', 'switching the period resets paging to 20 entries');
// A filter with no matches shows the filter empty state.
await click('history-range-7');
await click('history-exercise-filter');
await T('history-exercise-sheet').waitFor();
await click('history-exercise-leg-raise');
await page.waitForTimeout(260);
expect(filterSessions(7, 'leg-raise').length === 0, 'seed check: leg raise exists only outside 7 days');
expect((await text('history-empty')) === 'Keine Einheiten für diesen Filter.', 'empty filter result shows the filter empty state');
expect((await T('history-1').count()) === 0 && (await T('history-more').count()) === 0, 'empty filter result renders no rows and no load more button');
await shot('r3-08b-history-empty-filter');
await click('history-exercise-filter');
await T('history-exercise-sheet').waitFor();
await click('history-exercise-all');
await click('history-range-all');
await page.waitForTimeout(260);

// ---------- Personal bests screen ----------
await T('records-open').scrollIntoViewIfNeeded();
await click('records-open');
await T('records-screen').waitFor();
expect((await text('best-volume-session')) === 'Kurze Einheit', 'best session by volume names the routine');
expect((await text('best-volume-value')) === `Volumen ${fmtInt(bestVol.volume)}`, `best session by volume shows ${bestVol.volume}`);
expect((await text('best-volume-meta')).includes(fmtLongDe(bestVol.session.date)), 'best volume card shows the date');
await audit('bests');
await shot('r3-09-bests-top');
const pushupBest = bestByExercise.pushup;
expect(pushupBest.value === 12, `seed check: push-up best is 12 (${pushupBest.value})`);
expect((await text('best-value-pushup')) === `${pushupBest.value} Wdh.`, 'push-up best value is shown with unit');
expect((await text('best-date-pushup')) === `Rekord am ${fmtLongDe(pushupBest.date)}`, 'push-up record shows the date');
const pushupSessions = allSessions.filter((s) => s.entries.some((e) => e.exerciseId === 'pushup')).length;
expect(pushupSessions === 27, 'seed check: push-up appears in 27 sessions');
expect((await T('best-bar-pushup-9').count()) === 1 && (await T('best-bar-pushup-10').count()) === 0, 'push-up chart is capped at the last 10 sessions');
await T('best-card-pushup').scrollIntoViewIfNeeded();
await page.waitForTimeout(240);
await shot('r3-10-best-chart-pushup');
const plankBest = bestByExercise.plank;
expect(plankBest.value === 44, `seed check: plank best is 44 (${plankBest.value})`);
expect((await text('best-value-plank')) === `${plankBest.value} Sek.`, 'plank best shows the longest hold in seconds');
expect((await text('best-date-plank')) === `Rekord am ${fmtLongDe(plankBest.date)}`, 'plank record shows the date');
expect((await T('best-bar-plank-9').count()) === 1 && (await T('best-bar-plank-10').count()) === 0, 'plank chart shows 10 bars for 10 sessions');
await T('best-card-plank').scrollIntoViewIfNeeded();
await page.waitForTimeout(240);
await shot('r3-11-best-chart-plank');
expect((await T('best-bar-incline-row-0').count()) === 1 && (await T('best-bar-incline-row-1').count()) === 0, 'an exercise with one session shows one bar');
await toTop('records-screen');
await click('records-back');
await T('progress-screen').waitFor();

// ---------- New record during a session is visible ----------
await click('tab-train');
await T('train-screen').waitFor();
await T('workout-start-short').scrollIntoViewIfNeeded();
await click('workout-start-short');
await T('session-active').waitFor();
await click('session-next');
await T('session-rest').waitFor();
await click('session-skip');
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Liegestütz', 'live record check: at the push-up');
expect((await T('session-live-record').count()) === 0, 'no live record badge while the value equals the target');
for (let i = 0; i < 5; i++) await click('session-plus');
expect((await text('session-value')) === '13', 'push-up value raised above the old best of 12');
expect((await T('session-live-record').count()) === 1 && (await text('session-live-record')) === 'Neuer Rekord', 'a value above the old best shows the live record badge');
await audit('session-live-record');
await shot('r3-12-live-record');
for (let s = 1; s < 10; s++) {
  await click('session-next');
  if (s < 9) {
    await T('session-rest').waitFor();
    await click('session-skip');
  }
}
await T('session-summary').waitFor();
expect((await text('session-record-pushup')) === 'Liegestütz 13 Wdh.', 'summary lists the new push-up record');
await shot('r3-13-summary-record');
await click('session-done');
await T('train-screen').waitFor();
st = await state();
expect(st.sessions.length === 28 && (await running()) === null, 'the record session is logged and no session is running');
const afterRecordFiltered = null;

// ---------- Photos: edge cap, storage limit, delete oldest ----------
const tmp = await ctx.newPage();
await tmp.setContent('<body style="margin:0"><canvas id="c"></canvas></body>');
const gradData = await tmp.evaluate(() => {
  const c = document.getElementById('c');
  c.width = 1600;
  c.height = 2000;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1600, 2000);
  g.addColorStop(0, '#cfd8c8');
  g.addColorStop(1, '#5f7d63');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1600, 2000);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(800, 900, 260, 0, Math.PI * 2);
  ctx.fill();
  return c.toDataURL('image/jpeg', 0.9);
});
writeFileSync(GRAD_PHOTO, Buffer.from(gradData.split(',')[1], 'base64'));
const noiseData = await tmp.evaluate(() => {
  const c = document.getElementById('c');
  c.width = 600;
  c.height = 750;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(600, 750);
  let seed = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    img.data[i] = seed & 255;
    img.data[i + 1] = (seed >> 8) & 255;
    img.data[i + 2] = (seed >> 16) & 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/jpeg', 0.95);
});
writeFileSync(NOISE_PHOTO, Buffer.from(noiseData.split(',')[1], 'base64'));
await tmp.close();

await click('tab-progress');
await T('progress-screen').waitFor();
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(240);
const LIMIT = 2 * 1024 * 1024;
const photoStats = () =>
  page.evaluate((limit) => {
    const s = JSON.parse(localStorage.getItem('zerotobar.state.v1'));
    const bytesOf = (u) => {
      const i = u.indexOf(',');
      if (i < 0) return 0;
      const b = u.slice(i + 1);
      const pad = b.endsWith('==') ? 2 : b.endsWith('=') ? 1 : 0;
      return Math.max(0, Math.floor((b.length * 3) / 4) - pad);
    };
    const sizes = s.photos.map((p) => bytesOf(p.dataUrl));
    let total = sizes.reduce((a, b) => a + b, 0);
    let need = 0;
    while (total >= limit && need < sizes.length) {
      total -= sizes[need];
      need += 1;
    }
    return { count: sizes.length, total: sizes.reduce((a, b) => a + b, 0), need: total >= limit ? sizes.length : need, over: sizes.reduce((a, b) => a + b, 0) >= limit };
  }, LIMIT);
const addPhoto = async (file) => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), click('photo-add')]);
  await chooser.setFiles(file);
  await page.waitForTimeout(850);
};

await addPhoto(GRAD_PHOTO);
st = await state();
expect(st.photos.length === 1 && st.photos[0].dataUrl.startsWith('data:image/jpeg'), 'first photo is stored as a JPEG data URL');
const dims = await page.evaluate(
  (url) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve({ w: 0, h: 0 });
      img.src = url;
    }),
  st.photos[0].dataUrl,
);
expect(dims.h === 1080 && dims.w === 864, `a 1600 x 2000 photo is stored with a 1080 px longest edge (got ${dims.w} x ${dims.h})`);
let stats = await photoStats();
const firstBytes = stats.total;
expect(firstBytes < 400 * 1024, `the downscaled gradient photo stays small (${firstBytes} bytes)`);
expect((await T('photo-limit').count()) === 0, 'no storage warning while photos fit');
expect((await text('photo-usage')).includes('von 2 MB'), 'photo usage line names the limit');

// Add noise photos until the limit is reached.
let tries = 0;
while (!stats.over && tries < 20) {
  await addPhoto(NOISE_PHOTO);
  stats = await photoStats();
  tries += 1;
}
expect(stats.over && stats.count < 20, `photos reach the 2 MB limit (${stats.count} photos, ${stats.total} bytes)`);
await T('photo-limit').scrollIntoViewIfNeeded();
await page.waitForTimeout(260);
expect((await text('photo-limit')).includes('Foto-Speicher fast voll'), 'the photo limit panel appears when storage is full');
expect((await text('photo-limit')).includes('Älteste Fotos'), 'the panel lists the oldest photos');
expect((await text('photo-usage')) !== '', 'usage line stays visible');
await audit('photo-limit');
await shot('r3-14-photo-limit');

// Delete one photo from the panel with confirmation.
const beforeSingle = stats.count;
await click('photo-limit-delete-0');
expect((await T('photo-limit-confirm-0').count()) === 1 && (await text('photo-limit-confirm-0')).includes('Dieses Foto wirklich löschen?'), 'deleting a photo from the panel asks first');
await shot('r3-15-photo-limit-confirm');
await click('photo-limit-no-0');
expect((await photoStats()).count === beforeSingle, 'cancelling keeps the photo');
await click('photo-limit-delete-0');
await click('photo-limit-yes-0');
await page.waitForTimeout(300);
stats = await photoStats();
expect(stats.count === beforeSingle - 1, 'confirmed delete removes exactly one photo from the panel');
st = await state();
expect(st.photos.length === stats.count, 'deleted photo is removed from the stored state');

// Add noise photos again if the single delete brought the total under the limit.
let more = 0;
while (!stats.over && more < 20) {
  await addPhoto(NOISE_PHOTO);
  stats = await photoStats();
  more += 1;
}
if (stats.over) {
  const countBeforeBulk = stats.count;
  const need = stats.need;
  expect((await text('photo-limit-bulk')) === `Älteste ${need} löschen`, `bulk button offers to delete the oldest ${need} photos`);
  await click('photo-limit-bulk');
  expect((await T('photo-limit-bulk-confirm').count()) === 1 && (await text('photo-limit-bulk-confirm')).includes(`${need}`), 'bulk delete asks first');
  await shot('r3-16-photo-limit-bulk-confirm');
  await click('photo-limit-bulk-no');
  expect((await photoStats()).count === countBeforeBulk, 'cancelling the bulk delete keeps all photos');
  await click('photo-limit-bulk');
  await click('photo-limit-bulk-yes');
  await page.waitForTimeout(300);
  stats = await photoStats();
  expect(stats.count === countBeforeBulk - need, `bulk delete removes the oldest ${need} photos`);
  expect(stats.total < LIMIT && !stats.over, `photo storage is back under the limit (${stats.total} bytes)`);
  expect((await T('photo-limit').count()) === 0, 'the limit panel disappears after the bulk delete');
} else {
  expect(false, 'expected the photos to stay over the limit for the bulk delete check');
}
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await audit('photos-after-limit');
await shot('r3-17-photos-after-bulk');

// ---------- English, dark, 150 % for the new surfaces ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('lang-en');
await page.waitForTimeout(220);
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTop('history-card');
const histEn = await text('history-card');
expect(histEn.includes('History') && histEn.includes('Period') && histEn.includes('7 days') && histEn.includes('Sessions') && histEn.includes('Total time') && histEn.includes('All exercises'), 'history filters and summary are translated');
await shot('r3-18-history-en');
await T('records-open').scrollIntoViewIfNeeded();
await click('records-open');
await T('records-screen').waitFor();
const bestsEn = await bodyText();
expect(bestsEn.includes('Best session by volume') && bestsEn.includes('Volume ') && bestsEn.includes('Record on') && bestsEn.includes('Last 10 sessions'), 'personal bests screen is translated');
await shot('r3-19-bests-en');
await toTop('records-screen');
await click('records-back');
await T('progress-screen').waitFor();
await T('photo-usage').scrollIntoViewIfNeeded();
expect((await text('photo-usage')).includes('Photos use') && (await text('photo-usage')).includes('of 2 MB'), 'photo usage line is translated');

await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('theme-dark');
await page.waitForTimeout(220);
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTop('history-card');
await shot('r3-20-history-dark');
await T('records-open').scrollIntoViewIfNeeded();
await click('records-open');
await T('records-screen').waitFor();
await T('best-card-pushup').scrollIntoViewIfNeeded();
await page.waitForTimeout(240);
await shot('r3-21-bests-dark');
await toTop('records-screen');
await click('records-back');
await T('progress-screen').waitFor();

await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('lang-de');
await click('theme-light');
await click('scale-150');
await page.waitForTimeout(260);
await click('tab-progress');
await T('progress-screen').waitFor();
await scrollTop('history-card');
await audit('history-150');
await shot('r3-22-history-150');
await T('records-open').scrollIntoViewIfNeeded();
await click('records-open');
await T('records-screen').waitFor();
await audit('bests-150');
await shot('r3-23-bests-150');
await T('best-card-plank').scrollIntoViewIfNeeded();
await page.waitForTimeout(240);
await audit('bests-chart-150');
await shot('r3-24-best-chart-150');
await toTop('records-screen');
await click('records-back');
await T('progress-screen').waitFor();

// Trigger the photo limit at 150 % text size and clean up with the bulk delete.
let extra = 0;
let over150 = (await photoStats()).over;
while (!over150 && extra < 20) {
  await addPhoto(NOISE_PHOTO);
  over150 = (await photoStats()).over;
  extra += 1;
}
expect(over150, 'photos reach the limit again at 150 % text size');
await T('photo-limit').scrollIntoViewIfNeeded();
await page.waitForTimeout(260);
await audit('photo-limit-150');
await shot('r3-25-photo-limit-150');
await click('photo-limit-bulk');
await click('photo-limit-bulk-yes');
await page.waitForTimeout(300);
stats = await photoStats();
expect(!stats.over && (await T('photo-limit').count()) === 0, 'bulk delete at 150 % clears the limit panel');

await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('scale-100');
await page.waitForTimeout(220);
expect((await bodyText()).includes('Dein Profil'), 'back to German and 100 %');

// ---------- Reload: state stays, nothing is running ----------
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect((await running()) === null, 'no running session after the reload');
expect(st.sessions.length === 28 && st.photos.length === stats.count && stats.count > 0, 'history and remaining photos survive the reload');
expect(st.photos.every((p) => p.dataUrl.startsWith('data:image/jpeg')), 'all stored photos are JPEG data URLs');
console.log('\\nlocalStorage keys:', await page.evaluate(() => Object.keys(localStorage)));
if (tapIssues.length) console.log('TAP TARGET ISSUES:', JSON.stringify(tapIssues, null, 1));
if (overflowIssues.length) console.log('HORIZONTAL OVERFLOW:', JSON.stringify(overflowIssues, null, 1));
console.log('console errors/warnings:', JSON.stringify(errors, null, 1));
expect(existsSync(NOISE_PHOTO) && existsSync(GRAD_PHOTO), 'sample photos exist');
expect(errors.length === 0, 'console is free of errors and warnings');
expect(tapIssues.length === 0, 'all visible tap targets are at least 48 px in both directions');
expect(overflowIssues.length === 0, 'no horizontal overflow at 390 px');
console.log('\\nE2E R3 PASSED');
await browser.close();
