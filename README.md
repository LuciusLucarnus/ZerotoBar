# ZeroToBar

Free calisthenics app: from complete beginner to advanced moves like planche, handstand and front lever. No subscription, no ads.

## What makes it different
- **Pre-phase first.** You set a weight goal. The app starts with gentle training that works at your current weight, plus weekly weigh-ins. Underweight users can set a gain goal instead.
- **Then a step plan.** Level by level from the first push-up to the hard skills. Each exercise has progressions, so you always know what comes next.
- **Real workouts.** Six ready-made sessions, each with a short purpose: full body, push and arms, pull and back, legs and core, skills for handstand, planche and front lever, and a short 12-minute session. Own routines take any exercise, rounds and rest time.
- **A weekly plan.** Choose your training days, see the current week, which session is due and whether it is done. A missed day is only marked.
- **Progress you can see.** XP and levels from training, personal records per exercise, a rest timer, your last numbers next to each set, a streak calendar, session history, body weight and progress photos that you can compare side by side.

## Principles
- Free forever, everything offline on the device.
- Calm design, light and dark, German and English, large tap targets.
- Built with Expo and TypeScript.

## Run

```sh
npm install
npm run web          # Expo dev server (web)
npm run verify       # typecheck, lint, logic check, web export into dist/
npm run serve        # serve dist/ on http://localhost:3000 (PORT to change)
npm run e2e:r5       # click test of round 5 against a running server (needs Playwright)
```

`package-lock.json` is not in the repository. `npm install` creates it.

The four icon files in `assets/` (`icon.png`, `android-icon-foreground.png`, `android-icon-background.png`, `splash-icon.png`) are downsized 128x128 copies with a reduced palette. The full-size originals stay local; replace the copies before a store build.

Data stays in local storage on the device. To reset it, use "Alle Daten löschen" in the settings. The session history can be deleted on its own, photos are deleted one by one, both with a confirmation. A running session is stored in `zerotobar.session.v1` and resumes after a reload, including a running rest. Photos are stored as JPEG data URLs with a longest edge of 1080 px and quality 0.7. When all photos together reach 2 MB (the browser storage holds about 5 MB in total), the progress screen lists the oldest photos with buttons to delete them one by one or in bulk. The optional daily reminder is scheduled on the device with expo-notifications and is off by default. The web build sends nothing and shows a note.

## Status
Round 1: web app with onboarding, pre-phase, 10-level step plan, ready-made full-body session with live timer, XP, records, streak calendar, routines, progress photos, German and English, light and dark, 100 % and 150 % text size.

Round 2: six ready-made sessions with purpose and level range, weekly plan, session history with details and safe delete, own routines with drag reorder plus custom rounds and rest, device photo picker through expo-image-picker with web fallback, photo comparison, delete confirmations and a save-failure toast.

Round 3: running sessions survive a reload in their own storage key (set, rest with the correct remaining time, start time), photos are larger (1080 px) but smaller in bytes and have a storage limit safety net with delete for the oldest photos, history pages of 20 entries with period and exercise filters plus a summary, and a personal bests screen with the best session by volume, the record date per exercise and a bar chart of the last 10 sessions per exercise. A new record shows up live during a session.

Round 4: three guided programs over several weeks (Start von Null, 8 Wochen Grundkraft, Spider-Man-Physique) with fixed training days, current week and next day, pause, resume, end and a completion state. The start screen shows the running program and what is due today. Every exercise has ten levels with a clear criterion and what is still missing, and the level can be set manually. Three hold exercises (Wandsitz, Seitstütz, Superman-Halten) use a timer with start and pause; the held time counts as a set and appears in history and personal bests. Short muscle guides (chest, back, shoulders, arms, core, legs) link to the matching exercises. The storage schema is version 2; version 1 saves load without data loss.

Round 5: daily habit. A day counts for the streak when a session is finished or the day is marked as a pause. The streak card shows the current and longest series and a band of the last 28 days, with a calm "Serie neu starten" when it ended. The start screen opens with today's task: the next due session with an estimated time and a start button, or the rest day with the next session. A weekly review page sums up the week with finished sessions, exercises with a level-up, the streak history as simple bars and one summary sentence. Settings hold an optional daily reminder (time, on or off, off by default) through expo-notifications; on the web a note explains that it applies only in the app on the device. Storage schema is version 3; version 1 and 2 saves load without data loss.
