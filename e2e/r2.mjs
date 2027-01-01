// Round 2 click test at 390 x 844. Start the app first: npm run serve
// Run: npm run e2e:r2   (needs playwright chromium and a sample JPEG generated here)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:3000/';
const SHOTS = process.env.SHOTS || fileURLToPath(new URL('../screenshots', import.meta.url));
const PHOTO_A = '/tmp/zerotobar-e2e-photo-a.jpg';
const PHOTO_B = '/tmp/zerotobar-e2e-photo-b.jpg';
const PHOTO_C = '/tmp/zerotobar-e2e-photo-c.jpg';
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
function expect(cond, msg) {
  if (!cond) throw new Error('EXPECT FAILED: ' + msg);
  console.log('ok  ', msg);
}
const now = new Date();
const todayIdx = (now.getDay() + 6) % 7; // 0 = Monday
const otherDays = [1, 2, 3, 4, 5, 6].filter((d) => d !== todayIdx).slice(0, 2);

// ---------- Onboarding (keep goal, no pre-phase) ----------
await page.goto(BASE, { waitUntil: 'networkidle' });
await T('ob-next').waitFor();
await click('ob-next'); // weight
await fill('ob-weight-input', '78');
await click('ob-next'); // height
await fill('ob-height-input', '178');
await click('ob-next'); // goal
await click('ob-goal-keep');
await click('ob-next'); // experience
await click('ob-exp-new');
await click('ob-next'); // place
await click('ob-place-home');
await click('ob-next'); // days
await click('ob-days-3');
await click('ob-next'); // finish
await T('plan-screen').waitFor();

// ---------- Train overview: weekly plan + six workouts ----------
await click('tab-train');
await T('train-screen').waitFor();
const trainTop = await bodyText();
expect(trainTop.includes('Deine Woche') && trainTop.includes('Noch keine Trainingstage gewählt'), 'weekly plan card shows the empty state');
expect(trainTop.includes('Fertige Einheiten') && trainTop.includes('Sechs Einheiten'), 'ready-made section lists six workouts');
await audit('train-top');
await shot('r2-01-train-overview');

const cards = [
  { id: 'full-body', title: 'Ganzkörper ohne Geräte', levels: 'Stufe 1 bis 10', meta: '7 Übungen · 3 Runden · etwa 25 Minuten', first: 'Liegestütz', rounds: 3, count: 7, purpose: 'Drücken, Ziehen, Beine und Rumpf' },
  { id: 'push-arms', title: 'Drücken und Arme', levels: 'Stufe 1 bis 9', meta: '7 Übungen · 3 Runden · etwa 25 Minuten', first: 'Liegestütz', rounds: 3, count: 7, purpose: 'Brust, Schultern und Arme' },
  { id: 'pull-back', title: 'Ziehen und Rücken', levels: 'Stufe 1 bis 8', meta: '7 Übungen · 3 Runden · etwa 25 Minuten', first: 'Schräges Rudern', rounds: 3, count: 7, purpose: 'Rücken, Schultern und Griffkraft' },
  { id: 'legs-core', title: 'Beine und Core', levels: 'Stufe 1 bis 8', meta: '7 Übungen · 3 Runden · etwa 25 Minuten', first: 'Kniebeuge', rounds: 3, count: 7, purpose: 'Beine, Gesäß und Rumpf' },
  { id: 'skills', title: 'Skills', levels: 'Stufe 5 bis 10', meta: '7 Übungen · 3 Runden · etwa 25 Minuten', first: 'Handstand an der Wand', rounds: 3, count: 7, purpose: 'Handstand, Planche und Front Lever' },
  { id: 'short', title: 'Kurze Einheit', levels: 'Stufe 1 bis 10', meta: '5 Übungen · 2 Runden · etwa 12 Minuten', first: 'Kniebeuge', rounds: 2, count: 5, purpose: 'Für volle Tage' },
];
for (const c of cards) {
  const cardText = await text(`workout-card-${c.id}`);
  expect(cardText.includes(c.title) && cardText.includes(c.levels) && cardText.includes(c.meta) && cardText.includes(c.purpose), `workout card ${c.id} shows title, levels, purpose and meta`);
}
await audit('train-cards');
await T('workout-card-full-body').scrollIntoViewIfNeeded();
await shot('r2-02-workout-card-full-body');

