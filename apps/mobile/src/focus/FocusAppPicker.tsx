import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';

import { useFocus } from './FocusContext';
import type { FocusApp } from './native';
import { Primary, ui } from './ui';

export default function FocusAppPicker() {
  return Platform.OS === 'ios' ? <ApplePicker /> : <AndroidPicker />;
}

function ApplePicker() {
  const { t } = useTranslation();
  const { count, selectApps } = useFocus();
  const [failed, setFailed] = useState(false);
  const open = () => {
    setFailed(false);
    selectApps().catch(() => setFailed(true));
  };
  return (
    <View style={[ui.card, { padding: 16, gap: 12 }]}>
      <Text accessibilityLiveRegion="polite" style={ui.title}>
        {t('focus.selection', { count })}
      </Text>
      <Primary label={t(count ? 'focus.pick.changePicker' : 'focus.pick.openPicker')} onPress={open} />
      <Text style={ui.sub}>{failed ? t('focus.pick.failed') : t('focus.pick.applePrivacy')}</Text>
    </View>
  );
}

function AndroidPicker() {
  const { t } = useTranslation();
  const { settings, update, listApps, count } = useFocus();
  const [apps, setApps] = useState<FocusApp[] | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let shown = true;
    listApps()
      .catch(() => [])
      .then((list) => {
        if (shown) setApps(list);
      });
    return () => {
      shown = false;
    };
    // La liste ne change pas pendant que la page est ouverte.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id: string) =>
    update({ apps: settings.apps.includes(id) ? settings.apps.filter((a) => a !== id) : [...settings.apps, id] });

  if (!apps) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.greenDark} />
        <Text style={ui.sub}>{t('focus.pick.loading')}</Text>
      </View>
    );
  }
  if (!apps.length) return <Text style={ui.explain}>{t('focus.pick.none')}</Text>;

  const query = search.trim().toLowerCase();
  const found = apps.filter((app) => app.label.toLowerCase().includes(query));
  return (
    <>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          accessibilityLabel={t('focus.pick.search')}
          placeholder={t('focus.pick.search')}
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          style={styles.input}
        />
      </View>
      <Text accessibilityLiveRegion="polite" style={[ui.explain, { marginBottom: 8 }]}>
        {t('focus.selection', { count })}
      </Text>
      <View style={ui.card}>
        {found.map((app, i) => {
          const on = settings.apps.includes(app.id);
          return (
            <Pressable
              key={app.id}
              accessibilityRole="checkbox"
              accessibilityLabel={app.label}
              accessibilityState={{ checked: on }}
              onPress={() => toggle(app.id)}
              style={[ui.row, i > 0 && ui.border]}>
              <Image source={app.icon} style={styles.icon} />
              <Text style={[ui.title, { flex: 1 }]}>{app.label}</Text>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.greenDark : colors.muted} />
            </Pressable>
          );
        })}
        {found.length ? null : <Text style={[ui.sub, { padding: 16 }]}>{t('focus.pick.noMatch')}</Text>}
      </View>
      <Text style={ui.explain}>{t('focus.pick.limit')}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', gap: 10, paddingVertical: 32 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.background },
  input: { flex: 1, minHeight: 48, fontFamily: fonts.body, fontSize: 16, color: colors.text },
  icon: { width: 36, height: 36, borderRadius: 8 },
});
