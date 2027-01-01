// Round 1 click test at 390 x 844. Start the app first: npm run serve
// Run: npm run e2e   (needs `npx playwright install chromium` once)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:3000/';
const SHOTS = process.env.SHOTS || fileURLToPath(new URL('../screenshots', import.meta.url));
const PHOTO = '/tmp/zerotobar-e2e-photo.jpg';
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
  // Round 2 added a 300 ms lock against double taps on "Satz erledigt", so taps need a short pause.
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
const text = async (id) => (await T(id).innerText()).replace(/\s+/g, ' ').trim();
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
    const els = document.querySelectorAll('[role="button"], [role="tab"], [role="radio"], [role="imagebutton"], input');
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

// ---------- Onboarding ----------
await page.goto(BASE, { waitUntil: 'networkidle' });
await T('ob-next').waitFor();
await audit('onboarding-welcome');
await shot('r1-01-onboarding');

await click('ob-next'); // weight
await fill('ob-weight-input', '92');
await audit('onboarding-weight');
await click('ob-next'); // height
await fill('ob-height-input', '180');
await click('ob-next'); // goal
await click('ob-goal-lose');
await audit('onboarding-goal');
await shot('r1-02-onboarding-goal');
await click('ob-next'); // experience
await click('ob-exp-new');
await click('ob-next'); // place
await click('ob-place-home');
await click('ob-next'); // days
await click('ob-days-3');
await audit('onboarding-days');
await click('ob-next'); // target
expect((await T('ob-target-input').inputValue()) === '87', 'target defaults to start minus 5 kg (87)');
await fill('ob-target-input', '86');
await audit('onboarding-target');
await click('ob-next'); // finish

// ---------- Pre-phase intro ----------
await T('preintro-continue').waitFor();
expect((await page.locator('body').innerText()).includes('Warum eine Vorstufe?'), 'pre-phase intro appears after onboarding with a weight goal');
await audit('prephase-intro');
await shot('r1-03-prephase-intro');
await click('preintro-continue');

// ---------- Plan with pre-phase ----------
await T('prephase-card').waitFor();
expect((await page.locator('body').innerText()).includes('Deine Vorstufe'), 'plan starts with the pre-phase card');
await audit('plan-prephase-top');
await shot('r1-04-prephase');

// Weekly weigh-in
await fill('weighin-input', '91.5');
await click('weighin-save');
await page.waitForTimeout(300);
await shot('r1-05-prephase-weighin');
let st = await state();
expect(st.weighIns.length === 1 && st.weighIns[0].kg === 91.5, 'weigh-in stored locally (91.5 kg)');
expect(st.profile.weightKg === 91.5, 'profile weight follows the latest weigh-in');
expect((await text('weight-panel')).includes('Diese Woche eingetragen.'), 'weigh-in marked as done for this week');
await fill('weighin-input', '999');
await click('weighin-save');
expect((await text('weighin-error')).includes('30 und 300'), 'invalid weigh-in shows an inline error');
await fill('weighin-input', '');
st = await state();
expect(st.weighIns.length === 1, 'invalid weigh-in is not stored');

const preCard = await text('prephase-card');
expect(
  preCard.includes('Wand-Liegestütz') && preCard.includes('Stuhl-Dip') && preCard.includes('Schräges Rudern') && preCard.includes('Gehen') && preCard.includes('Passives Hängen'),
  'pre-phase card lists all six gentle exercises',
);
await T('plan-current').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
await shot('r1-06-plan');
await audit('plan-current');
const planCard = await text('plan-current');
expect(planCard.includes('Stufe 1 von 10') && planCard.includes('Erster Liegestütz'), 'current level card shows level 1');
expect(planCard.includes('Weiter, wenn') && planCard.includes('3 Sätze mit 8 sauberen Liegestützen'), 'move-on rule is shown');
expect(planCard.includes('Wand-Liegestütz') && planCard.includes('Knie-Liegestütz'), 'progressions are shown');
await T('plan-level-10').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
await shot('r1-07-plan-levels');
expect((await page.locator('body').innerText()).includes('Planche'), 'step plan reaches planche');
await audit('plan-levels');