// Open all six workouts one after another and exit again without logging.
let shotNo = 3;
for (const c of cards) {
  const startId = c.id === 'full-body' ? 'session-start-full-body' : `workout-start-${c.id}`;
  await T(startId).scrollIntoViewIfNeeded();
  await page.waitForTimeout(180);
  await click(startId);
  await T('session-active').waitFor();
  expect((await text('session-exercise')) === c.first, `${c.id}: session starts with ${c.first}`);
  expect((await text('session-set')) === `Satz 1 von ${c.rounds}`, `${c.id}: shows set 1 of ${c.rounds}`);
  expect((await text('session-position')) === `Übung 1 von ${c.count}`, `${c.id}: shows exercise 1 of ${c.count}`);
  await shot(`r2-${String(shotNo).padStart(2, '0')}-open-${c.id}`);
  shotNo += 1;
  await click('session-exit');
  await T('session-exit-sheet').waitFor();
  await click('session-exit-yes');
  await T('train-screen').waitFor();
}
let st = await state();
expect(st.sessions.length === 0 && st.xp === 0, 'opening and leaving the six workouts logs nothing');

// ---------- Weekly plan ----------
await toTop('train-screen');
await click('week-edit');
await T('week-picker').waitFor();
await audit('week-picker');
await click(`week-toggle-${todayIdx}`);
await click(`week-toggle-${otherDays[0]}`);
await shot('r2-09-week-picker');
await click(`week-toggle-${otherDays[1]}`);
await click('week-picker-close');
await page.waitForTimeout(200);
st = await state();
expect(st.weekPlan.length === 3, 'three training days are stored');
expect(st.weekPlan.map((e) => e.workoutId).join(',') === 'full-body,push-arms,pull-back', 'new days get the main workouts in rotation');
expect(st.weekPlan.some((e) => e.day === todayIdx), 'today is one of the training days');
const todayCell = await T(`week-cell-${todayIdx}`).evaluate((el) => el.getAttribute('data-testid'));
expect(todayCell === `week-cell-${todayIdx}`, 'week strip shows every day of the current week');
expect((await text('week-today-title')) === 'Ganzkörper ohne Geräte', 'week card shows which session is due today');
expect((await bodyText()).includes('Heute dran'), 'today is marked as due');
const dayTwoText = await text(`week-day-${otherDays[0]}`);
expect(dayTwoText.includes('Geplant'), 'upcoming training day is marked as planned');

// Pick the short session for today.
await click(`week-day-${todayIdx}`);
await T('week-day-picker').waitFor();
await shot('r2-10-week-day-picker');
await click('week-pick-short');
await page.waitForTimeout(200);
st = await state();
expect(st.weekPlan.find((e) => e.day === todayIdx).workoutId === 'short', 'workout for a single day can be changed');
expect((await text('week-today-title')) === 'Kurze Einheit', 'today now shows the short session');
await audit('week-card');
await shot('r2-11-week-plan');

// ---------- Finish a session from the weekly plan (short, 10 sets) ----------
await click('week-start-today');
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Kniebeuge' && (await text('session-set')) === 'Satz 1 von 2', 'short session starts with set 1 of 2 squats');
await shot('r2-12-session-short');

