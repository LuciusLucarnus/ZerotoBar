import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, useColorScheme, useWindowDimensions, View } from 'react-native';

import { Onboarding } from './src/screens/Onboarding';
import { PlanScreen } from './src/screens/Plan';
import { PrePhaseIntro } from './src/screens/PrePhaseIntro';
import { ProgressScreen } from './src/screens/Progress';
import { SessionScreen, type SessionSummary } from './src/screens/Session';
import { SettingsScreen } from './src/screens/Settings';
import { TrainScreen, routineTitle } from './src/screens/Train';
import {
  advanceProgram,
  getExercise,
  getProgram,
  hasExercise,
  nextProgramDay,
  pauseProgram,
  programDayRoutine,
  resumeProgram,
  startProgram,
} from './src/content';
import { clampLevel, levelsAfterSession } from './src/levels';
import {
  activeDays,
  applySession,
  buildSteps,
  lastValues,
  mergeEntries,
  prePhaseActive,
  prByExercise,
  round1,
  sessionXp,
  streakDays,
  todayISO,
  uid,
  upsertWeighIn,
  xpLevel,
} from './src/logic';
import { translate } from './src/i18n';
import { syncReminder } from './src/reminder';
import { clearRunningSession, loadRunningSession } from './src/sessionStore';
import { EMPTY_STATE, loadState, saveState } from './src/store';
import { MIN_TAP, makeTheme } from './src/theme';
import type { AppState, Profile, Routine, RunningSession, SessionLog, WeekEntry } from './src/types';
import { Txt, UIProvider, makeUI, useUI } from './src/ui';

type Tab = 'plan' | 'train' | 'progress' | 'settings';

