import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { KHUSHU_REMINDERS, mosqueReminders, pickReminder } from '@/lib/content';
import { fromDayKey } from '@/lib/dates';
import {
  countedPlaces,
  formatAverage,
  isScore,
  KhushuPhase,
  KhushuScore,
  khushuAverage,
  lastDays,
  overall,
  PHASES,
  PrayPlace,
  reflectionStreak,
  weakestPhase,
  weekCount,
} from '@/lib/habits';
import { PrayerId } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';

import Sheet from './Sheet';

type Props = {
  day: string;
  prayer: PrayerId;
  name: string;
  /** Bilan fait après la fin de la plage : on propose « je ne me souviens plus ». */
  afterwards: boolean;
  onClose: () => void;
  onOpenChallenge?: () => void;
};

export const PHASE_LABEL: Record<KhushuPhase, string> = { start: 'Début', middle: 'Milieu', end: 'Fin' };

function placeChoices(female: boolean): [PrayPlace, string][] {
  return female
    ? [
        ['alone', 'Seule'],
        ['group', 'En groupe à la maison'],
        ['mosque', 'À la mosquée'],
      ]
    : [
        ['mosque', 'À la mosquée'],
        ['group', 'En groupe ailleurs'],
        ['alone', 'Seul'],
      ];
}

