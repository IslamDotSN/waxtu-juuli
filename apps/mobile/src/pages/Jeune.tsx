import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import FastCalendar from '@/components/FastCalendar';
import FastPlanSheet from '@/components/FastPlanSheet';
import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { dayKey } from '@/lib/dates';
import { FastLog, FastPlan, fastingStreak, fastedCount, isPlanned, noon, planSummary } from '@/lib/fasting';
import { useFeatureFlags } from '@/lib/featureFlags';
import { loadJSON, saveJSON } from '@/state/storage';
import { useNow } from '@/state/useNow';
import { FAST_PLAN_KEY as PLAN_KEY, refreshWidgets } from '@/state/widgets';

const LOG_KEY = 'fasting-log';

/** Jeûne hors Ramadan : calendrier, série, et plan configurable. */
export default function Jeune() {
  const flags = useFeatureFlags();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const now = useNow(60_000);
  const today = noon(now);
  const todayKey = dayKey(today);
  const [log, setLog] = useState<FastLog>({});
  const [plan, setPlan] = useState<FastPlan | null>(null);
  const [ready, setReady] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    Promise.all([loadJSON<FastLog>(LOG_KEY, {}), loadJSON<FastPlan | null>(PLAN_KEY, null)]).then(([savedLog, savedPlan]) => {
      setLog(savedLog);
      setPlan(savedPlan);
      setReady(true);
    });
  }, []);

  if (!flags.ready) return null;
  if (!flags.fastingTracker) return <Redirect href="/" />;
  if (!ready) return <View style={styles.page} />;

  const planned = (date: Date) => isPlanned(plan, date);
  const streak = fastingStreak(log, today, plan ? planned : null);
  const month = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1, 12);
  const doneToday = !!log[todayKey];

  const toggle = (date: Date) => {
    const key = dayKey(date);
    if (key > todayKey) return;
    const next = { ...log };
    const done = !next[key];
    if (done) next[key] = true;
    else delete next[key];
    setLog(next);
    saveJSON(LOG_KEY, next).catch(() => undefined);
    track(done ? 'Fast Logged' : 'Fast Cleared', { day: key === todayKey ? 'today' : 'past' });
  };

  const savePlan = (next: FastPlan) => {
    setPlan(next);
    saveJSON(PLAN_KEY, next).then(refreshWidgets).catch(() => undefined);
    track('Fast Plan Saved', { kind: next.kind, rhythm: next.kind === 'count' ? next.rhythm : 'weekdays' });
  };

  const clearPlan = () => {
    setPlan(null);
    saveJSON(PLAN_KEY, null).then(refreshWidgets).catch(() => undefined);
    track('Fast Plan Cleared');
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 110 }}>
        <Text style={styles.h1}>{t('fasting.title')}</Text>
        <Text style={styles.lead}>{t('fasting.lead')}</Text>

        <View style={styles.card}>
          <View style={styles.streakRow}>
            <Ionicons name="flame" size={40} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <Text style={styles.streakValue}>
                {t('common.day', { count: streak })}
              </Text>
              <Text style={styles.muted}>
                {plan ? t('fasting.plannedStreak') : t('fasting.streak')}
              </Text>
            </View>
            <View style={styles.total}>
              <Text style={styles.totalValue}>{fastedCount(log)}</Text>
              <Text style={styles.muted}>{t('fasting.noted')}</Text>
            </View>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: doneToday }}
          onPress={() => toggle(today)}
          style={[styles.today, doneToday && styles.todayOn]}>
          <Text style={[styles.todayText, doneToday && styles.todayTextOn]}>
            {doneToday ? t('fasting.loggedToday') : t('fasting.logToday')}
          </Text>
        </Pressable>

        <FastCalendar
          month={month}
          todayKey={todayKey}
          log={log}
          planned={plan ? planned : undefined}
          canMark={(date) => dayKey(date) <= todayKey}
          onMonth={(offset) => setMonthOffset(monthOffset + offset)}
          onToggle={toggle}
        />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('fasting.myFast')}</Text>
          <Text style={styles.muted}>
            {plan ? planSummary(plan) : t('fasting.defaultPlan')}
          </Text>
          <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={styles.planBtn}>
            <Text style={styles.planBtnText}>{plan ? t('fasting.edit') : t('fasting.configure')}</Text>
          </Pressable>
        </View>
      </ScrollView>
      {editing ? (
        <FastPlanSheet today={today} plan={plan} onSave={savePlan} onClear={clearPlan} onClose={() => setEditing(false)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 16 },
  lead: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, paddingHorizontal: 16, marginTop: 8 },
  card: { backgroundColor: colors.background, borderRadius: 18, padding: 16, marginHorizontal: 16, marginTop: 12 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakValue: { fontFamily: fonts.title, fontSize: 32, color: colors.text },
  muted: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  total: { alignItems: 'center', backgroundColor: colors.chip, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  totalValue: { fontFamily: fonts.title, fontSize: 20, color: colors.text },
  today: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: colors.background,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  todayOn: { backgroundColor: colors.green },
  todayText: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  todayTextOn: { color: '#fff' },
  cardTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.text, marginBottom: 4 },
  planBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: colors.greenDark,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  planBtnText: { fontFamily: fonts.body, fontSize: 16, color: '#fff' },
});
