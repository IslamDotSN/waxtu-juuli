import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { challengeById } from '@/lib/content';
import { addDays, fromDayKey } from '@/lib/dates';
import {
  formatAverage,
  KhushuPhase,
  isScore,
  khushuAverage,
  lastDays,
  overall,
  PHASES,
  reflectionStreak,
  weakestPhase,
} from '@/lib/habits';
import { PRAYER_IDS, prayerDay, prayerName } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

import ChallengeSheet from './ChallengeSheet';
import { phaseLabel } from './ReflectionSheet';

const CHALLENGE_DAYS = 7;

const AT_PHASE: Record<KhushuPhase, string> = { start: 'reflection.atStart', middle: 'reflection.atMiddle', end: 'reflection.atEnd' };

/** Onglet Khushu de la régularité : la prière type, chaque prière, et le défi de la semaine. */
export default function KhushuView({ header }: { header: ReactNode }) {
  const { t } = useTranslation();
  const { place, reflections, settings, updateSettings } = usePrayer();
  const now = useNow(60_000);
  const [choosing, setChoosing] = useState(false);
  const today = prayerDay(place, now);

  if (!settings.khushu.enabled) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
        {header}
        <View style={styles.card}>
          <Text style={styles.h2}>{t('khushu.enableTitle')}</Text>
          <Text style={styles.body}>{t('khushu.enableBody')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              track('Khushu Tracking Enabled', { source: 'regularite' });
              updateSettings({ khushu: { ...settings.khushu, enabled: true } });
            }}
            style={styles.primary}>
            <Text style={styles.primaryText}>{t('khushu.enableCta')}</Text>
          </Pressable>
          <Text style={styles.small}>{t('khushu.enableHint')}</Text>
        </View>
      </ScrollView>
    );
  }

  const week = lastDays(today, 7);
  const previous = lastDays(addDays(today, -7), 7);
  const thisWeek = khushuAverage(reflections, week);
  const lastWeek = khushuAverage(reflections, previous);
  const month = lastDays(today, 30);
  const streak = reflectionStreak(reflections, today);
  const notedThisWeek = week.reduce(
    (n, k) => n + Object.values(reflections[k] ?? {}).filter((r) => isScore(r?.khushu)).length,
    0,
  );

  const perPrayer = PRAYER_IDS.map((id) => ({ id, avg: khushuAverage(reflections, month, id) })).filter((p) => p.avg);
  const best = perPrayer.reduce<(typeof perPrayer)[number] | null>(
    (a, b) => (!a || overall(b.avg!) > overall(a.avg!) ? b : a),
    null,
  );

  const challenge = settings.challenge ? challengeById(settings.challenge.id) : undefined;
  const start = settings.challenge ? fromDayKey(settings.challenge.start) : null;
  const elapsed = start ? Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1 : 0;
  const during = start ? khushuAverage(reflections, lastDays(today, Math.min(elapsed, CHALLENGE_DAYS))) : null;
  const before = start ? khushuAverage(reflections, lastDays(addDays(start, -1), 7)) : null;

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
      {header}

      <View style={[styles.card, styles.row]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.big}>{streak}</Text>
          <Text style={styles.small}>{streak > 1 ? t('khushu.streakMany') : t('khushu.streakOne')}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.big}>{notedThisWeek}</Text>
          <Text style={styles.small}>{notedThisWeek > 1 ? t('khushu.notedMany') : t('khushu.notedOne')}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.h2}>{t('khushu.typical')}</Text>
          <Text style={styles.small}>{t('khushu.average7')}</Text>
        </View>
        {thisWeek ? (
          <>
            <View style={styles.phases}>
              {PHASES.map((p) => {
                const weak = weakestPhase(thisWeek) === p;
                return (
                  <View key={p} style={styles.phaseCol}>
                    <View style={styles.barBox}>
                      <View
                        style={[styles.bar, { height: `${(thisWeek[p] / 5) * 100}%` }, weak && { backgroundColor: colors.orange }]}
                      />
                    </View>
                    <Text style={styles.phaseValue}>{formatAverage(thisWeek[p])}</Text>
                    <Text style={styles.phaseLabel}>{phaseLabel(p, t)}</Text>
                    {lastWeek ? <Text style={styles.small}>{t('khushu.before', { value: formatAverage(lastWeek[p]) })}</Text> : null}
                  </View>
                );
              })}
            </View>
            <Text style={styles.body}>
              {t('khushu.weakest', { phase: t(AT_PHASE[weakestPhase(thisWeek)]) })}
            </Text>
          </>
        ) : (
          <Text style={styles.body}>{t('khushu.firstReview')}</Text>
        )}
      </View>

      {perPrayer.length ? (
        <View style={styles.card}>
          <Text style={styles.h2}>{t('khushu.byPrayer')}</Text>
          <Text style={styles.small}>{t('khushu.last30')}</Text>
          <View style={{ gap: 10, marginTop: 10 }}>
            {perPrayer.map(({ id, avg }) => (
              <View key={id} style={styles.prayerRow}>
                <Text style={styles.prayerName}>{prayerName(id, settings.names)}</Text>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${(overall(avg!) / 5) * 100}%` },
                      best?.id !== id && { backgroundColor: colors.green, opacity: 0.55 },
                    ]}
                  />
                </View>
                <Text style={styles.prayerValue}>{formatAverage(overall(avg!))}</Text>
              </View>
            ))}
          </View>
          {best && perPrayer.length > 1 ? (
            <Text style={[styles.small, { marginTop: 10 }]}>
              {t('khushu.mostPresent', { name: prayerName(best.id, settings.names) })}
            </Text>
          ) : null}
        </View>
      ) : null}

      <Pressable accessibilityRole="button" onPress={() => setChoosing(true)} style={styles.card}>
        {challenge && start ? (
          <>
            <View style={styles.titleRow}>
              <Text style={styles.label}>
                {elapsed > CHALLENGE_DAYS ? t('khushu.challengeDone') : t('khushu.challengeDay', { day: elapsed, total: CHALLENGE_DAYS })}
              </Text>
              <Text style={styles.label}>{t('common.change')}</Text>
            </View>
            <Text style={styles.challenge}>{challenge.title}</Text>
            <View style={styles.days}>
              {Array.from({ length: CHALLENGE_DAYS }, (_, i) => (
                <View key={i} style={[styles.day, i < elapsed && styles.dayOn]} />
              ))}
            </View>
            {before && during ? (
              <Text style={styles.small}>
                {t('khushu.challengeProgress', { before: formatAverage(before.middle), during: formatAverage(during.middle) })}
              </Text>
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.h2}>{t('khushu.challengeTitle')}</Text>
            <Text style={styles.body}>{t('khushu.challengeBody')}</Text>
            <Text style={[styles.label, { marginTop: 8 }]}>{t('khushu.choose')}</Text>
          </>
        )}
      </Pressable>

      <Text style={styles.note}>{t('khushu.privacy')}</Text>
      {choosing ? <ChallengeSheet today={today} onClose={() => setChoosing(false)} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  card: { backgroundColor: colors.background, borderRadius: 18, padding: 16, marginHorizontal: 16, marginTop: 12 },
  row: { flexDirection: 'row', gap: 12 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  h2: { fontFamily: fonts.body, fontSize: 18, color: colors.text },
  big: { fontFamily: fonts.title, fontSize: 34, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text, marginTop: 8 },
  small: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  label: { fontFamily: fonts.body, fontSize: 14, color: colors.greenDark },
  phases: { flexDirection: 'row', marginTop: 12 },
  phaseCol: { flex: 1, alignItems: 'center', gap: 2 },
  barBox: { width: 36, height: 90, borderRadius: 8, backgroundColor: colors.chip, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: colors.greenDark },
  phaseValue: { fontFamily: fonts.title, fontSize: 20, color: colors.text, marginTop: 6 },
  phaseLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.text },
  prayerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prayerName: { width: 88, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.chip, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.greenDark },
  prayerValue: { width: 30, textAlign: 'right', fontFamily: fonts.body, fontSize: 15, color: colors.text },
  challenge: { fontFamily: fonts.body, fontSize: 19, color: colors.text, marginTop: 6 },
  days: { flexDirection: 'row', gap: 6, marginVertical: 10 },
  day: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.chip },
  dayOn: { backgroundColor: colors.greenDark },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 14, marginBottom: 8 },
  primaryText: { fontFamily: fonts.body, fontSize: 17, color: '#fff' },
  note: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', padding: 16 },
});