/** Bilan juste après « J'ai prié » : où, et la concentration au début, au milieu et à la fin. */
export default function ReflectionSheet({ day, prayer, name, afterwards, onClose, onOpenChallenge }: Props) {
  const { reflections, settings, setReflection } = usePrayer();
  const existing = reflections[day]?.[prayer];
  const askPlace = settings.mosque.enabled;
  const askKhushu = settings.khushu.enabled && settings.khushu.prayers.includes(prayer);
  const female = settings.gender === 'f';

  const [place, setPlace] = useState<PrayPlace | undefined>(existing?.place);
  const [score, setScore] = useState<Partial<KhushuScore>>(isScore(existing?.khushu) ? existing.khushu : {});
  const [saved, setSaved] = useState(false);

  const complete = PHASES.every((p) => score[p]);
  const canSave = (askPlace && !!place) || (askKhushu && complete);

  const save = (unsure = false) => {
    track('Reflection Saved', {
      prayer,
      place: askPlace && place ? place : null,
      khushu: askKhushu ? (unsure ? 'unsure' : 'scored') : null,
    });
    setReflection(day, prayer, {
      ...existing,
      ...(askPlace && place ? { place } : {}),
      ...(askKhushu && unsure ? { khushu: 'unsure' as const } : {}),
      ...(askKhushu && complete && !unsure ? { khushu: score as KhushuScore } : {}),
    });
    setSaved(true);
  };

  if (saved) {
    return (
      <Done
        day={day}
        prayer={prayer}
        name={name}
        score={askKhushu && complete ? (score as KhushuScore) : null}
        place={askPlace ? place : undefined}
        onClose={onClose}
        onOpenChallenge={onOpenChallenge}
      />
    );
  }

  return (
    <Sheet visible title="Comment était ta prière ?" subtitle={name} onClose={onClose}>
      {askPlace ? (
        <View style={styles.block}>
          <Text style={styles.label}>{female ? 'Comment as-tu prié ?' : 'Où as-tu prié ?'}</Text>
          <View style={styles.places}>
            {placeChoices(female).map(([id, label]) => {
              const on = place === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setPlace(id)}
                  style={[styles.place, on && styles.placeOn]}>
                  <Text style={[styles.placeText, on && styles.placeTextOn]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {askKhushu ? (
        <View style={styles.block}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Ta concentration</Text>
            <Text style={styles.legend}>1 absent · 5 pleinement présent</Text>
          </View>
          {PHASES.map((phase) => (
            <View key={phase} style={styles.scoreRow}>
              <Text style={styles.phase}>{PHASE_LABEL[phase]}</Text>
              <View style={styles.dots}>
                {[1, 2, 3, 4, 5].map((n) => {
                  const v = score[phase];
                  const selected = v === n;
                  const below = v !== undefined && n < v;
                  return (
                    <Pressable
                      key={n}
                      accessibilityRole="button"
                      accessibilityLabel={`${PHASE_LABEL[phase]} : ${n} sur 5`}
                      accessibilityState={{ selected }}
                      onPress={() => setScore({ ...score, [phase]: n })}
                      style={[styles.dot, below && styles.dotBelow, selected && styles.dotOn]}>
                      <Text style={[styles.dotText, selected && { color: '#fff' }, below && { color: colors.night }]}>{n}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
          {afterwards ? (
            <Pressable accessibilityRole="button" onPress={() => save(true)} style={styles.unsure}>
              <Text style={styles.unsureText}>Je ne me souviens plus</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={!canSave}
        onPress={() => save()}
        style={[styles.primary, !canSave && { opacity: 0.4 }]}>
        <Text style={styles.primaryText}>Enregistrer</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          track('Reflection Skipped', { prayer });
          onClose();
        }}
        style={styles.secondary}>
        <Text style={styles.secondaryText}>Passer</Text>
      </Pressable>
    </Sheet>
  );
}

type DoneProps = {
  day: string;
  prayer: PrayerId;
  name: string;
  score: KhushuScore | null;
  place: PrayPlace | undefined;
  onClose: () => void;
  onOpenChallenge?: () => void;
};

/** Fin du bilan : ce qui encourage, puis on ferme. */
function Done({ day, prayer, name, score, place, onClose, onOpenChallenge }: DoneProps) {
  const { reflections, settings } = usePrayer();
  const date = fromDayKey(day);
  const streak = reflectionStreak(reflections, date);
  const average = khushuAverage(reflections, lastDays(date, 30), prayer);
  const places = countedPlaces(settings.gender);
  const inGroup = place && places.includes(place);
  const week = weekCount(reflections, date, places);
  const seed = `${day}:${prayer}`;
  const reminder = inGroup ? pickReminder(mosqueReminders(settings.gender), seed) : pickReminder(KHUSHU_REMINDERS, seed);
  const weak = score ? weakestPhase(score) : null;

  return (
    <Sheet visible title="Bilan enregistré" subtitle={name} onClose={onClose}>
      <View style={styles.block}>
        {score ? (
          <Text style={styles.body}>
            {streak > 1 ? `Tu fais ton bilan depuis ${streak} jours d’affilée.` : 'Premier jour de bilan. Continue demain.'}
          </Text>
        ) : null}
        {settings.mosque.enabled && inGroup ? (
          <Text style={styles.body}>
            Cette semaine : {week} sur {settings.mosque.weeklyGoal} {settings.gender === 'f' ? 'en groupe' : 'à la mosquée'}.
          </Text>
        ) : null}
      </View>

      {score ? (
        <View style={styles.card}>
          <View style={styles.compare}>
            {PHASES.map((p) => (
              <View key={p} style={styles.compareCol}>
                <Text style={[styles.compareValue, p === weak && { color: colors.orange }]}>{score[p]}</Text>
                <Text style={styles.compareLabel}>{PHASE_LABEL[p]}</Text>
                {average && average.count > 1 ? (
                  <Text style={styles.compareAvg}>moy. {formatAverage(average[p])}</Text>
                ) : null}
              </View>
            ))}
          </View>
          <Text style={styles.body}>
            {overall(score) <= 2
              ? 'Une prière difficile, notée honnêtement : c’est déjà un pas. L’effort compte.'
              : weak === 'middle'
                ? 'Le milieu a décroché, comme souvent. C’est là que ton défi peut aider.'
                : `Cette fois, c’est ${weak === 'start' ? 'le début' : 'la fin'} qui a été le plus difficile.`}
          </Text>
          {onOpenChallenge && !settings.challenge ? (
            <Pressable accessibilityRole="button" onPress={onOpenChallenge}>
              <Text style={styles.link}>Choisir un défi pour la semaine</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.quote}>
        <Text style={styles.quoteText}>« {reminder.text} »</Text>
        <Text style={styles.quoteSource}>{reminder.source}</Text>
      </View>

      <Pressable accessibilityRole="button" onPress={onClose} style={styles.primary}>
        <Ionicons name="checkmark" size={20} color="#fff" />
        <Text style={styles.primaryText}>Fermer</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: 16, gap: 10 },
  label: { fontFamily: fonts.body, fontSize: 16, color: colors.text },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  legend: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  places: { flexDirection: 'row', gap: 8 },
  place: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  placeOn: { backgroundColor: colors.night, borderColor: colors.night },
  placeText: { fontFamily: fonts.body, fontSize: 15, color: colors.text, textAlign: 'center' },
  placeTextOn: { color: '#fff' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  phase: { width: 68, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  dots: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  dot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotBelow: { backgroundColor: colors.greenSoft, borderColor: colors.greenSoft },
  dotOn: { backgroundColor: colors.greenDark, borderColor: colors.greenDark },
  dotText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  unsure: { alignSelf: 'flex-start', paddingVertical: 6 },
  unsureText: { fontFamily: fonts.body, fontSize: 15, color: colors.greenDark },
  primary: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.greenDark,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  secondary: { alignItems: 'center', paddingVertical: 12 },
  secondaryText: { fontFamily: fonts.body, fontSize: 17, color: colors.muted },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  card: { backgroundColor: colors.page, borderRadius: 16, padding: 14, marginTop: 14, gap: 10 },
  compare: { flexDirection: 'row' },
  compareCol: { flex: 1, alignItems: 'center' },
  compareValue: { fontFamily: fonts.title, fontSize: 30, color: colors.greenDark },
  compareLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.text },
  compareAvg: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  link: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
  quote: { backgroundColor: colors.night, borderRadius: 16, padding: 16, marginTop: 14, gap: 8 },
  quoteText: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: '#fff' },
  quoteSource: { fontFamily: fonts.body, fontSize: 14, color: colors.nightMuted },
});