// Double tap on "Satz erledigt" must not skip the rest or the next set.
await T('session-next').dblclick();
await page.waitForTimeout(520);
expect((await T('session-rest').count()) === 1, 'double tap advances exactly one step and lands on the rest screen');
const restText = await text('rest-timer');
expect(/^0:(1[6-9]|20)$/.test(restText), `rest timer for the short session runs from 20 s (${restText})`);
expect((await text('rest-next')) === 'Liegestütz', 'double tap did not skip the next exercise');
await audit('session-rest');
await shot('r2-13-session-rest');
await click('session-skip');
await T('session-active').waitFor();
for (let i = 0; i < 9; i++) {
  await click('session-next');
  if (i < 8) {
    await T('session-rest').waitFor();
    await click('session-skip');
  }
}
await T('session-summary').waitFor();
st = await state();
expect(st.sessions.length === 1 && st.xp === 150 && st.levelSessions === 1, 'short session logs 10 sets, 150 XP and one level session');
expect(st.sessions[0].durationSec >= 1 && st.sessions[0].routineId === 'short', 'session stores routine and duration');
expect((await text('session-xp-gained')) === '+150 XP', 'summary shows +150 XP');
expect((await bodyText()).includes('Dauer') && (await bodyText()).includes('Sek.'), 'summary shows the session duration');
expect(await T('session-record-squat').count() === 1, 'summary lists the squat record');
await audit('session-summary');
await shot('r2-14-session-summary');
await click('session-done');
await T('train-screen').waitFor();

// Week card now marks today as done.
await toTop('train-screen');
expect((await bodyText()).includes('Heute erledigt'), 'week card marks today as done after the session');
const todayRow = await text(`week-day-${todayIdx}`);
expect(todayRow.includes('Kurze Einheit') && todayRow.includes('Erledigt'), 'training day row shows the session and done state');
await shot('r2-15-week-plan-done');

// ---------- History ----------
await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
const hist = await text('history-card');
expect(hist.includes('Verlauf') && hist.includes('Kurze Einheit'), 'history lists the finished session with its name');
expect(hist.includes('10 Sätze') && hist.includes('150 XP'), 'history row shows sets and XP');
expect(/Sek\\.|Min\\./.test(hist), 'history row shows the duration');
expect(hist.includes('Neue Rekorde:') && hist.includes('Kniebeuge 12 Wdh.'), 'history row lists new records');
await audit('history');
await shot('r2-16-history');
await click('history-0');
await T('history-sheet').waitFor();
expect((await text('history-entry-squat')).includes('12, 12 Wdh.'), 'history detail shows the squat reps');
expect((await text('history-entry-pushup')).includes('8, 8 Wdh.'), 'history detail shows the push-up reps');
expect((await text('history-entry-incline-row')).includes('10, 10 Wdh.'), 'history detail shows the row reps');
expect((await text('history-entry-plank')).includes('30, 30 Sek.'), 'history detail shows seconds for the plank');
await audit('history-sheet');
await shot('r2-17-history-detail');
await click('history-sheet-close');

// ---------- Custom routine: rounds, rest and drag reorder ----------
await click('tab-train');
await T('train-screen').waitFor();
await T('routine-new').scrollIntoViewIfNeeded();
await click('routine-new');
await T('routine-name').waitFor();
await fill('routine-name', 'Zugroutine');
await click('routine-add');
await T('picker').waitFor();
await click('picker-item-pushup');
await click('routine-add');
await click('picker-item-squat');
await click('routine-add');
await click('picker-item-plank');
let ed = await text('routine-editor');
expect(ed.includes('3 Übungen · 3 Runden · 30 s Pause'), 'new routine starts with 3 rounds and 30 s rest');
await click('routine-rounds-minus');
await click('routine-rest-minus');
expect((await text('routine-meta')) === '3 Übungen · 2 Runden · 20 s Pause', 'rounds and rest update in the editor');
expect((await text('routine-rounds-value')) === '2' && (await text('routine-rest-value')) === '20 s', 'steppers show 2 rounds and 20 s');
expect((await text('routine-drag-hint')).includes('Griff'), 'editor explains dragging');