// ---------- Session 1: ready-made full-body ----------
await click('tab-train');
await audit('train');
await shot('r1-08-train');
expect((await text('workout-card-full-body')).includes('7 Übungen · 3 Runden · etwa 25 Minuten'), 'ready-made session advertises 7 exercises, 3 rounds, ~25 minutes');
await click('session-start-full-body');
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Liegestütz', 'session starts with push-up');
expect((await text('session-set')).includes('Satz 1 von 3'), 'session shows set 1 of 3');
expect((await text('session-position')).includes('Übung 1 von 7'), 'session shows exercise 1 of 7');
await audit('session-active');
await click('session-plus'); // log 9 instead of 8 push-ups
expect((await text('session-value')) === '9', 'reps stepper works');
await shot('r1-09-session');
await click('session-next');
await T('session-rest').waitFor();
await page.waitForTimeout(1200);
const restText = await text('rest-timer');
expect(/^0:(2[5-9])$/.test(restText), `rest timer counts down automatically (${restText})`);
expect((await text('rest-next')) === 'Kniebeuge', 'rest screen shows the next exercise');
await audit('session-rest');
await shot('r1-10-rest-timer');
const restBefore = await text('rest-timer');
await page.waitForTimeout(1500);
const restAfter = await text('rest-timer');
expect(restBefore !== restAfter, `rest timer ticks (${restBefore} -> ${restAfter})`);
await click('session-skip');
await T('session-active').waitFor();
expect((await text('session-exercise')) === 'Kniebeuge', 'skip rest moves on to the next exercise');
for (let i = 0; i < 20; i++) {
  await click('session-next');
  if (i < 19) {
    await T('session-rest').waitFor();
    await click('session-skip');
  }
}
await T('session-summary').waitFor();
st = await state();
expect(st.xp === 260, 'XP after first session is 260 (21 sets x 10 + 50)');
expect(st.sessions.length === 1 && st.sessions[0].entries.length === 7, 'session logged with 7 exercises');
expect(st.levelSessions === 1 && st.planLevel === 1, 'one session counts toward the next level');
expect((await text('session-xp-gained')) === '+260 XP', 'summary shows +260 XP');
expect((await text('session-levelup')).includes('XP-Level 2 erreicht'), 'XP level-up celebration is shown');
expect((await text('session-record-pushup')).includes('9 Wdh.'), 'push-up record updated to 9 reps');
await audit('session-summary');
await shot('r1-11-session-done');
await click('session-done');
await T('train-screen').waitFor();

// ---------- Custom routine ----------
expect((await text('routines-empty')).length > 0, 'empty routine state is shown');
await click('routine-new');
await T('routine-name').waitFor();
await fill('routine-name', 'Abendroutine');
await click('routine-save');
expect((await text('routine-error')).length > 0, 'saving without exercises asks for at least one');
await click('routine-add');
await T('picker').waitFor();
await audit('picker');
await click('picker-item-pushup');
await click('routine-add');
await click('picker-item-squat');
await click('routine-add');
await click('picker-item-plank');
let ed = await text('routine-editor');
expect(ed.includes('Liegestütz') && ed.includes('Kniebeuge') && ed.includes('Unterarmstütz'), 'routine has three exercises');
await click('routine-up-2');
ed = await text('routine-editor');
expect(ed.indexOf('Unterarmstütz') < ed.indexOf('Kniebeuge'), 'reorder moves the plank above the squat');
await click('routine-swap-1');
await T('picker').waitFor();
await click('picker-item-glute-bridge');
ed = await text('routine-editor');
expect(!ed.includes('Unterarmstütz') && ed.includes('Gesäßbrücke'), 'swap replaces the exercise');
await T('routine-name').scrollIntoViewIfNeeded();
await shot('r1-12-routine-editor');
await click('routine-save');
await T('train-screen').waitFor();
st = await state();
expect(st.routines.length === 1 && st.routines[0].name === 'Abendroutine', 'custom routine saved');
expect(st.routines[0].items.map((i) => i.exerciseId).join(',') === 'pushup,glute-bridge,squat', 'routine order and swap persisted');
await shot('r1-13-train-routines');
const routineStartId = st.routines[0].id;

// ---------- Session 2 + 3: custom routine, level-up ----------
async function runCustom(shotName) {
  await click(`routine-start-${routineStartId}`);
  await T('session-active').waitFor();
  expect((await text('session-exercise')) === 'Liegestütz', 'custom routine starts with push-up');
  expect((await text('session-set')).includes('Satz 1 von 3'), 'custom routine uses 3 sets');
  if (shotName) {
    const lastLine = await page.locator('text=Letztes Mal').first().innerText();
    expect(lastLine.includes('9, 8, 8'), `last session numbers are shown next to the set (${lastLine})`);
    await shot(shotName);
  }
  for (let i = 0; i < 9; i++) {
    await click('session-next');
    if (i < 8) {
      await T('session-rest').waitFor();
      await click('session-skip');
    }
  }
  await T('session-summary').waitFor();
  await audit('session-summary-' + (shotName || 'again'));
  const gained = await text('session-xp-gained');
  const levelup = (await T('session-levelup').count()) ? await text('session-levelup') : '';
  return { gained, levelup };
}
let res = await runCustom('r1-14-session-last-time');
expect(res.gained === '+140 XP', 'custom routine awards 140 XP (9 sets x 10 + 50)');
expect(res.levelup.includes('XP-Level 3 erreicht') && !res.levelup.includes('Stufe'), 'second session reaches XP level 3 but does not unlock a step-plan level yet');
await click('session-done');
await T('train-screen').waitFor();
st = await state();
expect(st.xp === 400 && st.levelSessions === 2 && st.planLevel === 1, 'second session: 400 XP, 2 sessions at level 1');
res = await runCustom(null);
st = await state();
expect(st.xp === 540 && st.planLevel === 2 && st.levelSessions === 0, 'third session unlocks step-plan level 2 and reaches 540 XP');
expect(res.levelup.includes('Stufe 2 freigeschaltet') && !res.levelup.includes('XP-Level'), 'summary celebrates the unlocked step-plan level');
await shot('r1-15-session-levelup');
await click('session-done');
await T('train-screen').waitFor();

