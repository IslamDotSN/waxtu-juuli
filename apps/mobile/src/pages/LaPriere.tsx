import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import ChallengeSheet from '@/components/ChallengeSheet';
import GraceSheet from '@/components/GraceSheet';
import MarkSheet from '@/components/MarkSheet';
import ReflectionSheet from '@/components/ReflectionSheet';
import TreasureCard from '@/components/TreasureCard';
import { colors, fonts } from '@/constants/theme';
import { FocusHomeCard } from '@/focus/entry';
import { formatDate } from '@/i18n';
import { track } from '@/lib/analytics';
import { addDays, dayKey, formatCountdown, formatTime } from '@/lib/dates';
import { eveningSummary } from '@/lib/evening';
import { wantsReflection } from '@/lib/habits';
import { plannedTime } from '@/lib/plannedTimes';
import { getPrayerWindows, nextPrayer, PrayerId, prayerDay, prayerName, PrayerWindow, windowState } from '@/lib/prayers';
import { computeStreaks, goalProgress, graceNotice, PrayerStatus } from '@/lib/streaks';
import { useFeatureFlags } from '@/lib/featureFlags';
import { useTreasureFeature } from '@/lib/useTreasureFeature';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';
import { useIsFocused, useRouter } from 'expo-router';

// On peut revenir jusqu'à une semaine en arrière pour corriger un oubli.
const MAX_PAST_DAYS = 7;

const STATUS_COLOR: Record<PrayerStatus, string> = {
  on_time: colors.green,
  late: colors.orange,
  missed: colors.red,
  excused: colors.muted,
};

const range = (w: PrayerWindow) => `${formatTime(w.start)} – ${formatTime(w.end)}`;