// Drag the plank (index 2) one slot up with the mouse on its handle.
await T('routine-drag-2').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
const handle = await T('routine-drag-2').boundingBox();
const target = await T('routine-item-1').boundingBox();
expect(!!handle && !!target && handle.y > 0 && target.y > 0, 'drag handle and target row are visible');
const hx = handle.x + handle.width / 2;
const hy = handle.y + handle.height / 2;
const ty = target.y + target.height / 2;
await page.mouse.move(hx, hy);
await page.mouse.down();
await page.mouse.move(hx, hy - 12, { steps: 4 });
await page.mouse.move(hx, (hy + ty) / 2, { steps: 8 });
await page.mouse.move(hx, Math.max(60, ty - 30), { steps: 8 });
await page.waitForTimeout(160);
await page.mouse.up();
await page.waitForTimeout(320);
ed = await text('routine-editor');
expect(ed.indexOf('Liegestütz') < ed.indexOf('Unterarmstütz') && ed.indexOf('Unterarmstütz') < ed.indexOf('Kniebeuge'), 'dragging moves the plank above the squat');
await shot('r2-18-routine-editor-dragged');
await toTop('routine-editor');
await shot('r2-19-routine-editor-settings');
await audit('routine-editor');
await click('routine-save');
await T('train-screen').waitFor();
st = await state();
expect(st.routines.length === 1 && st.routines[0].name === 'Zugroutine', 'custom routine saved');
expect(st.routines[0].items.map((i) => i.exerciseId).join(',') === 'pushup,plank,squat', 'dragged order is stored');
expect(st.routines[0].rounds === 2 && st.routines[0].restSec === 20, 'rounds and rest are stored per routine');
const routineId = st.routines[0].id;
const routineCard = await text(`routine-card-${routineId}`);
expect(routineCard.includes('3 Übungen · 2 Runden · 20 s Pause'), 'routine card shows the custom rounds and rest');
await T(`routine-card-${routineId}`).scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await shot('r2-20-routine-saved');

// Start the routine from the training tab.
await click(`routine-start-${routineId}`);
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Liegestütz', 'routine starts with the first exercise after dragging');
expect((await text('session-set')) === 'Satz 1 von 2', 'routine session uses 2 rounds');
await click('session-next');
await T('session-rest').waitFor();
const customRest = await text('rest-timer');
expect(/^0:(1[5-9]|20)$/.test(customRest), `routine session uses the custom 20 s rest (${customRest})`);
await shot('r2-21-routine-rest');
await click('session-skip');
for (let i = 0; i < 5; i++) {
  await click('session-next');
  if (i < 4) {
    await T('session-rest').waitFor();
    await click('session-skip');
  }
}
await T('session-summary').waitFor();
st = await state();
expect(st.sessions.length === 2 && st.xp === 260 && st.planLevel === 1 && st.levelSessions === 2, 'routine session adds 6 sets and 110 XP');
expect(st.sessions[1].routineName === 'Zugroutine' && st.sessions[1].entries.map((e) => e.exerciseId).join(',') === 'pushup,plank,squat', 'session log keeps routine name and dragged order');
expect((await text('session-xp-gained')) === '+110 XP', 'routine summary shows +110 XP');
expect((await bodyText()).includes('XP-Level 2 erreicht'), 'routine session reaches XP level 2');
expect((await bodyText()).includes('Diesmal keine neue Bestleistung'), 'summary notes that no record was broken');
await shot('r2-22-routine-summary');
await click('session-done');
await T('train-screen').waitFor();

// ---------- Photos: add, confirm delete, compare two, toast on save failure ----------
const tmp = await ctx.newPage();
await tmp.setContent('<body style="margin:0"><div style="width:600px;height:800px;background:linear-gradient(160deg,#cfd8c8,#5f7d63)"></div></body>');
writeFileSync(PHOTO_A, await tmp.screenshot({ type: 'jpeg', quality: 85 }));
await tmp.setContent('<body style="margin:0"><div style="width:600px;height:800px;background:linear-gradient(160deg,#e7d8c4,#8a5a3c)"></div></body>');
writeFileSync(PHOTO_B, await tmp.screenshot({ type: 'jpeg', quality: 85 }));
await tmp.setContent('<body style="margin:0"><div style="width:600px;height:800px;background:linear-gradient(160deg,#c8d3e4,#3f587a)"></div></body>');
writeFileSync(PHOTO_C, await tmp.screenshot({ type: 'jpeg', quality: 85 }));
await tmp.close();

