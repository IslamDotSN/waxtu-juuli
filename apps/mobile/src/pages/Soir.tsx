import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MarkSheet from '@/components/MarkSheet';
import ReflectionSheet from '@/components/ReflectionSheet';
import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { addDays, dayKey, formatTime } from '@/lib/dates';
import { eveningSummary, eveningText, eveningTitle } from '@/lib/evening';
import { wantsReflection } from '@/lib/habits';
import { getPrayerWindows, PrayerId, prayerDay, prayerName, windowState } from '@/lib/prayers';
import { computeStreaks, goalText, PrayerStatus } from '@/lib/streaks';
import { useTreasureFeature } from '@/lib/useTreasureFeature';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

/** Hauteur de chaque prière sur l'arc de la journée, de Fadjr à Guéwé. */
const ARC = [56, 18, 0, 18, 56];

/** Résumé du soir : la journée en un regard, ce qui reste à indiquer, et demain. */
export default function Soir() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string }>();
  const { place, log, settings, setStatus, updateSettings } = usePrayer();
  const { collection } = useTreasureFeature();
  const now = useNow(60_000);
  const [marking, setMarking] = useState<PrayerId | null>(null);
  const [reflecting, setReflecting] = useState<{ prayer: PrayerId; afterwards: boolean } | null>(null);

  const today = prayerDay(place, now);
  const key = dayKey(today);
  const windows = useMemo(() => getPrayerWindows(place, today), [place, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const tomorrow = addDays(today, 1);
  const next = useMemo(() => getPrayerWindows(place, tomorrow), [place, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Notification d'un autre soir ouverte plus tard : la journée a changé, on va à l'accueil.
  if (params.day && params.day !== key) return <Redirect href="/" />;

  const dayLog = log[key];
  const summary = eveningSummary(dayLog);
  const streak = computeStreaks(log, today).complete;
  const complete = summary.done === 5;
  // La première prière déjà entrée et sans réponse, sinon la première à rattraper.
  const started = windows.filter((w) => windowState(w, now) !== 'upcoming').map((w) => w.id);
  const ask = summary.unanswered.find((id) => started.includes(id));
  const catchUp = ask ? undefined : summary.missed[0];
  const markingWindow = windows.find((w) => w.id === marking);
  const treasure = complete && summary.allOnTime ? collection?.progress : undefined;
  const jumua = tomorrow.getDay() === 5 && settings.gender !== 'f';

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const mark = (id: PrayerId, status: PrayerStatus | null, fromSheet: boolean) => {
    setStatus(key, id, status);
    if (status) track('Prayer Logged', { prayer: id, status, source: 'evening', past_day: false });
    else track('Prayer Cleared', { prayer: id, past_day: false });
    if ((status !== 'on_time' && status !== 'late') || !wantsReflection(settings.khushu, settings.mosque, id)) return;
    const afterwards = windows.some((w) => w.id === id && windowState(w, now) === 'closed');
    // iOS n'ouvre pas une feuille pendant qu'une autre se ferme : on attend la fin de l'animation.
    if (fromSheet) setTimeout(() => setReflecting({ prayer: id, afterwards }), 400);
    else setReflecting({ prayer: id, afterwards });
  };

  /** Plage ouverte : à l'heure. Plage finie : on demande si c'était à l'heure ou en retard. */
  const answerYes = (id: PrayerId) => {
    if (windows.some((w) => w.id === id && windowState(w, now) === 'open')) mark(id, 'on_time', false);
    else setMarking(id);
  };

  const goodNight = () => {
    track('Evening Summary Closed', { done: summary.done });
    updateSettings({ eveningSeen: key });
    leave();
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.date}>
          {today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
        <Text accessibilityRole="header" style={styles.title}>
          {eveningTitle(summary)}
        </Text>
        <Text style={styles.sub}>{eveningText(summary, settings.names)}</Text>

        <View style={styles.arc}>
          {windows.map((w, i) => (
            <View key={w.id} style={[styles.arcCol, { marginTop: ARC[i] }]}>
              <Mark status={dayLog?.[w.id]} />
              <Text style={styles.arcName}>{prayerName(w.id, settings.names)}</Text>
            </View>
          ))}
        </View>

        {complete ? (
          <View style={styles.streakRow}>
            <Ionicons name="flame" size={32} color={colors.gold} />
            <View style={{ flex: 1 }}>
              <Text style={styles.streakValue}>
                {streak} {streak > 1 ? 'jours' : 'jour'} de suite
              </Text>
              <Text style={styles.streakSub}>{goalText(streak)}</Text>
            </View>
          </View>
        ) : null}

        {ask ? (
          <View style={styles.ask}>
            <Text style={styles.askTitle}>As-tu prié {prayerName(ask, settings.names)} ?</Text>
            <View style={styles.askRow}>
              <Pressable accessibilityRole="button" onPress={() => answerYes(ask)} style={[styles.askBtn, styles.askYes]}>
                <Text style={styles.askYesText}>Oui, je l’ai faite</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={leave} style={[styles.askBtn, styles.askNo]}>
                <Text style={styles.askNoText}>Pas encore</Text>
              </Pressable>
            </View>
            <Text style={styles.askHint}>Une prière oubliée se rattrape dès qu’on s’en souvient.</Text>
          </View>
        ) : null}
        {catchUp ? (
          <View style={styles.ask}>
            <Text style={styles.askHint}>Une prière oubliée se rattrape dès qu’on s’en souvient.</Text>
            <Pressable accessibilityRole="button" onPress={() => mark(catchUp, 'late', false)} style={[styles.askBtn, styles.askYes]}>
              <Text style={styles.askYesText}>J’ai rattrapé {prayerName(catchUp, settings.names)}</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Demain, {tomorrow.toLocaleDateString('fr-FR', { weekday: 'long' })}</Text>
          <Row
            icon="sunny-outline"
            label={prayerName('fadjr', settings.names)}
            value={`${formatTime(next[0].start)} – ${formatTime(next[0].end)}`}
          />
          {jumua ? <Row icon="people-outline" label="Al-Jumu’a" value={formatTime(next[1].start)} /> : null}
          {treasure ? (
            <Row
              icon="gift-outline"
              label="Ton prochain trésor"
              value={`jour ${Math.min(treasure.validatedDays + 1, treasure.cycleDays)} sur ${treasure.cycleDays}`}
            />
          ) : null}
        </View>

        <View style={{ flex: 1, minHeight: 20 }} />
        <Pressable accessibilityRole="button" onPress={goodNight} style={styles.primary}>
          <Text style={styles.primaryText}>Bonne nuit</Text>
        </Pressable>
      </ScrollView>

      {markingWindow ? (
        <MarkSheet
          visible
          name={prayerName(markingWindow.id, settings.names)}
          range={`${formatTime(markingWindow.start)} – ${formatTime(markingWindow.end)}`}
          isOpen={windowState(markingWindow, now) === 'open'}
          canExcuse={settings.gender === 'f'}
          status={dayLog?.[markingWindow.id]}
          onSelect={(s) => {
            setMarking(null);
            mark(markingWindow.id, s, true);
          }}
          onClose={() => setMarking(null)}
        />
      ) : null}
      {reflecting ? (
        <ReflectionSheet
          day={key}
          prayer={reflecting.prayer}
          name={prayerName(reflecting.prayer, settings.names)}
          afterwards={reflecting.afterwards}
          onClose={() => setReflecting(null)}
        />
      ) : null}
    </View>
  );
}

const MARK_LABEL: Record<PrayerStatus, string> = {
  on_time: 'priée à l’heure',
  late: 'priée en retard',
  missed: 'pas priée',
  excused: 'dispensée',
};

/** Étoile à huit branches : deux carrés superposés. Pleine si la prière est faite. */
function Mark({ status }: { status: PrayerStatus | undefined }) {
  const done = status === 'on_time' || status === 'late';
  return (
    <View accessible accessibilityLabel={status ? MARK_LABEL[status] : 'pas encore indiquée'} style={styles.star}>
      {done ? (
        <>
          <View style={styles.square} />
          <View style={[styles.square, styles.squareTurned]} />
          <Ionicons name={status === 'late' ? 'time-outline' : 'checkmark'} size={20} color={colors.night} />
        </>
      ) : (
        <View style={styles.starEmpty}>
          {status === 'excused' ? <Ionicons name="remove" size={18} color={colors.nightMuted} /> : null}
        </View>
      )}
    </View>
  );
}

function Row({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={22} color={colors.greenDark} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const SOFT = '#1a4d38';

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.night },
  content: { flexGrow: 1, paddingHorizontal: 20 },
  date: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted, textTransform: 'capitalize' },
  title: { fontFamily: fonts.title, fontSize: 32, color: '#fff', marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: '#d7eadf', marginTop: 4 },
  arc: { flexDirection: 'row', marginTop: 28, marginHorizontal: -8 },
  arcCol: { flex: 1, alignItems: 'center', gap: 8 },
  arcName: { fontFamily: fonts.body, fontSize: 14, color: '#fff', textAlign: 'center' },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  square: { position: 'absolute', width: 31, height: 31, backgroundColor: colors.gold },
  squareTurned: { transform: [{ rotate: '45deg' }] },
  starEmpty: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.nightMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24 },
  streakValue: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  streakSub: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted, marginTop: 2 },
  ask: { backgroundColor: SOFT, borderRadius: 18, padding: 16, gap: 12, marginTop: 24 },
  askTitle: { fontFamily: fonts.body, fontSize: 17, color: '#fff' },
  askRow: { flexDirection: 'row', gap: 8 },
  askBtn: { flexGrow: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  askYes: { backgroundColor: '#fff' },
  askYesText: { fontFamily: fonts.body, fontSize: 16, color: colors.night },
  askNo: { borderWidth: 1.5, borderColor: '#6f9583' },
  askNoText: { fontFamily: fonts.body, fontSize: 16, color: '#fff' },
  askHint: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: '#d7eadf' },
  card: { backgroundColor: colors.background, borderRadius: 18, padding: 18, gap: 14, marginTop: 20 },
  cardTitle: { fontFamily: fonts.title, fontSize: 20, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  rowValue: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, fontVariant: ['tabular-nums'] },
  primary: { backgroundColor: '#fff', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: colors.night },
});
