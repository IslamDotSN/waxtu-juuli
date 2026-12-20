import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import TimeSheet from '@/components/TimeSheet';
import { colors, fonts } from '@/constants/theme';
import { formatTime } from '@/lib/dates';
import { plannedTime } from '@/lib/plannedTimes';
import { getPrayerWindows, NameMode, PRAYER_IDS, PrayerId, prayerDay, prayerName } from '@/lib/prayers';
import { ReminderSettings } from '@/lib/reminders';
import { useAuth } from '@/state/AuthContext';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

const BEFORE_CHOICES = [0, 5, 10, 15, 30];
const LAST_CALL_CHOICES = [0, 10, 20, 30];
const NAME_CHOICES: [NameMode, string][] = [
  ['wolof', 'Wolof'],
  ['arabe', 'Arabe'],
  ['les_deux', 'Les deux'],
];

export default function Reglages() {
  const insets = useSafeAreaInsets();
  const { place, settings, updateSettings, refreshLocation } = usePrayer();
  const auth = useAuth();
  const now = useNow(60_000);
  const [editing, setEditing] = useState<PrayerId | null>(null);
  const [locating, setLocating] = useState<'idle' | 'busy' | 'refused'>('idle');

  const today = prayerDay(place, now);
  const dayStamp = today.toDateString();
  const windows = useMemo(() => getPrayerWindows(place, today), [place, dayStamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const editingWindow = windows.find((w) => w.id === editing);
  const reminders = settings.reminders;
  const names = settings.names;

  const setReminders = (patch: Partial<ReminderSettings>) =>
    updateSettings({ reminders: { ...reminders, ...patch } });

  const toggleMuted = (id: PrayerId) =>
    setReminders({
      muted: reminders.muted.includes(id) ? reminders.muted.filter((m) => m !== id) : [...reminders.muted, id],
    });

  const locate = async () => {
    setLocating('busy');
    const ok = await refreshLocation().catch(() => false);
    setLocating(ok ? 'idle' : 'refused');
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 32 }}>
        <Text style={styles.h1}>Réglages</Text>

        <Section title="Mes heures de prière">
          {windows.map((w, i) => {
            const { at, proposed } = plannedTime(w, settings.plannedTimes);
            return (
              <Pressable
                key={w.id}
                accessibilityRole="button"
                accessibilityHint="Choisir mon heure"
                onPress={() => setEditing(w.id)}
                style={[styles.row, i > 0 && styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{prayerName(w.id, names)}</Text>
                  <Text style={styles.rowSub}>
                    Plage {formatTime(w.start)} – {formatTime(w.end)}
                  </Text>
                </View>
                {proposed ? <Text style={styles.tag}>proposée</Text> : null}
                <Text style={styles.time}>{formatTime(at)}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            );
          })}
        </Section>
        <Text style={styles.explain}>
          Choisis à quelle heure tu veux prier chaque prière. Tu reçois un rappel à cette heure. Par défaut, on
          propose 15 minutes après l’entrée. Prier n’importe quand dans la plage compte toujours à l’heure.
        </Text>

        <Section title="Rappels">
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Avant l’entrée</Text>
              <Choices
                values={BEFORE_CHOICES}
                selected={reminders.beforeMinutes ?? 0}
                onSelect={(v) => setReminders({ beforeMinutes: v })}
              />
            </View>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>À mon heure de prière</Text>
              <Text style={styles.rowSub}>Seulement si la prière n’est pas encore cochée</Text>
            </View>
            <Switch
              value={reminders.atPlanned}
              onValueChange={(v) => setReminders({ atPlanned: v })}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Dernier rappel avant la fin</Text>
              <Text style={styles.rowSub}>Si la prière n’est pas cochée</Text>
              <Choices
                values={LAST_CALL_CHOICES}
                selected={reminders.lastCallMinutes ?? 0}
                onSelect={(v) => setReminders({ lastCallMinutes: v })}
              />
            </View>
          </View>
        </Section>

        <Section title="Prières avec rappels">
          <View style={[styles.row, styles.wrap]}>
            {PRAYER_IDS.map((id) => {
              const on = !reminders.muted.includes(id);
              return (
                <Pressable
                  key={id}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleMuted(id)}
                  style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{prayerName(id, names)}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Calcul des heures">
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Position</Text>
              <Text style={styles.rowSub}>
                {locating === 'refused'
                  ? 'Position refusée. Autorise-la dans les réglages du téléphone.'
                  : (place.city ?? `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`)}
              </Text>
            </View>
            <Pressable onPress={locate} disabled={locating === 'busy'} style={styles.linkBtn}>
              <Text style={styles.link}>{locating === 'busy' ? '…' : 'Mettre à jour'}</Text>
            </Pressable>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Méthode</Text>
              <Text style={styles.rowSub}>Ligue islamique mondiale</Text>
            </View>
          </View>
        </Section>

        <Section title="Noms des prières">
          <View style={styles.row}>
            <View style={styles.segment}>
              {NAME_CHOICES.map(([mode, label]) => (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: names === mode }}
                  onPress={() => updateSettings({ names: mode })}
                  style={[styles.segmentItem, names === mode && styles.segmentActive]}>
                  <Text style={[styles.segmentText, names === mode && styles.segmentTextActive]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Section>

        <Section title="Compte">
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{auth.session ? 'Connecté' : 'Sans compte'}</Text>
              <Text style={styles.rowSub}>
                {auth.session
                  ? (auth.session.user.email ?? 'Compte WaxtuJuuli')
                  : 'Tes séries restent sur ce téléphone.'}
              </Text>
            </View>
            {auth.available ? (
              <Pressable onPress={() => auth.signOut().catch(() => undefined)} style={styles.linkBtn}>
                <Text style={styles.link}>{auth.session ? 'Se déconnecter' : 'Se connecter'}</Text>
              </Pressable>
            ) : null}
          </View>
        </Section>
      </ScrollView>

      {editingWindow ? (
        <TimeSheet
          name={prayerName(editingWindow.id, names)}
          window={editingWindow}
          initial={plannedTime(editingWindow, settings.plannedTimes).at}
          onClose={() => setEditing(null)}
          onSave={(hhmm) => {
            const next = { ...settings.plannedTimes };
            if (hhmm) next[editingWindow.id] = hhmm;
            else delete next[editingWindow.id];
            updateSettings({ plannedTimes: next });
            setEditing(null);
          }}
        />
      ) : null}
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <Text style={styles.h2}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Choices({ values, selected, onSelect }: { values: number[]; selected: number; onSelect: (v: number) => void }) {
  return (
    <View style={[styles.wrap, { marginTop: 8 }]}>
      {values.map((v) => {
        const on = v === selected;
        return (
          <Pressable
            key={v}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(v)}
            style={[styles.chip, on && styles.chipOn]}>
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{v === 0 ? 'Non' : `${v} min`}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 16 },
  h2: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, textTransform: 'uppercase', marginTop: 20, marginBottom: 6, paddingHorizontal: 20 },
  card: { backgroundColor: colors.background, borderRadius: 16, marginHorizontal: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 13 },
  rowBorder: { borderTopWidth: 1, borderColor: colors.border },
  rowTitle: { fontFamily: fonts.body, fontSize: 16, color: colors.text },
  rowSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, marginTop: 2 },
  time: { fontFamily: fonts.title, fontSize: 18, color: colors.greenDark, fontVariant: ['tabular-nums'] },
  tag: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, backgroundColor: colors.chip, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  explain: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, paddingHorizontal: 20, marginTop: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.chip },
  chipOn: { backgroundColor: colors.green },
  chipText: { fontFamily: fonts.body, fontSize: 14, color: colors.text },
  chipTextOn: { color: '#fff' },
  linkBtn: { paddingVertical: 6, paddingLeft: 8 },
  link: { fontFamily: fonts.body, fontSize: 15, color: colors.greenDark },
  segment: { flex: 1, flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 12, padding: 3 },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.background },
  segmentText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  segmentTextActive: { color: colors.text },
});