await click('tab-progress');
await T('progress-screen').waitFor();
st = await state();
expect(st.sessions.length === 2, 'history holds two sessions before the photo checks');
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
// The history detail for the routine session shows the "no new records" note.
await T('history-card').scrollIntoViewIfNeeded();
await click('history-0');
await T('history-sheet').waitFor();
expect((await text('history-sheet')).includes('Zugroutine'), 'history detail names the custom routine');
expect((await text('history-sheet-records')) === 'Keine neuen Rekorde in dieser Einheit.', 'history detail says when no record was set');
expect((await text('history-entry-plank')).includes('30, 30 Sek.'), 'history detail lists plank seconds for the routine');
await click('history-sheet-close');
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
expect(await T('photo-compare').count() === 0, 'compare button is hidden with fewer than two photos');

const addPhoto = async (file) => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), click('photo-add')]);
  await chooser.setFiles(file);
  await page.waitForTimeout(700);
};
await addPhoto(PHOTO_A);
st = await state();
expect(st.photos.length === 1 && st.photos[0].dataUrl.startsWith('data:image/jpeg'), 'first photo is stored as a downscaled JPEG');
const photoA = st.photos[0].dataUrl;
await click('photo-0');
await T('photo-sheet').waitFor();
await click('photo-delete');
expect((await T('photo-delete-confirm').count()) === 1 && (await text('photo-delete-confirm')).includes('Foto wirklich löschen?'), 'deleting a photo asks first');
await shot('r2-23-photo-delete-confirm');
await click('photo-delete-no');
st = await state();
expect(st.photos.length === 1, 'cancelling keeps the photo');
await click('photo-sheet-close');

await addPhoto(PHOTO_B);
st = await state();
expect(st.photos.length === 2 && st.photos[1].dataUrl !== photoA, 'second photo is stored');
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await shot('r2-24-photos');
expect(await T('photo-compare').count() === 1, 'compare button appears with two photos');
await click('photo-compare');
await T('photo-compare-sheet').waitFor();
const bg = (id) =>
  page.evaluate((tid) => {
    const el = document.querySelector(`[data-testid="${tid}"]`);
    if (!el) return null;
    const img = el.tagName === 'IMG' ? el : el.querySelector('img');
    return img ? img.getAttribute('src') : el.style.backgroundImage;
  }, id);
const leftBg = await bg('compare-left-img');
const rightBg = await bg('compare-right-img');
expect(!!leftBg && !!rightBg && leftBg !== rightBg, 'compare shows the earliest and the latest photo side by side');
await click('compare-right-prev');
expect((await bg('compare-right-img')) === leftBg, 'compare arrows cycle the photos');
await click('compare-right-next');
expect((await bg('compare-right-img')) === rightBg, 'compare arrows go back');
await audit('photo-compare');
await shot('r2-25-photo-compare');
await click('photo-compare-sheet-close');

// Toast when the photo cannot be saved (local storage full).
await page.evaluate(() => {
  const proto = Storage.prototype;
  window.__setItem = proto.setItem;
  proto.setItem = function setItem() {
    throw new DOMException('QuotaExceededError', 'QuotaExceededError');
  };
});
await addPhoto(PHOTO_C);
await T('toast').waitFor();
expect((await text('toast')) === 'Das Foto konnte nicht gespeichert werden.', 'toast explains when a photo cannot be saved');
await shot('r2-26-photo-toast');
await page.evaluate(() => {
  Storage.prototype.setItem = window.__setItem;
});
await page.waitForTimeout(600);
st = await state();
expect(st.photos.length === 2, 'photo that failed to save is not added');
await page.waitForTimeout(3200);
expect((await T('toast').count()) === 0, 'toast disappears on its own');

