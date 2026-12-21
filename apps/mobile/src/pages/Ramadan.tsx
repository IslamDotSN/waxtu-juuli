import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import FastCalendar from '@/components/FastCalendar';
import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { dayKey } from '@/lib/dates';
import { FastLog, fastedCount, isRamadanDay, noon, ramadanStatus, ramadanStreak } from '@/lib/fasting';
import { useFeatureFlags } from '@/lib/featureFlags';
import { loadJSON, saveJSON } from '@/state/storage';
import { useNow } from '@/state/useNow';

const LOG_KEY = 'ramadan-log';

/** Suivi du Ramadan : jours restants, série, et calendrier. Les jours ne se configurent pas. */
export default function Ramadan() {
  const flags = useFeatureFlags();
  const insets = useSafeAreaInsets();
  const now = useNow(60_000);
  const today = noon(now);
  const todayKey = dayKey(today);
  const [log, setLog] = useState<FastLog>({});
  const [ready, setReady] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);

  useEffect(() => {
    loadJSON<FastLog>(LOG_KEY, {}).then((saved) => {
      setLog(saved);
      setReady(true);
    });
  }, []);

  if (!flags.ready) return null;
  if (!flags.ramadanTracker) return <Redirect href="/" />;
  if (!ready) return <View style={styles.page} />;

  const status = ramadanStatus(today);
  const base = status.phase === 'during' ? today : status.start;
  const month = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1, 12);
  const streak = ramadanStreak(log, today);
  const doneToday = !!log[todayKey];
  const canMarkToday = status.phase === 'during';

  const toggle = (date: Date) => {
    const key = dayKey(date);
    if (key > todayKey || !isRamadanDay(date)) return;
    const next = { ...log };
    const done = !next[key];
    if (done) next[key] = true;
    else delete next[key];
    setLog(next);
    saveJSON(LOG_KEY, next).catch(() => undefined);
    track(done ? 'Ramadan Fast Logged' : 'Ramadan Fast Cleared', { day: key === todayKey ? 'today' : 'past' });
  };

  const remainingLabel =
    status.phase === 'during'
      ? `Il reste ${status.remaining} ${status.remaining > 1 ? 'jours' : 'jour'}`
      : status.phase === 'before'
        ? `Ramadan commence dans ${status.untilStart} ${status.untilStart > 1 ? 'jours' : 'jour'}`
        : 'Ramadan est terminé';

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 110 }}>
        <Text style={styles.h1}>Ramadan</Text>
        <Text style={styles.lead}>Coche les jours où tu as jeûné. Les jours de Ramadan ne se configurent pas.</Text>

        <View style={styles.banner}>
          <Text style={styles.bannerValue}>{remainingLabel}</Text>
          <Text style={styles.bannerSub}>
            Du {status.start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} au{' '}
            {status.end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.streakRow}>
            <Ionicons name="flame" size={40} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <Text style={styles.streakValue}>
                {streak} {streak > 1 ? 'jours' : 'jour'}
              </Text>
              <Text style={styles.muted}>
                {status.phase === 'during' ? 'Jours de Ramadan jeûnés d’affilée' : 'Série du dernier Ramadan'}
              </Text>
            </View>
            <View style={styles.total}>
              <Text style={styles.totalValue}>{fastedCount(log, status.start, status.end)}</Text>
              <Text style={styles.muted}>notés</Text>
            </View>
          </View>
        </View>

        {canMarkToday ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: doneToday }}
            onPress={() => toggle(today)}
            style={[styles.today, doneToday && styles.todayOn]}>
            <Text style={[styles.todayText, doneToday && styles.todayTextOn]}>
              {doneToday ? 'Jeûne noté aujourd’hui' : 'J’ai jeûné aujourd’hui'}
            </Text>
          </Pressable>
        ) : null}

        <FastCalendar
          month={month}
          todayKey={todayKey}
          log={log}
          planned={isRamadanDay}
          plannedLabel="Ramadan"
          canMark={(date) => dayKey(date) <= todayKey && isRamadanDay(date)}
          onMonth={(offset) => setMonthOffset(monthOffset + offset)}
          onToggle={toggle}
        />

        <Text style={styles.note}>
          Les dates suivent le calendrier Umm al-Qura. Selon l’observation de la lune, le début peut différer d’un jour.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 16 },
  lead: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, paddingHorizontal: 16, marginTop: 8 },
  banner: { backgroundColor: colors.night, borderRadius: 18, padding: 16, marginHorizontal: 16, marginTop: 16 },
  bannerValue: { fontFamily: fonts.title, fontSize: 24, color: '#fff' },
  bannerSub: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted, marginTop: 4 },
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
  note: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, paddingHorizontal: 16, marginTop: 12 },
});