export default function LaPriere() {
  const insets = useSafeAreaInsets();
  const { place, log, settings, setStatus, setDayStatus, updateSettings } = usePrayer();
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const [marking, setMarking] = useState<PrayerId | null>(null);
  const [reflecting, setReflecting] = useState<{ prayer: PrayerId; afterwards: boolean } | null>(null);
  const [choosingChallenge, setChoosingChallenge] = useState(false);
  const router = useRouter();
  const focused = useIsFocused();
  const flags = useFeatureFlags();
  const { t } = useTranslation();
  const { collection: treasures } = useTreasureFeature();
  const treasuresOn = flags.treasures;

  const today = prayerDay(place, now);
  const day = addDays(today, offset);
  const key = dayKey(day);
  const dayStamp = day.toDateString();
  // Les heures ne changent qu'avec le jour ou la position : pas besoin de les recalculer chaque seconde.
  const windows = useMemo(() => getPrayerWindows(place, day), [place, dayStamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const dayLog = log[key] ?? {};
  const names = settings.names;
  const dayExcused = windows.every((w) => dayLog[w.id] === 'excused');

  // Le parcours de l'historique ne change qu'avec le journal ou le jour, pas à chaque seconde.
  const todayStamp = today.toDateString();
  const { streak, notice } = useMemo(
    () => ({ streak: computeStreaks(log, today).complete, notice: graceNotice(log, today) }),
    [log, todayStamp], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const goal = goalProgress(streak);
  // Un palier à fêter passe d'abord : iOS n'affiche pas deux fenêtres à la fois.
  const grace = notice && notice.day !== settings.graceSeen && goal.reached <= settings.celebratedGoal ? notice : null;

  const current = offset === 0 ? windows.find((w) => windowState(w, now) === 'open') : undefined;
  const next = nextPrayer(place, now);
  const markingWindow = windows.find((w) => w.id === marking);
  /** Coche la prière, puis propose le bilan si la personne suit son khushu ou la mosquée. */
  const female = settings.gender === 'f';

  const dayTitle = (dayOffset: number, shown: Date): string => {
    if (dayOffset === 0) return t('common.today');
    if (dayOffset === -1) return t('common.yesterday');
    return formatDate(shown, { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const mark = (id: PrayerId, s: PrayerStatus | null, afterwards: boolean, fromSheet: boolean) => {
    setStatus(key, id, s);
    if (s) track('Prayer Logged', { prayer: id, status: s, source: fromSheet ? 'sheet' : 'quick', past_day: offset < 0 });
    else track('Prayer Cleared', { prayer: id, past_day: offset < 0 });
    if ((s !== 'on_time' && s !== 'late') || !wantsReflection(settings.khushu, settings.mosque, id)) return;
    // iOS n'ouvre pas une feuille pendant qu'une autre se ferme : on attend la fin de l'animation.
    if (fromSheet) setTimeout(() => setReflecting({ prayer: id, afterwards }), 400);
    else setReflecting({ prayer: id, afterwards });
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Text style={styles.date}>
            {formatDate(now, { weekday: 'long', day: 'numeric', month: 'long' })}
          </Text>
          <View style={styles.cityRow}>
            <Ionicons name="location-outline" size={14} color={colors.nightMuted} />
            <Text style={styles.city}>{place.city ?? t('common.myLocation')}</Text>
          </View>
          <View style={styles.streakRow}>
            <Ionicons name="flame" size={40} color={colors.gold} />
            <View>
              <Text style={styles.streakValue}>
                {t('prayer.streak', { count: streak, unit: t('common.day', { count: streak }).replace(/^\d+\s/, '') })}
              </Text>
              <Text style={styles.streakSub}>{t('prayer.streakSub')}</Text>
            </View>
          </View>
          <View style={styles.goalTrack}>
            <View style={[styles.goalFill, { width: `${Math.round(goal.ratio * 100)}%` }]} />
          </View>
          <Text style={styles.goalText}>
            {goal.target - streak > 0
              ? t('prayer.goalLeft', { count: goal.target - streak, target: goal.target })
              : t('prayer.goalReached', { target: goal.target })}
          </Text>
        </View>

        {offset === 0 && treasuresOn ? (
          <TreasureCard
            validatedDays={treasures?.progress.validatedDays ?? 0}
            cycleDays={treasures?.progress.cycleDays ?? 3}
            unopened={treasures?.unopened.length ?? 0}
            onOpenCollection={() => router.push('/tresors')}
            onOpenGift={
              treasures?.unopened[0] ? () => router.push(`/cadeau/${treasures.unopened[0].giftId}`) : undefined
            }
          />
        ) : null}

        {offset === 0 ? (
          current ? (
            <CurrentCard
              window={current}
              name={prayerName(current.id, names)}
              planned={plannedTime(current, settings.plannedTimes).at}
              status={dayLog[current.id]}
              now={now}
              onPrayed={() => mark(current.id, 'on_time', false, false)}
            />
          ) : (
            <View style={styles.card}>
              <Text style={styles.cardLabel}>{t('prayer.nextPrayer')}</Text>
              <Text style={styles.cardName}>{prayerName(next.id, names)}</Text>
              <Text style={styles.cardSub}>{t('prayer.entryAt', { time: formatTime(next.start) })}</Text>
              <Text style={styles.remaining}>{t('prayer.inCountdown', { time: formatCountdown(next.start.getTime() - now.getTime()) })}</Text>
            </View>
          )
        ) : null}

        {offset === 0 ? <FocusHomeCard /> : null}

        {offset === 0 && now >= windows[4].start ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/soir', params: { day: key } })} style={styles.evening}>
            <Ionicons name="moon" size={20} color={colors.gold} />
            <Text style={styles.eveningText}>Ta journée : {eveningSummary(dayLog).done} sur 5</Text>
            <Text style={styles.eveningLink}>Voir le résumé</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.nightMuted} />
          </Pressable>
        ) : null}

        <View style={styles.dayNav}>
          <Pressable
            accessibilityLabel={t('prayer.prevDay')}
            disabled={offset <= -MAX_PAST_DAYS}
            onPress={() => {
              track('Past Day Viewed', { offset: offset - 1 });
              setOffset(offset - 1);
            }}
            style={styles.navBtn}>
            <Ionicons name="chevron-back" size={22} color={offset <= -MAX_PAST_DAYS ? colors.border : colors.text} />
          </Pressable>
          <Text style={styles.dayTitle}>{dayTitle(offset, day)}</Text>
          <Pressable
            accessibilityLabel={t('prayer.nextDay')}
            disabled={offset >= 0}
            onPress={() => setOffset(offset + 1)}
            style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={22} color={offset >= 0 ? colors.border : colors.text} />
          </Pressable>
        </View>

        <View style={styles.list}>
          {windows.map((w, i) => {
            const state = windowState(w, now);
            const status = dayLog[w.id];
            const planned = plannedTime(w, settings.plannedTimes).at;
            const sub = status
              ? t(`status.${status}`)
              : state === 'closed'
                ? t('prayer.notYetMarked')
                : t('prayer.plannedAt', { time: formatTime(planned) });
            return (
              <Pressable
                key={w.id}
                disabled={state === 'upcoming'}
                accessibilityRole="button"
                accessibilityHint={state === 'upcoming' ? t('prayer.notYetEntered') : t('prayer.sayIfPrayed')}
                onPress={() => {
                  track('Prayer Sheet Opened', { prayer: w.id, past_day: offset < 0 });
                  setMarking(w.id);
                }}
                style={[styles.row, i > 0 && styles.rowBorder, state === 'open' && styles.rowOpen]}>
                <StatusCircle status={status} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{prayerName(w.id, names)}</Text>
                  <Text style={[styles.rowSub, status && { color: STATUS_COLOR[status] }]}>{sub}</Text>
                </View>
                <Text style={styles.rowRange}>{range(w)}</Text>
              </Pressable>
            );
          })}
        </View>
        {female ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: dayExcused }}
            onPress={() => {
              if (dayExcused) {
                setDayStatus(key, null);
                track('Day Excuse Cleared', { past_day: offset < 0 });
              } else {
                setDayStatus(key, 'excused');
                track('Day Excused', { past_day: offset < 0 });
              }
            }}
            style={styles.excuseDay}>
            <Text style={styles.excuseDayText}>{dayExcused ? t('prayer.resumeNormalDay') : t('prayer.excuseDay')}</Text>
          </Pressable>
        ) : null}
        <Text style={styles.hint}>
          {dayExcused
            ? t('prayer.excusedHint')
            : t('prayer.tapHint')}
        </Text>
      </ScrollView>

      {markingWindow ? (
        <MarkSheet
          visible
          name={prayerName(markingWindow.id, names)}
          range={range(markingWindow)}
          isOpen={windowState(markingWindow, now) === 'open'}
          canExcuse={female}
          status={dayLog[markingWindow.id]}
          onSelect={(s) => {
            setMarking(null);
            mark(markingWindow.id, s, windowState(markingWindow, now) === 'closed', true);
          }}
          onClose={() => setMarking(null)}
        />
      ) : null}

      {reflecting ? (
        <ReflectionSheet
          day={key}
          prayer={reflecting.prayer}
          name={prayerName(reflecting.prayer, names)}
          afterwards={reflecting.afterwards}
          onClose={() => setReflecting(null)}
          onOpenChallenge={() => {
            setReflecting(null);
            setTimeout(() => setChoosingChallenge(true), 400);
          }}
        />
      ) : null}
      {grace && focused && !markingWindow && !reflecting && !choosingChallenge ? (
        <GraceSheet
          notice={grace}
          today={today}
          onClose={() => updateSettings({ graceSeen: grace.day })}
          onCaughtUp={(id) => {
            setStatus(grace.day, id, 'late');
            track('Grace Prayer Caught Up', { prayer: id });
            updateSettings({ graceSeen: grace.day });
          }}
          onComplete={() => {
            updateSettings({ graceSeen: grace.day });
            setOffset(-1);
          }}
        />
      ) : null}
      {choosingChallenge ? <ChallengeSheet today={today} onClose={() => setChoosingChallenge(false)} /> : null}
    </View>
  );
}

function StatusCircle({ status }: { status: PrayerStatus | undefined }) {
  if (!status) return <View style={[styles.circle, styles.circleEmpty]} />;
  const icon = status === 'missed' ? 'close' : status === 'late' ? 'time-outline' : status === 'excused' ? 'remove' : 'checkmark';
  return (
    <View style={[styles.circle, { backgroundColor: STATUS_COLOR[status] }]}>
      <Ionicons name={icon} size={18} color="#fff" />
    </View>
  );
}

type CurrentProps = {
  window: PrayerWindow;
  name: string;
  planned: Date;
  status: PrayerStatus | undefined;
  now: Date;
  onPrayed: () => void;
};

function CurrentCard({ window: w, name, planned, status, now, onPrayed }: CurrentProps) {
  const { t } = useTranslation();
  const total = w.end.getTime() - w.start.getTime();
  const progress = Math.min(1, Math.max(0, (now.getTime() - w.start.getTime()) / total));
  return (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{t('prayer.nowRange', { range: range(w) })}</Text>
      <Text style={styles.cardName}>{name}</Text>
      <Text style={styles.cardSub}>{t('prayer.plannedAt', { time: formatTime(planned) })}</Text>
      <Text style={styles.remaining}>{t('prayer.remaining', { time: formatCountdown(w.end.getTime() - now.getTime()) })}</Text>
      <View style={styles.track}>
        <View style={[styles.trackFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
      {status ? (
        <View style={styles.done}>
          <Ionicons
            name={status === 'excused' ? 'remove-circle' : status === 'late' ? 'time' : 'checkmark-circle'}
            size={20}
            color={STATUS_COLOR[status]}
          />
          <Text style={[styles.doneText, { color: STATUS_COLOR[status] }]}>{t(`status.${status}`)}</Text>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={onPrayed} style={styles.prayBtn}>
          <Text style={styles.prayText}>{t('prayer.prayed', { name })}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  header: { backgroundColor: colors.night, paddingHorizontal: 20, paddingBottom: 56 },
  date: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted, textTransform: 'capitalize' },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  city: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  streakValue: { fontFamily: fonts.title, fontSize: 30, color: '#fff' },
  streakSub: { fontFamily: fonts.body, fontSize: 14, color: colors.nightMuted },
  goalTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.18)', marginTop: 14 },
  goalFill: { height: 6, borderRadius: 3, backgroundColor: colors.gold },
  goalText: { fontFamily: fonts.body, fontSize: 14, color: colors.nightMuted, marginTop: 6 },
  card: {
    backgroundColor: colors.background,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  cardName: { fontFamily: fonts.title, fontSize: 32, color: colors.text, marginTop: 2 },
  cardSub: { fontFamily: fonts.body, fontSize: 15, color: colors.greenDark },
  remaining: { fontFamily: fonts.body, fontSize: 17, color: colors.text, marginTop: 10, fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.chip, marginTop: 8 },
  trackFill: { height: 8, borderRadius: 4, backgroundColor: colors.green },
  prayBtn: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  prayText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  doneText: { fontFamily: fonts.body, fontSize: 17 },
  evening: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.night,
  },
  eveningText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: '#fff' },
  eveningLink: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted },
  dayNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 8, marginTop: 16 },
  navBtn: { padding: 10 },
  dayTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.text, textTransform: 'capitalize' },
  list: { backgroundColor: colors.background, marginHorizontal: 16, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  rowBorder: { borderTopWidth: 1, borderColor: colors.border },
  rowOpen: { backgroundColor: colors.greenSoft },
  rowName: { fontFamily: fonts.body, fontSize: 18, color: colors.text },
  rowSub: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  rowRange: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, fontVariant: ['tabular-nums'] },
  circle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  circleEmpty: { borderWidth: 2, borderColor: colors.border },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 10 },
  excuseDay: { alignSelf: 'center', marginTop: 14, paddingVertical: 8, paddingHorizontal: 12 },
  excuseDayText: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
});
