import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { weekdayLetters } from '@/i18n';
import { track } from '@/lib/analytics';
import { mosqueReminders, pickReminder } from '@/lib/content';
import { dayKey } from '@/lib/dates';
import {
  countedPlaces,
  nextMosqueGoal,
  PrayPlace,
  weekCount,
  weekKeys,
  weeksAtGoal,
  WEEKS_TO_LEVEL_UP,
} from '@/lib/habits';
import { PRAYER_IDS, prayerDay, prayerName } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

import MosqueSheet from './MosqueSheet';

const CELL: Record<PrayPlace | 'none' | 'future', object> = {
  mosque: { backgroundColor: colors.night },
  group: { backgroundColor: '#9fd2b1' },
  alone: { backgroundColor: '#d5ddd8' },
  none: { borderWidth: 1, borderColor: colors.border },
  future: { borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
};

/** Onglet Mosquée de la régularité : l'objectif de la semaine et les paliers. */
export default function MosqueView({ header }: { header: ReactNode }) {
  const { t } = useTranslation();
  const { place, reflections, settings, updateSettings } = usePrayer();
  const now = useNow(60_000);
  const [editing, setEditing] = useState(false);
  const today = prayerDay(place, now);
  const female = settings.gender === 'f';
  const mosque = settings.mosque;

  if (!mosque.enabled) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
        {header}
        <View style={styles.card}>
          <Text style={styles.h2}>{female ? t('mosque.titleF') : t('mosque.titleM')}</Text>
          <Text style={styles.body}>{female ? t('mosque.bodyF') : t('mosque.bodyM')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              track('Mosque Settings Opened', { source: 'regularite' });
              setEditing(true);
            }}
            style={styles.primary}>
            <Text style={styles.primaryText}>{t('common.start')}</Text>
          </Pressable>
        </View>
        {editing ? <MosqueSheet onClose={() => setEditing(false)} /> : null}
      </ScrollView>
    );
  }

  const places = countedPlaces(settings.gender);
  const count = weekCount(reflections, today, places);
  const goal = mosque.weeklyGoal;
  const left = Math.max(0, goal - count);
  const streakWeeks = weeksAtGoal(reflections, today, goal, places);
  const next = nextMosqueGoal(goal);
  const canLevelUp = streakWeeks >= WEEKS_TO_LEVEL_UP && next !== null;
  const todayKey = dayKey(today);
  const keys = weekKeys(today);
  const fadjr = weekCount(reflections, today, places, ['fadjr']);
  const guewe = weekCount(reflections, today, places, ['guewe']);
  const reminder = pickReminder(mosqueReminders(settings.gender), keys[0]);
  const what = female ? t('reflection.inGroup') : t('reflection.atMosque');
  const weekdays = weekdayLetters();

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
      {header}

      <View style={[styles.card, styles.hero]}>
        <Text style={styles.heroLabel}>{t('mosque.thisWeek')}</Text>
        <View style={styles.heroRow}>
          <Text style={styles.heroValue}>
            {count} / {goal}
          </Text>
          <Text style={styles.heroText}>{t('mosque.prayersWhere', { where: what })}</Text>
        </View>
        <View style={styles.heroTrack}>
          <View style={[styles.heroFill, { width: `${Math.min(1, count / goal) * 100}%` }]} />
        </View>
        <Text style={styles.heroLabel}>
          {left > 0 ? t('mosque.left', { count: left }) : t('mosque.goalReached')}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.h2}>{t('mosque.yourWeek')}</Text>
        <View style={styles.week}>
          {keys.map((k, i) => (
            <View key={k} style={styles.weekDay}>
              <Text style={[styles.small, k === todayKey && { color: colors.greenDark }]}>{weekdays[i]}</Text>
              {PRAYER_IDS.map((id) => {
                const p = reflections[k]?.[id]?.place;
                const kind = p ?? (k > todayKey ? 'future' : 'none');
                return <View key={id} style={[styles.cell, CELL[kind]]} />;
              })}
            </View>
          ))}
        </View>
        <View style={styles.legend}>
          <Legend style={CELL.mosque} label={t('mosque.legendMosque')} />
          <Legend style={CELL.group} label={t('mosque.legendGroup')} />
          <Legend style={CELL.alone} label={female ? t('reflection.aloneF') : t('reflection.aloneM')} />
        </View>
      </View>

      <View style={[styles.card, styles.palier]}>
        <View style={styles.dots}>
          {Array.from({ length: WEEKS_TO_LEVEL_UP }, (_, i) => (
            <View key={i} style={[styles.dot, i < streakWeeks && styles.dotOn]} />
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.body}>
            {canLevelUp
              ? t('mosque.levelReady', { count: streakWeeks, next })
              : next
                ? t('mosque.levelProgress', { count: streakWeeks, total: WEEKS_TO_LEVEL_UP, next })
                : t('mosque.allPrayers')}
          </Text>
          {canLevelUp ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                track('Mosque Goal Raised', { weekly_goal: next! });
                updateSettings({ mosque: { ...mosque, weeklyGoal: next! } });
              }}
              style={styles.levelUp}>
              <Text style={styles.primaryText}>{t('mosque.raise', { count: next })}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.pair}>
        <View style={[styles.tile, { backgroundColor: colors.night }]}>
          <Text style={[styles.small, { color: colors.nightMuted }]}>{prayerName('fadjr', settings.names)} {what}</Text>
          <Text style={[styles.tileValue, { color: '#fff' }]}>{t('mosque.times', { count: fadjr })}</Text>
        </View>
        <View style={styles.tile}>
          <Text style={styles.small}>{prayerName('guewe', settings.names)} {what}</Text>
          <Text style={styles.tileValue}>{t('mosque.times', { count: guewe })}</Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.orangeSoft }]}>
        <Text style={styles.body}>« {reminder.text} »</Text>
        <Text style={[styles.small, { marginTop: 6 }]}>{reminder.source}</Text>
      </View>

      <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={[styles.card, styles.mosqueRow]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h2}>{mosque.name.trim() || t('mosque.myMosque')}</Text>
          <Text style={styles.small}>
            {t('mosque.travel', { count: mosque.travelMinutes })} ·{' '}
            {mosque.alertPrayers.length ? t('mosque.alerts', { count: mosque.alertPrayers.length }) : t('mosque.noAlert')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      {editing ? <MosqueSheet onClose={() => setEditing(false)} /> : null}
    </ScrollView>
  );
}

