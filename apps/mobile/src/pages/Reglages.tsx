import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import MosqueSheet from '@/components/MosqueSheet';
import TimeSheet from '@/components/TimeSheet';
import { colors, fonts } from '@/constants/theme';
import { FocusSettingsRow } from '@/focus/entry';
import i18n, { APP_LANGUAGES, AppLanguage, detectDeviceLanguage, LANGUAGE_FLAGS } from '@/i18n';
import { track } from '@/lib/analytics';
import { formatTime } from '@/lib/dates';
import { apiAvailable } from '@/lib/api';
import { Gender } from '@/lib/habits';
import { plannedTime } from '@/lib/plannedTimes';
import { getPrayerWindows, NameMode, PRAYER_IDS, PrayerId, prayerDay, prayerName } from '@/lib/prayers';
import { ReminderSettings } from '@/lib/reminders';
import { AUTH_REQUIRED, useAuth } from '@/state/AuthContext';
import { usePrayer } from '@/state/PrayerContext';
import { deleteAccount } from '@/state/sync';
import { useNow } from '@/state/useNow';

const BEFORE_CHOICES = [0, 5, 10, 15, 30];
const BEFORE_PLANNED_CHOICES = [0, 5, 10];
const LAST_CALL_CHOICES = [0, 10, 20, 30];
const NAME_CHOICES: NameMode[] = ['wolof', 'arabe', 'les_deux'];
const GENDER_CHOICES: Gender[] = ['m', 'f'];

