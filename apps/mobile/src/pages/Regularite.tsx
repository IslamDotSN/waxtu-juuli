import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import KhushuView from '@/components/KhushuView';
import MosqueView from '@/components/MosqueView';
import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { dayKey } from '@/lib/dates';
import { PRAYER_IDS, prayerDay } from '@/lib/prayers';
import {
  completeDayResult,
  computeBestStreaks,
  computeStreaks,
  DayLog,
  GOALS,
  graceDays,
  LATE_LIMIT_PER_DAY,
  regularDayResult,
} from '@/lib/streaks';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

type Mode = 'complete' | 'regular';
type Cell = 'ok' | 'grace' | 'late' | 'missed' | 'excused' | 'empty' | 'future' | 'today';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Couleur d'un jour du calendrier. */
function cellFor(day: DayLog | undefined, key: string, todayKey: string, mode: Mode, grace: Set<string>): Cell {
  if (key > todayKey) return 'future';
  if (key === todayKey) return 'today';
  if (grace.has(key)) return 'grace';
  if (!day || Object.keys(day).length === 0) return 'empty';
  const rule = mode === 'complete' ? completeDayResult : regularDayResult;
  const result = rule(day, true);
  if (result === 'excused') return 'excused';
  if (result !== 'ok') return 'missed';
  return PRAYER_IDS.some((id) => day[id] === 'late') ? 'late' : 'ok';
}

type Tab = 'series' | 'khushu' | 'mosque';

const TABS: [Tab, string][] = [
  ['series', 'Séries'],
  ['khushu', 'Khushu'],
  ['mosque', 'Mosquée'],
];