function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const { th, t } = useUI();
  const c = th.c;
  const items: { id: Tab; label: string }[] = [
    { id: 'plan', label: t('tabPlan') },
    { id: 'train', label: t('tabTrain') },
    { id: 'progress', label: t('tabProgress') },
    { id: 'settings', label: t('tabSettings') },
  ];
  // Tab bar labels cap their scaling so four labels stay on one line at 150 % text size.
  const labelSize = Math.min(th.fs(13), 14);
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderColor: c.line,
        paddingHorizontal: 6,
        paddingTop: 6,
        paddingBottom: 8,
      }}
    >
      {items.map((it) => {
        const active = tab === it.id;
        return (
          <Pressable
            key={it.id}
            testID={`tab-${it.id}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={it.label}
            onPress={() => onChange(it.id)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: MIN_TAP + 8,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <View style={{ width: 18, height: 3, borderRadius: 2, backgroundColor: active ? c.accent : 'transparent' }} />
            <Txt
              size={13}
              lh={17}
              weight={active ? 'semibold' : 'medium'}
              color={active ? 'accent' : 'ink2'}
              style={{ fontSize: labelSize, lineHeight: Math.round(labelSize * 1.25), textAlign: 'center' }}
            >
              {it.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const TOAST_MS = 3600;

function Root({ ready }: { ready: boolean }) {
  const scheme = useColorScheme();
  const { width } = useWindowDimensions();
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState<Tab>('plan');
  const [session, setSession] = useState<Routine | null>(null);
  const [sessionInitial, setSessionInitial] = useState<RunningSession | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    let alive = true;
    void Promise.all([loadState(), loadRunningSession()]).then(([loaded, running]) => {
      if (!alive) return;
      hydrated.current = true;
      setState(loaded ?? EMPTY_STATE);
      if (loaded && loaded.onboarded && running) {
        // Resume the running session exactly where it stopped.
        setSession(running.routine);
        setSessionInitial(running);
      } else if (running) {
        void clearRunningSession();
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (state && hydrated.current) void saveState(state);
  }, [state]);

  // Keeps the daily reminder on the device in line with the settings. The web build does nothing here.
  const remEnabled = state?.reminder.enabled ?? false;
  const remHour = state?.reminder.hour ?? 18;
  const remMinute = state?.reminder.minute ?? 0;
  const remLang = state?.settings.lang ?? 'de';
  const onboarded = state?.onboarded ?? false;
  useEffect(() => {
    if (!onboarded) return;
    void syncReminder(remEnabled, remHour, remMinute, {
      title: translate(remLang, 'reminderNotifTitle'),
      body: translate(remLang, 'reminderNotifBody'),
    });
  }, [onboarded, remEnabled, remHour, remMinute, remLang]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const mode: 'light' | 'dark' = state
    ? state.settings.theme === 'system'
      ? scheme === 'dark'
        ? 'dark'
        : 'light'
      : state.settings.theme
    : scheme === 'dark'
      ? 'dark'
      : 'light';
  const scale = state?.settings.textScale ?? 1;
  const th = useMemo(() => makeTheme(mode, scale), [mode, scale]);
  const lang = state?.settings.lang ?? 'de';
  const ui = useMemo(() => makeUI(th, lang), [th, lang]);
  const records = useMemo(() => prByExercise(state?.sessions ?? []), [state?.sessions]);

  const update = useCallback((updater: (s: AppState) => AppState) => {
    setState((prev) => (prev ? updater(prev) : prev));
  }, []);

  const finishOnboarding = (profile: Profile) => {
    update((s) => ({
      ...s,
      onboarded: true,
      profile,
      prePhaseIntroSeen: profile.goal === 'keep',
      prePhaseDone: false,
      xp: 0,
      planLevel: 1,
      levelSessions: 0,
      sessions: [],
      weighIns: [],
      routines: [],
      weekPlan: [],
      photos: [],
      exerciseLevels: {},
      program: null,
      streakPauses: [],
      streakRestartOn: null,
      reminder: { enabled: false, hour: 18, minute: 0 },
    }));
    setTab('plan');
  };

  const onWeighIn = (kg: number) =>
    update((s) => ({
      ...s,
      weighIns: upsertWeighIn(s.weighIns, todayISO(), kg),
      profile: { ...s.profile, weightKg: round1(kg) },
    }));

  // Saves first. When storage is full (usually photos) the photo is not added and a toast explains why.
  const onAddPhoto = async (dataUrl: string) => {
    if (!state) return;
    const next: AppState = { ...state, photos: [...state.photos, { id: uid(), date: todayISO(), dataUrl }] };
    const ok = await saveState(next);
    if (!ok) {
      setToast(ui.t('photoError'));
      return;
    }
    setState(next);
  };

  const onDeletePhoto = (id: string) => update((s) => ({ ...s, photos: s.photos.filter((p) => p.id !== id) }));

  const onDeletePhotos = (ids: string[]) => update((s) => ({ ...s, photos: s.photos.filter((p) => !ids.includes(p.id)) }));

  const onSaveWeekPlan = (weekPlan: WeekEntry[]) => update((s) => ({ ...s, weekPlan }));

  const onClearHistory = () => update((s) => ({ ...s, sessions: [] }));

  const onStartProgram = (programId: string) => {
    const started = startProgram(programId, todayISO());
    if (started) update((s) => ({ ...s, program: started }));
  };

  const onPauseProgram = () => update((s) => (s.program ? { ...s, program: pauseProgram(s.program) } : s));

  const onResumeProgram = () => update((s) => (s.program ? { ...s, program: resumeProgram(s.program) } : s));

  const onEndProgram = () => update((s) => ({ ...s, program: null }));

  const onPauseToday = () => {
    const today = todayISO();
    update((s) => (s.streakPauses.includes(today) ? s : { ...s, streakPauses: [...s.streakPauses, today] }));
  };

  const onUnpauseToday = () => {
    const today = todayISO();
    update((s) => ({ ...s, streakPauses: s.streakPauses.filter((d) => d !== today) }));
  };

  const onRestartStreak = () => {
    update((s) => ({ ...s, streakRestartOn: todayISO() }));
    setToast(ui.t('streakRestartedToast'));
  };

  const onSetExerciseLevel = (exerciseId: string, level: number) =>
    update((s) => ({
      ...s,
      exerciseLevels: { ...s.exerciseLevels, [exerciseId]: clampLevel(level) },
    }));

  const startProgramNext = (programId: string) => {
    if (!state || !state.program) return;
    const def = getProgram(programId);
    if (!def || def.id !== state.program.programId) return;
    const next = nextProgramDay(def, state.program);
    if (!next) return;
    const routine = programDayRoutine(next.day);
    if (routine) startSession(routine);
  };

  const startSession = (routine: Routine) => {
    setSessionInitial(null);
    setSession(routine);
  };

  const exitSession = () => {
    void clearRunningSession();
    setSession(null);
    setSessionInitial(null);
  };

  const onReset = () => {
    void clearRunningSession();
    setSession(null);
    setSessionInitial(null);
    setTab('plan');
    setState({ ...EMPTY_STATE });
  };

  const currentName = session ? routineTitle(session, lang, ui.t('routineFallbackName')) : '';

  const finishSession = (routine: Routine, values: number[], durationSec: number): SessionSummary | null => {
    if (!state) return null;
    const steps = buildSteps(routine.items, routine.rounds);
    const entries = mergeEntries(steps, values);
    const setCount = steps.length;
    const today = todayISO();
    const before = prByExercise(state.sessions);
    const log: SessionLog = {
      id: uid(),
      date: today,
      routineId: routine.id,
      ...(routine.custom ? { routineName: routine.name.trim() || ui.t('routineFallbackName') } : {}),
      durationSec,
      xp: sessionXp(setCount),
      entries,
    };
    const applied = applySession({ xp: state.xp, planLevel: state.planLevel, levelSessions: state.levelSessions }, setCount);
    const sessions = [...state.sessions, log];
    const after = prByExercise(sessions);
    const exerciseLevels = levelsAfterSession(state.exerciseLevels, state.sessions, entries, (id) => (hasExercise(id) ? getExercise(id) : null));
    const programDef = state.program ? getProgram(state.program.programId) : null;
    const program = state.program ? (programDef ? advanceProgram(programDef, state.program, routine.id, today) : state.program) : null;
    const newRecords = entries.flatMap((e) => {
      const best = after[e.exerciseId];
      const prev = before[e.exerciseId];
      if (best && (!prev || best.value > prev.value)) {
        return [{ exerciseId: e.exerciseId, value: best.value, previous: prev ? prev.value : null }];
      }
      return [];
    });
    const next: AppState = {
      ...state,
      sessions,
      xp: applied.next.xp,
      planLevel: applied.next.planLevel,
      levelSessions: applied.next.levelSessions,
      exerciseLevels,
      program,
    };
    void clearRunningSession();
    setState(next);
    return {
      xpGained: applied.xpGained,
      totalXp: next.xp,
      xpLevelAfter: xpLevel(next.xp),
      planLevelAfter: next.planLevel,
      xpLeveledUp: applied.xpLeveledUp,
      planLeveledUp: applied.planLeveledUp,
      setCount,
      durationSec,
      newRecords,
      streak: streakDays(activeDays(sessions), today),
    };
  };

  if (!ready || state === null) {
    return <View style={{ flex: 1, backgroundColor: th.c.bg }} />;
  }

  const framed = width > 620;
  const showPreIntro = !state.prePhaseIntroSeen && prePhaseActive(state.profile, state.prePhaseDone);
  const activeProgram = state.program ? getProgram(state.program.programId) : null;

  let body: React.ReactNode;
  if (!state.onboarded) {
    body = <Onboarding onDone={finishOnboarding} />;
  } else if (showPreIntro) {
    body = <PrePhaseIntro profile={state.profile} onContinue={() => update((s) => ({ ...s, prePhaseIntroSeen: true }))} />;
  } else if (session) {
    body = (
      <SessionScreen
        key={session.id}
        routine={session}
        routineName={currentName}
        initial={sessionInitial}
        lastFor={(id) => lastValues(state.sessions, id)}
        bestFor={(id) => records[id]?.value ?? null}
        onFinish={(values, durationSec) =>
          finishSession(session, values, durationSec) ?? {
            xpGained: 0,
            totalXp: state.xp,
            xpLevelAfter: xpLevel(state.xp),
            planLevelAfter: state.planLevel,
            xpLeveledUp: false,
            planLeveledUp: false,
            setCount: 0,
            durationSec,
            newRecords: [],
            streak: 0,
          }
        }
        onExit={exitSession}
      />
    );
  } else {
    body = (
      <>
        <View style={{ flex: 1 }}>
          {tab === 'plan' ? (
            <PlanScreen
              state={state}
              program={activeProgram}
              onWeighIn={onWeighIn}
              onFinishPrePhase={() => update((s) => ({ ...s, prePhaseDone: true }))}
              onStartSession={startSession}
              onStartProgram={onStartProgram}
              onPauseProgram={onPauseProgram}
              onResumeProgram={onResumeProgram}
              onEndProgram={onEndProgram}
              onStartProgramSession={startProgramNext}
              onPauseToday={onPauseToday}
              onUnpauseToday={onUnpauseToday}
              onRestartStreak={onRestartStreak}
            />
          ) : null}
          {tab === 'train' ? (
            <TrainScreen
              routines={state.routines}
              weekPlan={state.weekPlan}
              sessions={state.sessions}
              exerciseLevels={state.exerciseLevels}
              onSaveRoutines={(routines) => update((s) => ({ ...s, routines }))}
              onSaveWeekPlan={onSaveWeekPlan}
              onSetExerciseLevel={onSetExerciseLevel}
              onStart={startSession}
            />
          ) : null}
          {tab === 'progress' ? (
            <ProgressScreen
              state={state}
              program={activeProgram}
              onWeighIn={onWeighIn}
              onAddPhoto={onAddPhoto}
              onDeletePhoto={onDeletePhoto}
              onDeletePhotos={onDeletePhotos}
              onRestartStreak={onRestartStreak}
            />
          ) : null}
          {tab === 'settings' ? (
            <SettingsScreen state={state} onChange={update} onReset={onReset} onClearHistory={onClearHistory} />
          ) : null}
        </View>
        <TabBar tab={tab} onChange={setTab} />
      </>
    );
  }

  return (
    <UIProvider value={ui}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: th.c.bg, alignItems: 'center' }}>
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 560,
            backgroundColor: th.c.bg,
            borderLeftWidth: framed ? 1 : 0,
            borderRightWidth: framed ? 1 : 0,
            borderColor: th.c.line,
          }}
        >
          {body}
          {toast ? (
            <View
              pointerEvents="none"
              style={{ position: 'absolute', left: 20, right: 20, bottom: session ? 96 : 96, alignItems: 'center' }}
            >
              <View
                testID="toast"
                accessibilityLiveRegion="polite"
                style={{ backgroundColor: th.c.ink, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 18, maxWidth: '100%' }}
              >
                <Txt size={15} lh={21} weight="medium" style={{ color: th.c.bg, textAlign: 'center' }}>
                  {toast}
                </Txt>
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </UIProvider>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
    Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
    Inter_700Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
  });
  return <Root ready={fontsLoaded || !!fontError} />;
}