function Legend({ style, label }: { style: object; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, style]} />
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  card: { backgroundColor: colors.background, borderRadius: 18, padding: 16, marginHorizontal: 16, marginTop: 12 },
  h2: { fontFamily: fonts.body, fontSize: 18, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  hero: { backgroundColor: colors.night, gap: 8 },
  heroLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.nightMuted },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  heroValue: { fontFamily: fonts.title, fontSize: 40, color: '#fff' },
  heroText: { fontFamily: fonts.body, fontSize: 17, color: '#fff' },
  heroTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.18)' },
  heroFill: { height: 8, borderRadius: 4, backgroundColor: colors.gold },
  week: { flexDirection: 'row', marginTop: 12 },
  weekDay: { flex: 1, alignItems: 'center', gap: 5 },
  cell: { width: 30, height: 14, borderRadius: 4 },
  legend: { flexDirection: 'row', gap: 14, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 10, borderRadius: 3 },
  palier: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.orange },
  dotOn: { backgroundColor: colors.orange },
  levelUp: { backgroundColor: colors.greenDark, borderRadius: 12, paddingVertical: 10, alignItems: 'center', marginTop: 10 },
  pair: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginTop: 12 },
  tile: { flex: 1, backgroundColor: colors.background, borderRadius: 18, padding: 16 },
  tileValue: { fontFamily: fonts.title, fontSize: 28, color: colors.text, marginTop: 4 },
  mosqueRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primary: { backgroundColor: colors.greenDark, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  primaryText: { fontFamily: fonts.body, fontSize: 17, color: '#fff' },
});
