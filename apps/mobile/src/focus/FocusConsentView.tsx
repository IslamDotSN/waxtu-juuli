import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FocusConsent } from './engine';
import { useFocus } from './FocusContext';
import type { FocusPermission } from './native';
import { Primary, Secondary, ui } from './ui';

/** `apps` : chercher les applis proposées. Ce n'est pas une autorisation d'Android, mais on demande quand même. */
const TEXT = { apps: 'installed', usage: 'usage', overlay: 'overlay', screenTime: 'screenTime' } as const;

/** Applis nommées dans la demande : la même liste que `ChoosableApps.kt`. */
const APP_NAMES =
  'WhatsApp, WhatsApp Business, TikTok, Instagram, Facebook, Facebook Lite, Messenger, LinkedIn, YouTube, Snapchat, X, Threads, Telegram, Netflix';

type Props = { consent: FocusConsent; onDone: () => void; onDecline: () => void };

/** Explique un accès et recueille l'accord, juste avant la demande du téléphone. Fermer ne vaut pas accord. */
export default function FocusConsentView({ consent, onDone, onDecline }: Props) {
  const { t } = useTranslation();
  const { settings, update, missing, requestPermission } = useFocus();
  const [asked, setAsked] = useState(false);
  const key = TEXT[consent];
  const permission: FocusPermission | null = consent === 'apps' ? null : consent;
  const granted = !permission || !missing.includes(permission);
  const agreed = !!settings.consents[consent];

  const accept = async () => {
    update({ consents: { ...settings.consents, [consent]: new Date().toISOString() } });
    if (granted) {
      onDone();
      return;
    }
    await requestPermission(permission);
    setAsked(true);
  };

  return (
    <View>
      <Text accessibilityRole="header" style={ui.h1}>
        {t(`focus.consent.${key}Title`)}
      </Text>
      <View style={{ height: 16 }} />
      <View style={ui.card}>
        {(
          [
            ['what', t(`focus.consent.${key}What`, { apps: APP_NAMES })],
            ['why', t(`focus.consent.${key}Why`)],
            ['background', t(`focus.consent.${key}Background`)],
            ['data', t(`focus.consent.${key}Data`)],
            ['refuse', t('focus.consent.refuseBody')],
          ] as const
        ).map(([title, body], i) => (
          <View key={title} style={[ui.block, i > 0 && ui.border]}>
            <Text style={ui.title}>{t(`focus.consent.${title}`)}</Text>
            <Text style={ui.sub}>{body}</Text>
          </View>
        ))}
      </View>
      {asked || (agreed && permission) ? (
        <Text accessibilityLiveRegion="polite" style={ui.explain}>
          {granted ? t('focus.consent.granted') : t('focus.consent.waiting')}
        </Text>
      ) : null}
      {asked && !granted && Platform.OS === 'android' ? (
        <Text style={ui.explain}>{t('focus.settings.restricted')}</Text>
      ) : null}
      <View style={{ padding: 16, gap: 4 }}>
        {agreed && granted ? (
          <Primary label={t('common.continue')} onPress={onDone} />
        ) : (
          <Primary label={t(asked ? 'focus.consent.openAgain' : 'focus.consent.accept')} onPress={accept} />
        )}
        <Secondary label={t('focus.consent.decline')} onPress={onDecline} />
      </View>
    </View>
  );
}

