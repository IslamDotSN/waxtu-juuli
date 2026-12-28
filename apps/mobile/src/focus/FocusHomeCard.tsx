import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';

import { useFocus, useFocusSession } from './FocusContext';
import { FocusActions, useFocusStatus } from './FocusStatus';

/** Accueil : invitation à découvrir le mode (une fois fermée, elle ne revient pas), puis la session en cours. */
export default function FocusHomeCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { available, loaded, settings, update, count } = useFocus();
  const session = useFocusSession();
  const status = useFocusStatus(session);
  const open = () => router.push('/rendez-vous');

  if (!available || !loaded) return null;

  if (!settings.configured) {
    if (settings.inviteDismissed) return null;
    return (
      <View style={[styles.card, styles.invite]}>
        <Ionicons name="moon-outline" size={22} color={colors.greenDark} />
        <Pressable accessibilityRole="button" onPress={open} style={{ flex: 1 }}>
          <Text style={styles.inviteTitle}>{t('focus.invite.title')}</Text>
          <Text style={styles.inviteBody}>{t('focus.invite.body')}</Text>
          <Text style={styles.inviteLink}>{t('focus.invite.open')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          hitSlop={12}
          onPress={() => update({ inviteDismissed: true })}>
          <Ionicons name="close" size={22} color={colors.muted} />
        </Pressable>
      </View>
    );
  }

  const live = session.state === 'active' || session.state === 'paused' || session.state === 'error';
  if (!live && session.state !== 'permissionRequired') return null;
  return (
    <View style={[styles.card, { backgroundColor: colors.night }]}>
      <View style={styles.head}>
        <Text style={styles.label}>{t('focus.name')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('focus.state.openSettings')} hitSlop={12} onPress={open}>
          <Ionicons name="settings-outline" size={20} color={colors.nightMuted} />
        </Pressable>
      </View>
      <Text style={styles.title}>{status.title}</Text>
      {status.body ? <Text style={styles.body}>{status.body}</Text> : null}
      {session.state === 'active' ? (
        <Text style={styles.body}>{t(Platform.OS === 'ios' ? 'focus.selection' : 'focus.apps', { count })}</Text>
      ) : null}
      <FocusActions
        actions={status.actions}
        render={(label, onPress) => (
          <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
            <Text style={styles.buttonText}>{label}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginTop: 12, borderRadius: 16, padding: 16 },
  invite: { flexDirection: 'row', gap: 12, backgroundColor: colors.greenSoft },
  inviteTitle: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  inviteBody: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, marginTop: 2 },
  inviteLink: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark, marginTop: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: fonts.body, fontSize: 14, color: colors.gold },
  title: { fontFamily: fonts.body, fontSize: 18, color: '#fff', marginTop: 6 },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.nightMuted, marginTop: 6 },
  button: { borderRadius: 22, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: colors.nightMuted },
  buttonText: { fontFamily: fonts.body, fontSize: 15, color: '#fff' },
});