// ---------- Settings: history delete asks first ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await T('history-clear').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await click('history-clear');
expect((await T('history-clear-confirm').count()) === 1 && (await text('history-clear-confirm')).includes('Verlauf wirklich löschen?'), 'deleting the history asks first');
await shot('r2-27-history-clear-confirm');
await click('history-clear-no');
st = await state();
expect(st.sessions.length === 2, 'cancelling keeps the history');
expect(await T('history-clear').count() === 1, 'history delete button is available in the settings');

// ---------- English ----------
await toTop('settings-screen');
await click('lang-en');
await page.waitForTimeout(220);
expect((await bodyText()).includes('Your profile'), 'English UI switches immediately');
await click('tab-train');
await T('train-screen').waitFor();
const trainEn = await bodyText();
expect(trainEn.includes('Your week') && (trainEn.includes('Done today') || trainEn.includes('Due today')) && !trainEn.includes('Heute'), 'weekly plan is translated');
await T('workout-card-skills').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
expect((await text('workout-card-skills')).includes('Level 5 to 10') && (await text('workout-card-skills')).includes('about 25 minutes'), 'workout cards are translated');
await shot('r2-28-english-workouts');
await toTop('train-screen');
await shot('r2-29-english-week');
await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
const histEn = await text('history-card');
expect(histEn.includes('History') && histEn.includes('Short session') && histEn.includes('New records:') && histEn.includes('10 sets'), 'history is translated');
await shot('r2-30-english-history');

// ---------- Light theme ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('theme-light');
await page.waitForTimeout(220);
const ink = await page.evaluate(() => {
  const el = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Settings' && d.children.length === 0);
  return el ? getComputedStyle(el).color : null;
});
expect(ink === 'rgb(23, 26, 24)', `light theme applies ink colour (${ink})`);
await click('tab-train');
await T('train-screen').waitFor();
await shot('r2-31-light-week');
await T('workout-card-pull-back').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await shot('r2-32-light-workouts');
await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await shot('r2-33-light-history');
await toTop('progress-screen');
await click('tab-settings');
await click('lang-de');
await page.waitForTimeout(200);

// ---------- 150 % text ----------
await toTop('settings-screen');
await click('scale-150');
await page.waitForTimeout(250);
const bigTitle = await page.evaluate(() => {
  const el = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Einstellungen' && d.children.length === 0);
  return el ? getComputedStyle(el).fontSize : null;
});
expect(bigTitle === '45px', `150 % text size scales headings to 45px (got ${bigTitle})`);
await toTop('settings-screen');
await audit('settings-150');
await shot('r2-34-settings-150');
await click('tab-train');
await T('train-screen').waitFor();
await audit('train-150');
await shot('r2-35-train-150');
await click('week-edit');
await T('week-picker').waitFor();
await audit('week-picker-150');
await shot('r2-36-week-picker-150');
await click('week-picker-close');
await T('workout-card-skills').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await audit('workouts-150');
await shot('r2-37-workouts-150');
await T(`routine-card-${routineId}`).scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await audit('routines-150');
await shot('r2-38-routines-150');
await click(`routine-edit-${routineId}`);
await T('routine-editor').waitFor();
await shot('r2-39-routine-editor-150');
await T('routine-drag-hint').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await audit('routine-editor-150');
await shot('r2-40-routine-items-150');
await toTop('routine-editor');
await click('routine-back');
await T('train-screen').waitFor();

