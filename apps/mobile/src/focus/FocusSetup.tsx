import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { prayerName } from '@/lib/prayers';
import { usePrayer } from '@/state/PrayerContext';

import { FocusConsent, leadFor } from './engine';
import FocusAppPicker from './FocusAppPicker';
import FocusConsentView from './FocusConsentView';
import { useFocus } from './FocusContext';
import FocusTiming from './FocusTiming';
import { Back, Primary, Secondary, ui } from './ui';

type Step = 'intro' | 'pick' | 'timing' | 'summary' | { consent: FocusConsent };

/** Chaque accord vient juste avant ce qu'il permet. */
const STEPS: Step[] =
  Platform.OS === 'ios'
    ? ['intro', { consent: 'screenTime' }, 'pick', 'timing', 'summary']
    : ['intro', { consent: 'apps' }, 'pick', { consent: 'usage' }, { consent: 'overlay' }, 'timing', 'summary'];

const POINTS = [
  ['apps-outline', 'choose'],
  ['time-outline', 'before'],
  ['checkmark-circle-outline', 'after'],
  ['pause-circle-outline', 'free'],
] as const;

/** Première configuration. Rien n'est activé avant le dernier bouton. */
export default function FocusSetup({ onLeave }: { onLeave: () => void }) {
  const { t } = useTranslation();
  const { settings, update, count, missing } = useFocus();
  const { names } = usePrayer().settings;
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const next = () => setIndex(index + 1);
  const back = () => (index ? setIndex(index - 1) : onLeave());

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });

  /** Refus : le mode reste désactivé, et l'accueil ne le propose plus. */
  const decline = () => {
    update({ inviteDismissed: true });
    onLeave();
  };

  return (
    <>
      <Back label={t('common.back')} onPress={back} />
      {index ? (
        <Text style={[ui.explain, { marginTop: 0, marginBottom: 4 }]}>
          {t('focus.step', { step: index, total: STEPS.length - 1 })}
        </Text>
      ) : null}

      {step === 'intro' ? (
        <>
          <Text style={ui.explain}>{t('focus.name')}</Text>
          <Text accessibilityRole="header" style={ui.h1}>
            {t('focus.intro.title')}
          </Text>
          <View style={styles.points}>
            {POINTS.map(([icon, key]) => (
              <View key={key} style={styles.point}>
                <View style={styles.icon}>
                  <Ionicons name={icon} size={22} color={colors.greenDark} />
                </View>
                <Text style={styles.pointText}>{t(`focus.intro.${key}`)}</Text>
              </View>
            ))}
          </View>
          <View style={[ui.card, ui.block]}>
            <Text style={ui.title}>{t('focus.intro.limits')}</Text>
            <Text style={ui.sub}>{t('focus.intro.limitsBody')}</Text>
          </View>
          <View style={styles.actions}>
            <Primary label={t('common.start')} onPress={next} />
            <Secondary label={t('common.later')} onPress={onLeave} />
          </View>
        </>
      ) : null}

      {typeof step === 'object' ? (
        <FocusConsentView key={step.consent} consent={step.consent} onDone={next} onDecline={decline} />
      ) : null}

      {step === 'pick' ? (
        <>
          <Text accessibilityRole="header" style={ui.h1}>
            {t('focus.pick.title')}
          </Text>
          <Text style={[ui.explain, { marginBottom: 14 }]}>{t('focus.pick.body')}</Text>
          <FocusAppPicker />
          <View style={styles.actions}>
            <Primary label={t('common.continue')} onPress={next} disabled={!count} />
          </View>
        </>
      ) : null}

      {step === 'timing' ? (
        <>
          <Text accessibilityRole="header" style={ui.h1}>
            {t('focus.timing.title')}
          </Text>
          <FocusTiming />
          <View style={styles.actions}>
            <Primary label={t('common.continue')} onPress={next} disabled={!settings.prayers.length} />
          </View>
        </>
      ) : null}

      {step === 'summary' ? (
        <>
          <Text accessibilityRole="header" style={ui.h1}>
            {t('focus.summary.title')}
          </Text>
          <View style={{ height: 16 }} />
          <View style={ui.card}>
            <View style={ui.block}>
              <Text style={ui.title}>{t('focus.summary.prayers')}</Text>
              {settings.prayers.map((id) => {
                const minutes = leadFor(settings, id);
                return (
                  <Text key={id} style={ui.sub}>
                    {prayerName(id, names)} · {minutes ? t('focus.summary.leadValue', { minutes }) : t('focus.summary.leadZero')}
                  </Text>
                );
              })}
            </View>
            {[
              [
                t('focus.summary.end'),
                settings.limitMinutes === null
                  ? t('focus.summary.endWhole')
                  : t('focus.summary.endValue', { minutes: settings.limitMinutes }),
              ],
              [t('focus.summary.apps'), t(Platform.OS === 'ios' ? 'focus.selection' : 'focus.apps', { count })],
              [t('focus.summary.exit'), t('focus.summary.exitValue')],
            ].map(([title, body]) => (
              <View key={title} style={[ui.block, ui.border]}>
                <Text style={ui.title}>{title}</Text>
                <Text style={ui.sub}>{body}</Text>
              </View>
            ))}
          </View>
          {missing.length ? <Text style={ui.explain}>{t('focus.state.permissionBody')}</Text> : null}
          <View style={styles.actions}>
            <Primary
              label={t('focus.summary.enable')}
              disabled={missing.length > 0 || !count || !settings.prayers.length}
              onPress={() => update({ enabled: true, configured: true, inviteDismissed: true })}
            />
            <Secondary label={t('focus.summary.notNow')} onPress={onLeave} />
          </View>
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  points: { gap: 16, paddingHorizontal: 20, marginVertical: 24 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  pointText: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.text },
  actions: { padding: 16, gap: 4 },
});
