import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PRAYER_IDS, PrayerId, prayerName } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';

import { LEAD_CHOICES, leadFor, LIMIT_CHOICES } from './engine';
import { useFocus } from './FocusContext';
import { Chips, Section, ui } from './ui';

/** Prières concernées, délai global ou par prière, et durée maximale. */
export default function FocusTiming() {
  const { t } = useTranslation();
  const { settings, update } = useFocus();
  const { names } = usePrayer().settings;
  const [open, setOpen] = useState<PrayerId | null>(null);
  const minutes = (count: number) => t('common.minutes', { count });

  const togglePrayer = (id: PrayerId) =>
    update({
      prayers: PRAYER_IDS.filter((p) => (p === id ? !settings.prayers.includes(p) : settings.prayers.includes(p))),
    });
  const setLead = (id: PrayerId, lead: number | null) => {
    const { [id]: _, ...others } = settings.leadByPrayer;
    update({ leadByPrayer: lead === null ? others : { ...others, [id]: lead } });
  };

  return (
    <>
      <Section title={t('focus.timing.prayers')}>
        <View style={ui.block}>
          <Chips
            multiple
            options={PRAYER_IDS.map((id) => ({ value: id, label: prayerName(id, names) }))}
            selected={(id) => settings.prayers.includes(id)}
            onPress={togglePrayer}
          />
        </View>
      </Section>
      <Section title={t('focus.timing.lead')}>
        <View style={ui.block}>
          <Chips
            options={LEAD_CHOICES.map((value) => ({ value, label: minutes(value) }))}
            selected={(value) => settings.leadMinutes === value}
            onPress={(leadMinutes) => update({ leadMinutes })}
          />
          <Text style={[ui.sub, { marginTop: 10 }]}>{t('focus.timing.leadHint')}</Text>
        </View>
      </Section>
      {settings.prayers.length ? (
        <Section title={t('focus.timing.perPrayer')}>
          {settings.prayers.map((id, i) => {
            const own = settings.leadByPrayer[id];
            return (
              <View key={id} style={i > 0 && ui.border}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open === id }}
                  onPress={() => setOpen(open === id ? null : id)}
                  style={ui.row}>
                  <Text style={[ui.title, { flex: 1 }]}>{prayerName(id, names)}</Text>
                  <Text style={ui.link}>{minutes(leadFor(settings, id))}</Text>
                </Pressable>
                {open === id ? (
                  <View style={[ui.block, { paddingTop: 0 }]}>
                    <Chips<number | null>
                      options={[
                        { value: null, label: t('focus.timing.same', { minutes: settings.leadMinutes }) },
                        ...LEAD_CHOICES.map((value) => ({ value, label: minutes(value) })),
                      ]}
                      selected={(value) => (own ?? null) === value}
                      onPress={(value) => setLead(id, value)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </Section>
      ) : null}
      <Section title={t('focus.timing.limit')}>
        <View style={ui.block}>
          <Chips<number | null>
            options={LIMIT_CHOICES.map((value) => ({
              value,
              label: value === null ? t('focus.timing.whole') : minutes(value),
            }))}
            selected={(value) => settings.limitMinutes === value}
            onPress={(limitMinutes) => update({ limitMinutes })}
          />
          <Text style={[ui.sub, { marginTop: 10 }]}>{t('focus.timing.limitHint')}</Text>
        </View>
      </Section>
    </>
  );
}