await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await audit('history-150');
await shot('r2-41-history-150');
await click('history-0');
await T('history-sheet').waitFor();
await audit('history-sheet-150');
await shot('r2-42-history-sheet-150');
await click('history-sheet-close');
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await audit('photos-150');
await shot('r2-43-photos-150');
await click('photo-compare');
await T('photo-compare-sheet').waitFor();
await audit('photo-compare-150');
await shot('r2-44-photo-compare-150');
await click('photo-compare-sheet-close');

await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('scale-100');
await page.waitForTimeout(220);
expect((await bodyText()).includes('Dein Profil'), 'back to German and 100 %');

// ---------- Reload: everything persists ----------
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.xp === 260 && st.planLevel === 1 && st.levelSessions === 2, 'reload keeps XP and level progress');
expect(st.sessions.length === 2 && st.sessions[1].routineName === 'Zugroutine' && st.sessions[0].durationSec >= 1, 'reload keeps the history with names and duration');
expect(st.routines.length === 1 && st.routines[0].rounds === 2 && st.routines[0].restSec === 20 && st.routines[0].items.map((i) => i.exerciseId).join(',') === 'pushup,plank,squat', 'reload keeps routine order, rounds and rest');
expect(st.weekPlan.length === 3 && st.weekPlan.find((e) => e.day === todayIdx).workoutId === 'short', 'reload keeps the weekly plan');
expect(st.photos.length === 2, 'reload keeps both photos');
await click('tab-train');
await T('train-screen').waitFor();
expect((await bodyText()).includes('Heute erledigt') && (await text(`routine-card-${routineId}`)).includes('2 Runden'), 'week card and routine card show the stored values after reload');
await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
expect((await text('history-card')).includes('Zugroutine') && (await text('history-card')).includes('Kurze Einheit'), 'history survives reload');
await shot('r2-45-reload-history');

// ---------- Dark theme (extra look) ----------
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('theme-dark');
await page.waitForTimeout(220);
await click('tab-train');
await T('train-screen').waitFor();
await audit('train-dark');
await shot('r2-46-dark-week');
await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await shot('r2-47-dark-history');
await click('tab-settings');
await T('settings-screen').waitFor();
await toTop('settings-screen');
await click('theme-light');

// ---------- Delete the history with confirmation ----------
await T('history-clear').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
await click('history-clear');
await T('history-clear-confirm').waitFor();
await click('history-clear-yes');
await page.waitForTimeout(260);
st = await state();
expect(st.sessions.length === 0, 'confirmed history delete removes all sessions');
expect(st.xp === 260 && st.planLevel === 1 && st.photos.length === 2 && st.routines.length === 1, 'history delete keeps XP, level, photos and routines');
expect(await T('history-clear').count() === 0, 'history delete button hides when there is no history');
await click('tab-progress');
await T('progress-screen').waitFor();
await T('history-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(220);
expect((await text('history-card')).includes('Noch keine Einheiten'), 'history shows the empty state after deleting');
expect((await text('xp-value')) === '260 XP', 'XP stays after deleting the history');
await shot('r2-48-history-empty');
await page.reload({ waitUntil: 'networkidle' });
st = await state();
expect(st.sessions.length === 0 && st.xp === 260, 'cleared history stays cleared after reload');

// ---------- Summary ----------
console.log('\\nlocalStorage keys:', await page.evaluate(() => Object.keys(localStorage)));
if (tapIssues.length) console.log('TAP TARGET ISSUES:', JSON.stringify(tapIssues, null, 1));
if (overflowIssues.length) console.log('HORIZONTAL OVERFLOW:', JSON.stringify(overflowIssues, null, 1));
console.log('console errors/warnings:', JSON.stringify(errors, null, 1));
expect(existsSync(PHOTO_A) && existsSync(PHOTO_B) && existsSync(PHOTO_C), 'sample photos exist');
expect(errors.length === 0, 'console is free of errors and warnings');
expect(tapIssues.length === 0, 'all visible tap targets are at least 48 px in both directions');
expect(overflowIssues.length === 0, 'no horizontal overflow at 390 px');
console.log('\\nE2E R2 PASSED');
await browser.close();