// ---------- Progress ----------
await click('tab-progress');
await T('progress-screen').waitFor();
expect((await text('xp-value')) === '540 XP', 'progress shows 540 XP');
await audit('progress-top');
await shot('r1-16-progress');
await T('records-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
const rec = await text('records-card');
expect(rec.includes('Bestleistungen') && rec.includes('Liegestütz') && rec.includes('Unterarmstütz') && rec.includes('Kniebeuge'), 'records list per exercise');
expect(rec.includes('9 Wdh.') && rec.includes('30 Sek.'), 'records show best values with units');
await audit('progress-records');
await shot('r1-17-records');
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
await shot('r1-18-weight-photos');

// Progress photo: build a sample JPEG, then upload through the file picker.
const tmp = await ctx.newPage();
await tmp.setContent('<body style="margin:0"><div style="width:600px;height:800px;background:linear-gradient(160deg,#cfd8c8,#5f7d63)"></div></body>');
writeFileSync(PHOTO, await tmp.screenshot({ type: 'jpeg', quality: 85 }));
await tmp.close();
const [chooser] = await Promise.all([page.waitForEvent('filechooser'), click('photo-add')]);
await chooser.setFiles(PHOTO);
await T('photo-0').waitFor();
st = await state();
expect(st.photos.length === 1 && st.photos[0].dataUrl.startsWith('data:image/jpeg'), 'photo stored locally as a downscaled JPEG');
await T('photos-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await shot('r1-19-photos');
await click('photo-0');
await T('photo-sheet').waitFor();
await shot('r1-20-photo-preview');
await click('photo-sheet-close');

// ---------- Settings ----------
await click('tab-settings');
await T('settings-screen').waitFor();
const profileText = await text('profile-card');
expect(
  profileText.includes('91,5 kg') && profileText.includes('180 cm') && profileText.includes('Abnehmen') && profileText.includes('86,0 kg') && profileText.includes('Zuhause') && profileText.includes('3 Tage pro Woche'),
  'settings shows the onboarding profile and target',
);
await audit('settings');
await shot('r1-21-settings');
await T('target-minus').scrollIntoViewIfNeeded();
await click('target-minus');
st = await state();
expect(st.profile.targetWeightKg === 85.5, 'target weight stepper updates and persists (85.5)');
await click('target-plus');
st = await state();
expect(st.profile.targetWeightKg === 86, 'target weight stepper goes back to 86');

const labelColor = (label) =>
  page.evaluate((wanted) => {
    const el = [...document.querySelectorAll('div')].find((d) => d.textContent === wanted && d.children.length === 0);
    return el ? getComputedStyle(el).color : null;
  }, label);
const labelFontSize = (wanted) =>
  page.evaluate((w) => {
    const el = [...document.querySelectorAll('div')].find((d) => d.textContent === w && d.children.length === 0);
    return el ? getComputedStyle(el).fontSize : null;
  }, wanted);

await click('lang-en');
await page.waitForTimeout(200);
expect((await page.locator('body').innerText()).includes('Your profile'), 'English UI switches immediately');
expect((await labelColor('Settings')) === 'rgb(23, 26, 24)', 'English label "Settings" is shown');
await toTop('settings-screen');
await audit('settings-en');
await shot('r1-22-english-settings');
await click('tab-plan');
await T('plan-screen').waitFor();
expect((await page.locator('body').innerText()).includes('Step plan'), 'plan is translated');
await T('plan-current').scrollIntoViewIfNeeded();
await shot('r1-23-english-plan');
await click('tab-progress');
await T('progress-screen').waitFor();
await shot('r1-24-english-progress');
await click('tab-settings');
await click('lang-de');
await page.waitForTimeout(200);
expect((await page.locator('body').innerText()).includes('Dein Profil'), 'back to German');

await click('scale-150');
const bigTitle = await labelFontSize('Einstellungen');
expect(bigTitle === '45px', `150 % text size scales headings to 45px (got ${bigTitle})`);
await toTop('settings-screen');
await audit('settings-150');
await shot('r1-25-settings-150');
await click('tab-plan');
await T('plan-screen').waitFor();
await audit('plan-150');
await shot('r1-26-plan-150');
await T('prephase-card').scrollIntoViewIfNeeded();
await shot('r1-27-prephase-150');
await audit('prephase-150');
await click('tab-settings');
await click('scale-100');

await click('theme-dark');
await T('settings-screen').waitFor();
const darkInk = await labelColor('Einstellungen');
expect(darkInk === 'rgb(236, 239, 234)', `dark theme applies ink colour (${darkInk})`);
await toTop('settings-screen');
await shot('r1-28-settings-dark');
await click('tab-plan');
await T('plan-screen').waitFor();
await T('plan-current').scrollIntoViewIfNeeded();
await audit('plan-dark');
await shot('r1-29-dark-plan');
await click('tab-progress');
await T('progress-screen').waitFor();
await shot('r1-30-dark-progress');
await click('tab-train');
await T('train-screen').waitFor();
await shot('r1-31-dark-train');
await click('tab-settings');
await click('theme-light');
const lightInk = await labelColor('Einstellungen');
expect(lightInk === 'rgb(23, 26, 24)', `light theme applies ink colour (${lightInk})`);
await click('tab-plan');
await T('plan-screen').waitFor();
await T('plan-current').scrollIntoViewIfNeeded();
await shot('r1-32-light-plan');

// ---------- Pre-phase target reached + finish ----------
await T('prephase-card').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await fill('weighin-input', '86');
await click('weighin-save');
await page.waitForTimeout(300);
await T('prephase-card').scrollIntoViewIfNeeded();
expect((await text('prephase-card')).includes('Du hast dein Zielgewicht erreicht'), 'reaching the target shows a calm completion note');
await shot('r1-33-prephase-reached');
await click('prephase-finish');
await page.waitForTimeout(250);
st = await state();
expect(st.prePhaseDone === true && st.profile.weightKg === 86, 'finishing the pre-phase is stored');
expect(!(await T('prephase-card').count()), 'pre-phase card is hidden after finishing');
expect((await page.locator('body').innerText()).includes('Vorstufe abgeschlossen'), 'plan notes the finished pre-phase');
await audit('plan-after-prephase');

// ---------- Reload: everything persists ----------
await page.reload({ waitUntil: 'networkidle' });
await T('plan-screen').waitFor();
st = await state();
expect(st.onboarded && st.sessions.length === 3 && st.xp === 540 && st.planLevel === 2, 'reload keeps profile, XP and plan level');
expect(st.weighIns.length === 1 && st.weighIns[0].kg === 86 && st.photos.length === 1 && st.routines.length === 1 && st.prePhaseDone, 'reload keeps weigh-ins, photo, routine and pre-phase state');
const planAfterReload = await text('plan-current');
expect(planAfterReload.includes('Stufe 2 von 10') && planAfterReload.includes('Hängen und Rudern'), 'plan shows level 2 after reload');
expect(planAfterReload.includes('Noch 3 Einheiten bis Stufe 3'), 'level progress resets after unlocking a level');
expect((await page.locator('body').innerText()).includes('Vorstufe abgeschlossen'), 'finished pre-phase stays closed after reload');
await T('plan-current').scrollIntoViewIfNeeded();
await shot('r1-34-reload-plan');
await click('tab-progress');
await T('progress-screen').waitFor();
expect((await text('xp-value')) === '540 XP', 'XP survives reload');
expect((await text('streak-value')) === '1 Tag', 'streak counts today');
await T('photos-card').scrollIntoViewIfNeeded();
await shot('r1-35-reload-progress');

// ---------- Summary ----------
console.log('\nlocalStorage keys:', await page.evaluate(() => Object.keys(localStorage)));
if (tapIssues.length) console.log('TAP TARGET ISSUES:', JSON.stringify(tapIssues, null, 1));
if (overflowIssues.length) console.log('HORIZONTAL OVERFLOW:', JSON.stringify(overflowIssues, null, 1));
console.log('console errors/warnings:', JSON.stringify(errors, null, 1));
expect(existsSync(PHOTO), 'sample photo exists');
expect(errors.length === 0, 'console is free of errors and warnings');
expect(tapIssues.length === 0, 'all visible tap targets are at least 48 px in both directions');
expect(overflowIssues.length === 0, 'no horizontal overflow at 390 px');
console.log('\nE2E PASSED');
await browser.close();
