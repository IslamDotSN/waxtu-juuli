import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Platform, Pressable, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors } from '@/constants/theme';

import type { FocusConsent } from './engine';
import FocusAppPicker from './FocusAppPicker';
import FocusConsentView from './FocusConsentView';
import { useFocus, useFocusSession } from './FocusContext';
import { FocusActions, useFocusStatus } from './FocusStatus';
import FocusTiming from './FocusTiming';
import type { FocusPermission } from './native';
import { Back, Primary, Section, ui } from './ui';

const PERMISSIONS: FocusPermission[] = Platform.OS === 'ios' ? ['screenTime'] : ['usage', 'overlay'];

/** Réglages du mode, une fois configuré. */
export default function FocusSettingsView({ onLeave }: { onLeave: () => void }) {
  const { t } = useTranslation();
  const { settings, update, count, missing, revokePermissions, erase } = useFocus();
  const status = useFocusStatus(useFocusSession());
  const [view, setView] = useState<'main' | 'apps' | { consent: FocusConsent }>('main');
  const main = () => setView('main');

  if (view === 'apps') {
    return (
      <>
        <Back label={t('focus.name')} onPress={main} />
        <Text accessibilityRole="header" style={[ui.h1, { marginBottom: 14 }]}>
          {t('focus.pick.title')}
        </Text>
        <FocusAppPicker />
        <View style={{ padding: 16 }}>
          <Primary label={t('common.save')} onPress={main} />
        </View>
      </>
    );
  }
  if (typeof view === 'object') {
    return (
      <>
        <Back label={t('focus.name')} onPress={main} />
        <FocusConsentView
          consent={view.consent}
          onDone={main}
          onDecline={() => {
            update({ enabled: false });
            main();
          }}
        />
      </>
    );
  }

  const confirmErase = () =>
    Alert.alert(t('focus.settings.erase'), t('focus.settings.eraseBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('focus.settings.eraseConfirm'),
        style: 'destructive',
        onPress: () => {
          erase();
          onLeave();
        },
      },
    ]);

  return (
    <>
      <Back label={t('common.back')} onPress={onLeave} />
      <Text accessibilityRole="header" style={[ui.h1, { marginBottom: 14 }]}>
        {t('focus.name')}
      </Text>
      <View style={ui.card}>
        <View style={ui.row}>
          <Text style={[ui.title, { flex: 1 }]}>{t('focus.settings.enable')}</Text>
          <Switch
            accessibilityLabel={t('focus.settings.enable')}
            value={settings.enabled}
            onValueChange={(enabled) => update({ enabled })}
            trackColor={{ true: colors.green, false: colors.border }}
          />
        </View>
        <View style={[ui.block, ui.border]} accessibilityLiveRegion="polite">
          <Text style={ui.title}>{status.title}</Text>
          {status.body ? <Text style={ui.sub}>{status.body}</Text> : null}
          <FocusActions
            actions={status.actions}
            render={(label, onPress) => (
              <Pressable accessibilityRole="button" onPress={onPress} style={ui.chip}>
                <Text style={ui.link}>{label}</Text>
              </Pressable>
            )}
          />
        </View>
      </View>

      <Section title={t('focus.settings.apps')}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setView(Platform.OS === 'android' && !settings.consents.apps ? { consent: 'apps' } : 'apps')}
          style={ui.row}>
          <Text style={[ui.title, { flex: 1 }]}>
            {t(Platform.OS === 'ios' ? 'focus.selection' : 'focus.apps', { count })}
          </Text>
          <Text style={ui.link}>{t('common.change')}</Text>
        </Pressable>
      </Section>

      <FocusTiming />

      <Section title={t('focus.settings.permissions')}>
        {PERMISSIONS.map((permission, i) => {
          const ok = !missing.includes(permission);
          return (
            <Pressable
              key={permission}
              accessibilityRole="button"
              onPress={() => {
                if (ok) revokePermissions().catch(() => undefined);
                else setView({ consent: permission });
              }}
              style={[ui.row, i > 0 && ui.border]}>
              <Ionicons
                name={ok ? 'checkmark-circle' : 'alert-circle'}
                size={22}
                color={ok ? colors.greenDark : colors.orange}
              />
              <View style={{ flex: 1 }}>
                <Text style={ui.title}>{t(`focus.consent.${permission}Title`)}</Text>
                <Text style={ui.sub}>{t(ok ? 'focus.settings.permissionOk' : 'focus.settings.permissionMissing')}</Text>
              </View>
              <Text style={ui.link}>{t(ok ? 'focus.settings.manage' : 'focus.state.fix')}</Text>
            </Pressable>
          );
        })}
      </Section>
      <Text style={ui.explain}>{t('focus.settings.revokeHint')}</Text>

      <Section title={t('focus.settings.data')}>
        <Text style={[ui.sub, ui.block, { marginTop: 0 }]}>{t('focus.settings.dataBody')}</Text>
      </Section>

      <View style={{ height: 20 }} />
      <View style={ui.card}>
        <Pressable accessibilityRole="button" onPress={confirmErase} style={ui.row}>
          <Text style={[ui.title, { color: colors.red }]}>{t('focus.settings.erase')}</Text>
        </Pressable>
      </View>
    </>
  );
}
