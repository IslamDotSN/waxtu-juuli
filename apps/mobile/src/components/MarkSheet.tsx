import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { PrayerStatus } from '@/lib/streaks';

import Sheet from './Sheet';

type Props = {
  visible: boolean;
  name: string;
  /** Plage affichée, ex. « 13:07 – 16:20 ». */
  range: string;
  /** La plage est encore ouverte : on ne peut alors que dire qu'on a prié. */
  isOpen: boolean;
  /** Propose « Dispensée » : seulement pour une femme. */
  canExcuse?: boolean;
  status: PrayerStatus | undefined;
  onSelect: (status: PrayerStatus | null) => void;
  onClose: () => void;
};

const OPTIONS: { status: PrayerStatus; icon: keyof typeof Ionicons.glyphMap; color: string; soft: string }[] = [
  { status: 'on_time', icon: 'checkmark', color: colors.green, soft: colors.greenSoft },
  { status: 'late', icon: 'time-outline', color: colors.orange, soft: colors.orangeSoft },
  { status: 'missed', icon: 'close', color: colors.red, soft: colors.redSoft },
];

const EXCUSED: (typeof OPTIONS)[number] = {
  status: 'excused',
  icon: 'remove',
  color: colors.muted,
  soft: colors.chip,
};

const LABEL_KEY: Record<PrayerStatus, string> = {
  on_time: 'mark.onTime',
  late: 'mark.late',
  missed: 'mark.missed',
  excused: 'mark.excused',
};

const HINT_KEY: Record<PrayerStatus, string> = {
  on_time: 'mark.onTimeHint',
  late: 'mark.lateHint',
  missed: 'mark.missedHint',
  excused: 'mark.excusedHint',
};

/** Dire si on a prié : c'est la seule chose que fait un appui sur une prière de l'accueil. */
export default function MarkSheet({ visible, name, range, isOpen, canExcuse, status, onSelect, onClose }: Props) {
  const { t } = useTranslation();
  const closed = canExcuse ? [...OPTIONS, EXCUSED] : OPTIONS;
  const open = canExcuse ? [OPTIONS[0], EXCUSED] : OPTIONS.slice(0, 1);
  const options = isOpen ? open : closed;
  return (
    <Sheet visible={visible} title={t('mark.title', { name })} subtitle={t('mark.range', { range })} onClose={onClose}>
      <View style={styles.list}>
        {options.map((o) => {
          const selected = status === o.status;
          return (
            <Pressable
              key={o.status}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(o.status)}
              style={[styles.option, selected && { borderColor: o.color, backgroundColor: o.soft }]}>
              <View style={[styles.icon, { backgroundColor: o.color }]}>
                <Ionicons name={o.icon} size={20} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{isOpen ? t('mark.yesPrayed') : t(LABEL_KEY[o.status])}</Text>
                <Text style={styles.hint}>{t(HINT_KEY[o.status])}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      {status ? (
        <Pressable accessibilityRole="button" onPress={() => onSelect(null)} style={styles.clear}>
          <Text style={styles.clearText}>{t('mark.clear')}</Text>
        </Pressable>
      ) : null}
      <Text style={styles.note}>{t('mark.privacy')}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10, marginTop: 16 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.body, fontSize: 18, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  clear: { alignSelf: 'center', padding: 12, marginTop: 4 },
  clearText: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
  note: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 4 },
});
