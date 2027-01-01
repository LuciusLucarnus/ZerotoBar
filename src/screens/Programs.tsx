import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import {
  PROGRAMS,
  getWorkout,
  nextProgramDay,
  programDaysOfWeek,
  programDoneSessions,
  programToday,
  programTotalSessions,
  type Program,
} from '../content';
import { WEEKDAYS, WEEKDAYS_FULL } from '../i18n';
import { formatDateLong, formatDayShort, todayISO } from '../logic';
import type { ProgramProgress } from '../types';
import { Btn, BtnRow, Card, Kicker, ProgressBar, SectionTitle, Txt, useUI } from '../ui';

function useProgramTexts() {
  const { lang, t } = useUI();
  const workoutName = (id: string) => getWorkout(id)?.title[lang] ?? t('sessionFallbackName');
  return { lang, t, workoutName };
}

/** Status panel for the program the user is currently in. Shared by the list and the detail view. */
function ProgramStatusPanel({
  program,
  progress,
  onStartNext,
  onPause,
  onResume,
  onEnd,
  onRestart,
}: {
  program: Program;
  progress: ProgramProgress;
  onStartNext?: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onRestart: () => void;
}) {
  const { lang, t, workoutName } = useProgramTexts();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const info = programToday(program, progress, todayISO());
  const done = programDoneSessions(program, progress);
  const total = programTotalSessions(program);
  const next = nextProgramDay(program, progress);
  const statusLabel = info.status === 'completed' ? t('programCompleted') : info.status === 'paused' ? t('programPaused') : t('programRunning');

  return (
    <Card tone="accent" style={{ marginTop: 12 }} testID="program-status">
      <Kicker>{statusLabel}</Kicker>
      <Txt size={20} lh={26} weight="semibold" style={{ marginTop: 2 }}>
        {program.title[lang]}
      </Txt>
      <Txt size={14} lh={20} color="ink2" style={{ marginTop: 2 }} testID="program-status-week">
        {t('programWeekOf', { a: progress.week, b: program.weeks })}
      </Txt>
      <View style={{ marginTop: 12 }}>
        <ProgressBar
          value={total === 0 ? 0 : done / total}
          accessibilityLabel={t('programProgress', { done, total })}
        />
      </View>
      <Txt size={13} lh={18} color="ink2" style={{ marginTop: 6 }} testID="program-status-progress">
        {t('programProgress', { done, total })}
      </Txt>

      {info.status === 'completed' ? (
        <>
          <Txt size={15} lh={22} color="ink" style={{ marginTop: 12 }} testID="program-status-done">
            {t('programCompletedNote', { n: program.weeks })}
          </Txt>
          {progress.completedOn ? (
            <Txt size={13} lh={18} color="ink2" style={{ marginTop: 2 }} testID="program-status-date">
              {t('programDoneOn', { date: formatDateLong(progress.completedOn, lang) })}
            </Txt>
          ) : null}
          <BtnRow style={{ marginTop: 14 }}>
            <Btn label={t('programRestart')} compact onPress={onRestart} testID="program-restart" style={{ flexGrow: 1 }} />
            <Btn label={t('programEnd')} variant="secondary" compact onPress={() => setConfirmEnd(true)} testID="program-end" style={{ flexGrow: 1 }} />
          </BtnRow>
        </>
      ) : info.status === 'paused' ? (
        <>
          {next ? (
            <Txt size={15} lh={22} style={{ marginTop: 12 }} testID="program-status-next">
              {t('programUpNext', { name: workoutName(next.day.workoutId) })}
            </Txt>
          ) : null}
          <BtnRow style={{ marginTop: 14 }}>
            <Btn label={t('programResume')} compact onPress={onResume} testID="program-resume" style={{ flexGrow: 1 }} />
            <Btn label={t('programEnd')} variant="secondary" compact onPress={() => setConfirmEnd(true)} testID="program-end" style={{ flexGrow: 1 }} />
          </BtnRow>
        </>
      ) : (
        <>
          {info.status === 'due' && info.next ? (
            <Txt size={16} lh={23} weight="medium" style={{ marginTop: 12 }} testID="program-status-today">
              {t('programTodayDue', { name: workoutName(info.next.day.workoutId) })}
            </Txt>
          ) : info.next ? (
            <>
              <Txt size={15} lh={22} color="ink2" style={{ marginTop: 12 }} testID="program-status-rest">
                {t('programTodayRest')}
              </Txt>
              <Txt size={16} lh={23} weight="medium" style={{ marginTop: 2 }} testID="program-status-next">
                {t('programNextOn', {
                  day: WEEKDAYS_FULL[lang][info.next.day.day],
                  date: formatDayShort(info.next.date, lang),
                  name: workoutName(info.next.day.workoutId),
                })}
              </Txt>
            </>
          ) : null}
          {onStartNext ? (
            <Btn label={t('programNextStart')} onPress={onStartNext} testID="program-next-start" style={{ marginTop: 14 }} />
          ) : null}
          <BtnRow style={{ marginTop: 10 }}>
            <Btn label={t('programPause')} variant="secondary" compact onPress={onPause} testID="program-pause" style={{ flexGrow: 1 }} />
            <Btn label={t('programEnd')} variant="secondary" compact onPress={() => setConfirmEnd(true)} testID="program-end" style={{ flexGrow: 1 }} />
          </BtnRow>
        </>
      )}

      {confirmEnd ? (
        <Card tone="plain" style={{ marginTop: 12, padding: 14 }}>
          <Txt size={15} lh={23} weight="medium" testID="program-end-confirm">
            {t('programEndConfirm')}
          </Txt>
          <BtnRow style={{ marginTop: 12 }}>
            <Btn
              label={t('programEndYes')}
              variant="danger"
              compact
              onPress={() => {
                setConfirmEnd(false);
                onEnd();
              }}
              testID="program-end-yes"
            />
            <Btn label={t('cancel')} variant="secondary" compact onPress={() => setConfirmEnd(false)} testID="program-end-no" />
          </BtnRow>
        </Card>
      ) : null}
    </Card>
  );
}