export default function Reglages() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { place, settings, updateSettings, refreshLocation } = usePrayer();
  const auth = useAuth();
  const now = useNow(60_000);
  const [editing, setEditing] = useState<PrayerId | null>(null);
  const [locating, setLocating] = useState<'idle' | 'busy' | 'refused'>('idle');
  const [editingMosque, setEditingMosque] = useState(false);
  const khushu = settings.khushu;
  const toggleKhushuPrayer = (id: PrayerId) =>
    updateSettings({
      khushu: {
        ...khushu,
        prayers: khushu.prayers.includes(id) ? khushu.prayers.filter((p) => p !== id) : [...khushu.prayers, id],
      },
    });

  const today = prayerDay(place, now);
  const dayStamp = today.toDateString();
  const windows = useMemo(() => getPrayerWindows(place, today), [place, dayStamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const editingWindow = windows.find((w) => w.id === editing);
  const reminders = settings.reminders;
  const names = settings.names;
  const language = settings.language ?? detectDeviceLanguage();

  const setReminders = (patch: Partial<ReminderSettings>) => {
    const key = Object.keys(patch)[0] ?? 'reminders';
    const value = patch[key as keyof ReminderSettings];
    track('Reminder Setting Changed', {
      setting: key,
      value: typeof value === 'boolean' || typeof value === 'number' ? value : null,
    });
    updateSettings({ reminders: { ...reminders, ...patch } });
  };

  const confirmDelete = () =>
    Alert.alert(t('settings.deleteTitle'), t('settings.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          track('Account Delete Confirmed');
          deleteAccount()
            .then(() => {
              track('Account Deleted');
              return auth.signOut();
            })
            .catch(() => {
              track('Account Delete Failed');
              Alert.alert(t('settings.deleteFailed'), t('settings.deleteFailedBody'));
            });
        },
      },
    ]);

  const toggleMuted = (id: PrayerId) => {
    const muted = reminders.muted.includes(id);
    track('Prayer Reminder Toggled', { prayer: id, enabled: muted });
    updateSettings({
      reminders: {
        ...reminders,
        muted: muted ? reminders.muted.filter((m) => m !== id) : [...reminders.muted, id],
      },
    });
  };

  const locate = async () => {
    setLocating('busy');
    const ok = await refreshLocation().catch(() => false);
    track('Location Permission', { granted: ok, context: 'settings' });
    setLocating(ok ? 'idle' : 'refused');
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 32 }}>
        <Text style={styles.h1}>{t('settings.title')}</Text>

        <Section title={t('settings.language')}>
          <View style={[styles.row, styles.wrap]}>
            {APP_LANGUAGES.map((code) => {
              const on = language === code;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityLabel={t(`language.${code}`)}
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    updateSettings({ language: code as AppLanguage });
                    void i18n.changeLanguage(code);
                  }}
                  style={[styles.chip, styles.langChip, on && styles.chipOn]}>
                  <Text style={styles.flag}>{LANGUAGE_FLAGS[code]}</Text>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{t(`language.${code}`)}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
        <Text style={styles.explain}>{t('settings.languageHint')}</Text>

        <Section title={t('settings.habits')}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.trackKhushu')}</Text>
              <Text style={styles.rowSub}>{t('settings.khushuSub')}</Text>
            </View>
            <Switch
              value={khushu.enabled}
              onValueChange={(v) => {
                track(v ? 'Khushu Tracking Enabled' : 'Khushu Tracking Disabled', { source: 'reglages' });
                updateSettings({ khushu: { ...khushu, enabled: v } });
              }}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
          {khushu.enabled ? (
            <View style={[styles.row, styles.wrap, { paddingTop: 0 }]}>
              {PRAYER_IDS.map((id) => {
                const on = khushu.prayers.includes(id);
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: on }}
                    onPress={() => toggleKhushuPrayer(id)}
                    style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{prayerName(id, names)}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              track('Mosque Settings Opened', { source: 'reglages' });
              setEditingMosque(true);
            }}
            style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{settings.gender === 'f' ? t('settings.prayGroup') : t('settings.prayMosque')}</Text>
              <Text style={styles.rowSub}>
                {settings.mosque.enabled
                  ? t('settings.weeklyGoal', { count: settings.mosque.weeklyGoal })
                  : settings.gender === 'f'
                    ? t('settings.optionalGroup')
                    : t('settings.disabled')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
          <FocusSettingsRow />
        </Section>

        <Section title={t('settings.iAm')}>
          <View style={styles.row}>
            <View style={styles.segment}>
              {GENDER_CHOICES.map((g) => (
                <Pressable
                  key={g}
                  accessibilityRole="button"
                  accessibilityState={{ selected: settings.gender === g }}
                  onPress={() => {
                    track('Gender Preference Set', { answered: true });
                    updateSettings({ gender: g });
                  }}
                  style={[styles.segmentItem, settings.gender === g && styles.segmentActive]}>
                  <Text style={[styles.segmentText, settings.gender === g && styles.segmentTextActive]}>
                    {g === 'm' ? t('settings.man') : t('settings.woman')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Section>
        <Text style={styles.explain}>{t('settings.genderHint')}</Text>

        <Section title={t('settings.prayerTimes')}>
          {windows.map((w, i) => {
            const { at, proposed } = plannedTime(w, settings.plannedTimes);
            return (
              <Pressable
                key={w.id}
                accessibilityRole="button"
                accessibilityHint={t('settings.chooseTime')}
                onPress={() => {
                  track('Planned Time Opened', { prayer: w.id });
                  setEditing(w.id);
                }}
                style={[styles.row, i > 0 && styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{prayerName(w.id, names)}</Text>
                  <Text style={styles.rowSub}>
                    {t('settings.window', { start: formatTime(w.start), end: formatTime(w.end) })}
                  </Text>
                </View>
                {proposed ? <Text style={styles.tag}>{t('settings.proposed')}</Text> : null}
                <Text style={styles.time}>{formatTime(at)}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            );
          })}
        </Section>
        <Text style={styles.explain}>{t('settings.timesHint')}</Text>

        <Section title={t('settings.reminders')}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.beforeEntry')}</Text>
              <Choices
                values={BEFORE_CHOICES}
                selected={reminders.beforeMinutes ?? 0}
                onSelect={(v) => setReminders({ beforeMinutes: v })}
              />
            </View>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.atEntry')}</Text>
              <Text style={styles.rowSub}>{t('settings.ifNotMarked')}</Text>
            </View>
            <Switch
              value={reminders.atEntry}
              onValueChange={(v) => setReminders({ atEntry: v })}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.beforePlanned')}</Text>
              <Text style={styles.rowSub}>{t('settings.beforePlannedSub')}</Text>
              <Choices
                values={BEFORE_PLANNED_CHOICES}
                selected={reminders.beforePlannedMinutes ?? 0}
                onSelect={(v) => setReminders({ beforePlannedMinutes: v })}
              />
            </View>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.atPlanned')}</Text>
              <Text style={styles.rowSub}>{t('settings.ifNotMarked')}</Text>
            </View>
            <Switch
              value={reminders.atPlanned}
              onValueChange={(v) => setReminders({ atPlanned: v })}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.during')}</Text>
              <Text style={styles.rowSub}>{t('settings.duringSub')}</Text>
            </View>
            <Switch
              value={reminders.during}
              onValueChange={(v) => setReminders({ during: v })}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.lastCall')}</Text>
              <Text style={styles.rowSub}>{t('settings.lastCallSub')}</Text>
              <Choices
                values={LAST_CALL_CHOICES}
                selected={reminders.lastCallMinutes ?? 0}
                onSelect={(v) => setReminders({ lastCallMinutes: v })}
              />
            </View>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Résumé du soir</Text>
              <Text style={styles.rowSub}>Une heure après l’entrée de {prayerName('guewe', names)}</Text>
            </View>
            <Switch
              value={reminders.evening}
              onValueChange={(v) => setReminders({ evening: v })}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
        </Section>

        <Section title={t('settings.prayersWithReminders')}>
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

        <Section title={t('settings.calculation')}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.position')}</Text>
              <Text style={styles.rowSub}>
                {locating === 'refused'
                  ? t('settings.locationRefused')
                  : (place.city ?? `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`)}
              </Text>
            </View>
            <Pressable onPress={locate} disabled={locating === 'busy'} style={styles.linkBtn}>
              <Text style={styles.link}>{locating === 'busy' ? '…' : t('common.update')}</Text>
            </Pressable>
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{t('settings.method')}</Text>
              <Text style={styles.rowSub}>{t('settings.methodValue')}</Text>
            </View>
          </View>
        </Section>

        <Section title={t('settings.prayerNames')}>
          <View style={styles.row}>
            <View style={styles.segment}>
              {NAME_CHOICES.map((mode) => (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: names === mode }}
                  onPress={() => {
                    track('Prayer Names Changed', { mode });
                    updateSettings({ names: mode });
                  }}
                  style={[styles.segmentItem, names === mode && styles.segmentActive]}>
                  <Text style={[styles.segmentText, names === mode && styles.segmentTextActive]}>
                    {mode === 'wolof' ? t('settings.wolof') : mode === 'arabe' ? t('settings.arabic') : t('settings.both')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Section>

        {AUTH_REQUIRED ? (
          <Section title={t('settings.account')}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{t('settings.signedIn')}</Text>
                <Text style={styles.rowSub}>{auth.session?.user.email ?? t('settings.defaultAccount')}</Text>
              </View>
              <Pressable onPress={() => auth.signOut().catch(() => undefined)} style={styles.linkBtn}>
                <Text style={styles.link}>{t('settings.signOut')}</Text>
              </Pressable>
            </View>
            {auth.session && apiAvailable ? (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{t('settings.deleteAccount')}</Text>
                  <Text style={styles.rowSub}>{t('settings.deleteAccountSub')}</Text>
                </View>
                <Pressable onPress={confirmDelete} style={styles.linkBtn}>
                  <Text style={styles.link}>{t('common.delete')}</Text>
                </Pressable>
              </View>
            ) : null}
          </Section>
        ) : null}
      </ScrollView>

      {editingMosque ? <MosqueSheet onClose={() => setEditingMosque(false)} /> : null}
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
            track('Planned Time Saved', { prayer: editingWindow.id, custom: !!hhmm });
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
  const { t } = useTranslation();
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
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{v === 0 ? t('common.no') : t('common.minutes', { count: v })}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  h1: { fontFamily: fonts.title, fontSize: 28, color: colors.text, paddingHorizontal: 16 },
  h2: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textTransform: 'uppercase', marginTop: 20, marginBottom: 6, paddingHorizontal: 20 },
  card: { backgroundColor: colors.background, borderRadius: 16, marginHorizontal: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 13 },
  rowBorder: { borderTopWidth: 1, borderColor: colors.border },
  rowTitle: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  rowSub: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  time: { fontFamily: fonts.title, fontSize: 18, color: colors.greenDark, fontVariant: ['tabular-nums'] },
  tag: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, backgroundColor: colors.chip, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  explain: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, paddingHorizontal: 20, marginTop: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.chip },
  chipOn: { backgroundColor: colors.green },
  langChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flag: { fontSize: 16, lineHeight: 20 },
  chipText: { fontFamily: fonts.body, fontSize: 15, color: colors.text },
  chipTextOn: { color: '#fff' },
  linkBtn: { paddingVertical: 6, paddingLeft: 8 },
  link: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
  segment: { flex: 1, flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 12, padding: 3 },
  segmentItem: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.background },
  segmentText: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  segmentTextActive: { color: colors.text },
});