/** Trois onglets : les séries des 5 prières, le suivi du khushu et la prière à la mosquée. */
export default function Regularite() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('series');
  const header = (
    <View style={{ paddingTop: insets.top + 16 }}>
      <Text style={styles.h1}>Ma régularité</Text>
      <View style={styles.segment} accessibilityRole="tablist">
        {TABS.map(([t, label]) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
            onPress={() => {
              if (t !== tab) track('Regularite Tab Viewed', { tab: t });
              setTab(t);
            }}
            style={[styles.segmentItem, tab === t && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === t && styles.segmentTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
  if (tab === 'khushu') return <KhushuView header={header} />;
  if (tab === 'mosque') return <MosqueView header={header} />;
  return <Series header={header} />;
}

function Series({ header }: { header: ReactNode }) {
  const { place, log } = usePrayer();
  const now = useNow(60_000);
  const [mode, setMode] = useState<Mode>('complete');
  const [monthOffset, setMonthOffset] = useState(0);

  const today = prayerDay(place, now);
  const todayKey = dayKey(today);
  const streak = computeStreaks(log, today)[mode];
  const best = Math.max(computeBestStreaks(log, today)[mode], streak);

  const grace = graceDays(log, today, mode === 'complete' ? completeDayResult : regularDayResult);

  const month = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1, 12);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (month.getDay() + 6) % 7; // lundi en premier
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1, 12)),
  ];

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 24 }}>
      {header}

      <View style={[styles.segment, styles.subSegment]}>
        {(
          [
            ['complete', '5 sur 5'],
            ['regular', 'Toutes à l’heure'],
          ] as const
        ).map(([m, label]) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
            onPress={() => {
              if (m !== mode) track('Streak View Changed', { streak: m === 'complete' ? '5_sur_5' : 'a_l_heure' });
              setMode(m);
            }}
            style={[styles.segmentItem, mode === m && styles.segmentActive]}>
            <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.card}>
        <View style={styles.streakRow}>
          <Ionicons name="flame" size={44} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <Text style={styles.streakValue}>
              {streak} {streak > 1 ? 'jours' : 'jour'}
            </Text>
            <Text style={styles.muted}>
              {mode === 'complete' ? 'Les 5 prières chaque jour' : 'Les 5 prières dans leur temps'}
            </Text>
          </View>
          <View style={styles.record}>
            <Text style={styles.recordValue}>{best}</Text>
            <Text style={styles.recordLabel}>Record</Text>
          </View>
        </View>
        <View style={styles.goals}>
          {GOALS.map((g) => {
            const reached = streak >= g;
            return (
              <View key={g} style={[styles.goal, reached && styles.goalReached]}>
                <Text style={[styles.goalText, reached && styles.goalTextReached]}>{g} j</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.monthNav}>
          <Pressable accessibilityLabel="Mois précédent" onPress={() => setMonthOffset(monthOffset - 1)} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={styles.monthTitle}>
            {month.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          </Text>
          <Pressable
            accessibilityLabel="Mois suivant"
            disabled={monthOffset >= 0}
            onPress={() => setMonthOffset(monthOffset + 1)}
            style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={monthOffset >= 0 ? colors.border : colors.text} />
          </Pressable>
        </View>
        <View style={styles.grid}>
          {WEEKDAYS.map((d, i) => (
            <Text key={`w${i}`} style={[styles.cellBox, styles.weekday]}>
              {d}
            </Text>
          ))}
          {cells.map((d, i) => {
            if (!d) return <View key={`e${i}`} style={styles.cellBox} />;
            const k = dayKey(d);
            const cell = cellFor(log[k], k, todayKey, mode, grace);
            return (
              <View key={k} style={styles.cellBox}>
                <View
                  accessible={cell === 'grace'}
                  accessibilityLabel={cell === 'grace' ? `${d.getDate()}, jour de grâce` : undefined}
                  style={[styles.cell, CELL_STYLE[cell]]}>
                  {cell === 'grace' ? (
                    <Ionicons name="moon" size={16} color={colors.gold} />
                  ) : (
                    <Text style={[styles.cellText, (cell === 'ok' || cell === 'late') && { color: '#fff' }]}>
                      {d.getDate()}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
        <View style={styles.legend}>
          <Legend style={CELL_STYLE.ok} label="Toutes faites" />
          <Legend style={CELL_STYLE.late} label="Avec un retard" />
          <Legend style={CELL_STYLE.grace} label="Jour de grâce" />
          <Legend style={CELL_STYLE.excused} label="Dispensée" />
          <Legend style={CELL_STYLE.missed} label="Série cassée" />
        </View>
      </View>

      <Text style={styles.rules}>
        « 5 sur 5 » : les 5 prières faites chaque jour, même en retard. « Toutes à l’heure » : aucune prière
        manquée, et moins de {LATE_LIMIT_PER_DAY} prières en retard dans la journée. Un jour de grâce empêche la
        série de repartir de zéro, sans l’allonger. Il ne remplace pas la prière : elle se rattrape dès qu’on
        s’en souvient. Une journée dispensée met la série en pause, sans la casser. Un oubli ? Sur l’accueil, reviens
        sur les jours précédents (jusqu’à 7 jours).
      </Text>
    </ScrollView>
  );
}

function Legend({ style, label }: { style: object; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, style]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const CELL_STYLE: Record<Cell, object> = {
  ok: { backgroundColor: colors.green },
  late: { backgroundColor: colors.orange },
  grace: { backgroundColor: colors.night },
  excused: { backgroundColor: colors.chip, borderWidth: 1.5, borderColor: colors.muted },
  missed: { borderWidth: 1.5, borderColor: colors.red },
  empty: {},
  future: { opacity: 0.35 },
  today: { borderWidth: 1.5, borderColor: colors.greenDark, borderStyle: 'dashed' },
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 16 },
  segment: { flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 12, padding: 3, marginHorizontal: 16, marginTop: 12 },
  subSegment: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  segmentItem: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.background },
  segmentText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  segmentTextActive: { color: colors.text },
  card: { backgroundColor: colors.background, borderRadius: 18, padding: 16, marginHorizontal: 16, marginTop: 12 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakValue: { fontFamily: fonts.title, fontSize: 32, color: colors.text },
  muted: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  record: { alignItems: 'center', backgroundColor: colors.chip, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  recordValue: { fontFamily: fonts.title, fontSize: 20, color: colors.text },
  recordLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  goal: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.chip },
  goalReached: { backgroundColor: colors.green },
  goalText: { fontFamily: fonts.body, color: colors.text },
  goalTextReached: { color: '#fff' },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { padding: 6 },
  monthTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.text, textTransform: 'capitalize' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  cellBox: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  weekday: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center' },
  cell: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  cellText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 7 },
  legendText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  rules: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, padding: 16 },
});