function ProgramDetail({
  program,
  activeDef,
  progress,
  onBack,
  onStart,
  onPause,
  onResume,
  onEnd,
  onStartSession,
}: {
  program: Program;
  activeDef: Program | null;
  progress: ProgramProgress | null;
  onBack: () => void;
  onStart: (programId: string) => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onStartSession: (programId: string) => void;
}) {
  const { th, lang, t } = useUI();
  const workoutName = useProgramTexts().workoutName;
  const c = th.c;
  const isActive = !!progress && progress.programId === program.id && activeDef?.id === program.id;
  const otherRunning = !!progress && !progress.completed && !isActive;

  return (
    <View style={{ flex: 1 }} testID="program-detail">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
        <Btn label={t('back')} variant="quiet" compact onPress={onBack} testID="program-back" />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Kicker>{program.goal[lang]}</Kicker>
        <Txt size={30} lh={36} weight="bold" style={{ marginTop: 4 }}>
          {program.title[lang]}
        </Txt>
        <Txt size={15} lh={22} weight="medium" color="ink2" style={{ marginTop: 6 }} testID="program-detail-meta">
          {t('programMeta', { weeks: program.weeks, effort: program.effort[lang] })}
        </Txt>
        <Txt size={16} lh={24} style={{ marginTop: 10 }}>
          {program.description[lang]}
        </Txt>

        {isActive && progress ? (
          <ProgramStatusPanel
            program={program}
            progress={progress}
            onStartNext={() => onStartSession(program.id)}
            onPause={onPause}
            onResume={onResume}
            onEnd={onEnd}
            onRestart={() => onStart(program.id)}
          />
        ) : (
          <View style={{ marginTop: 18 }}>
            {otherRunning ? (
              <Txt size={14} lh={20} color="ink2" style={{ marginBottom: 8 }} testID="program-replace-note">
                {t('programReplaceNote')}
              </Txt>
            ) : null}
            <Btn label={t('programStart')} onPress={() => onStart(program.id)} testID={`program-start-${program.id}`} />
          </View>
        )}

        <SectionTitle style={{ marginTop: 26 }}>{t('programWeeksTitle')}</SectionTitle>
        <View testID="program-weeks" style={{ gap: 10 }}>
          {program.days.map((days, w) => {
            const isCurrent = isActive && progress!.week === w + 1;
            return (
              <Card key={w} style={{ padding: 16, borderColor: isCurrent ? c.accent : c.line, borderWidth: isCurrent ? 1.5 : 1 }} testID={`program-week-${w + 1}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <Txt size={17} lh={23} weight="semibold">
                    {t('programWeek', { n: w + 1 })}
                  </Txt>
                  {isCurrent ? (
                    <Txt size={13} lh={18} weight="semibold" color="accent">
                      {t('programRunning')}
                    </Txt>
                  ) : null}
                </View>
                <View style={{ marginTop: 8, gap: 6 }}>
                  {days.map((d, i) => (
                    <Txt key={`${w}-${i}`} size={15} lh={21} color="ink2" testID={`program-week-${w + 1}-day-${i}`}>
                      {t('programDayRow', { day: WEEKDAYS[lang][d.day], name: workoutName(d.workoutId) })}
                    </Txt>
                  ))}
                </View>
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

/** Program list with the three ready programs and, when active, the running program with all weeks. */
export function ProgramsView({
  activeDef,
  progress,
  onBack,
  onStart,
  onPause,
  onResume,
  onEnd,
  onStartSession,
}: {
  activeDef: Program | null;
  progress: ProgramProgress | null;
  onBack: () => void;
  onStart: (programId: string) => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onStartSession: (programId: string) => void;
}) {
  const { th } = useUI();
  const { lang, t, workoutName } = useProgramTexts();
  const [openId, setOpenId] = useState<string | null>(null);
  const activeProgress = activeDef && progress && progress.programId === activeDef.id ? progress : null;

  if (openId) {
    const program = PROGRAMS.find((p) => p.id === openId);
    if (program) {
      return (
        <ProgramDetail
          program={program}
          activeDef={activeDef}
          progress={progress}
          onBack={() => setOpenId(null)}
          onStart={onStart}
          onPause={onPause}
          onResume={onResume}
          onEnd={onEnd}
          onStartSession={onStartSession}
        />
      );
    }
  }

  return (
    <View style={{ flex: 1 }} testID="programs-screen">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8, minHeight: 60 }}>
        <Btn label={t('back')} variant="quiet" compact onPress={onBack} testID="programs-back" />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 36 }}>
        <Txt size={30} lh={36} weight="bold">
          {t('programsTitle')}
        </Txt>
        <Txt size={15} lh={22} color="ink2" style={{ marginTop: 4 }}>
          {t('programsSub')}
        </Txt>

        {activeDef && activeProgress ? (
          <View style={{ marginTop: 14 }} testID="program-active">
            <ProgramStatusPanel
              program={activeDef}
              progress={activeProgress}
              onStartNext={() => onStartSession(activeDef.id)}
              onPause={onPause}
              onResume={onResume}
              onEnd={onEnd}
              onRestart={() => onStart(activeDef.id)}
            />
            <View style={{ marginTop: 10 }}>
              <Btn label={t('programOpen')} variant="secondary" onPress={() => setOpenId(activeDef.id)} testID="program-active-open" />
            </View>
          </View>
        ) : null}

        {PROGRAMS.map((p) => {
          const isActive = !!activeProgress && activeProgress.programId === p.id;
          const status = isActive
            ? activeProgress!.completed
              ? t('programCompleted')
              : activeProgress!.paused
                ? t('programPaused')
                : t('programRunning')
            : null;
          const weekDays = programDaysOfWeek(p, 1);
          return (
            <Card key={p.id} style={{ marginTop: 14 }} testID={`program-card-${p.id}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <Kicker>{p.goal[lang]}</Kicker>
                {status ? (
                  <Txt size={13} lh={18} weight="semibold" color="accent" testID={`program-card-status-${p.id}`}>
                    {status}
                  </Txt>
                ) : null}
              </View>
              <Txt size={22} lh={28} weight="bold" style={{ marginTop: 4 }}>
                {p.title[lang]}
              </Txt>
              <Txt size={14} lh={20} weight="medium" color="ink2" style={{ marginTop: 6 }} testID={`program-meta-${p.id}`}>
                {t('programMeta', { weeks: p.weeks, effort: p.effort[lang] })}
              </Txt>
              <Txt size={15} lh={22} color="ink2" style={{ marginTop: 6 }} testID={`program-desc-${p.id}`}>
                {p.description[lang]}
              </Txt>
              <Txt size={13} lh={19} color="ink3" style={{ marginTop: 8 }}>
                {weekDays.map((d) => t('programDayRow', { day: WEEKDAYS[lang][d.day], name: workoutName(d.workoutId) })).join(' · ')}
              </Txt>
              <Pressable
                testID={`program-open-${p.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${p.title[lang]}, ${t('programOpen')}`}
                onPress={() => setOpenId(p.id)}
                style={({ pressed }) => ({
                  marginTop: 12,
                  minHeight: 48,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: th.c.surfaceAlt,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Txt size={16} lh={22} weight="semibold">
                  {t('programOpen')}
                </Txt>
              </Pressable>
            </Card>
          );
        })}
        <Txt size={13} lh={19} color="ink3" style={{ marginTop: 16 }} testID="programs-count">
          {PROGRAMS.length === 3 ? t('programsCountNote') : ''}
        </Txt>
      </ScrollView>
    </View>
  );
}
