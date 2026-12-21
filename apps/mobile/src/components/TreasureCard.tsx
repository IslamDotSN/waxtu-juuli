import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

type Props = {
  validatedDays: number;
  cycleDays: number;
  unopened: number;
  onOpenCollection: () => void;
  onOpenGift?: () => void;
};

/** Carte d'accueil : progression du cycle et accès à la collection. */
export default function TreasureCard({ validatedDays, cycleDays, unopened, onOpenCollection, onOpenGift }: Props) {
  const remaining = Math.max(0, cycleDays - validatedDays);
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={onOpenCollection}>
        <Text style={styles.kicker}>Ton prochain trésor</Text>
        <Text style={styles.title}>
          {remaining === 0 ? 'Un cadeau se prépare' : remaining === 1 ? 'Encore une journée de constance' : `Encore ${remaining} journées de constance`}
        </Text>
        <View style={styles.days}>
          {Array.from({ length: cycleDays }, (_, i) => (
            <View key={i} style={[styles.day, i < validatedDays && styles.dayOn]}>
              <Text style={[styles.dayText, i < validatedDays && styles.dayTextOn]}>Jour {i + 1}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.sub}>
          {validatedDays} jour{validatedDays > 1 ? 's' : ''} sur {cycleDays}
        </Text>
      </Pressable>
      {unopened > 0 && onOpenGift ? (
        <Pressable accessibilityRole="button" onPress={onOpenGift} style={styles.gift}>
          <View style={styles.giftIcon}>
            <Ionicons name="gift-outline" size={18} color={colors.greenDark} />
          </View>
          <Text style={styles.giftText}>{unopened > 1 ? `${unopened} cadeaux à ouvrir` : 'Un cadeau t’attend'}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.greenDark} />
        </Pressable>
      ) : (
        <Pressable accessibilityRole="button" onPress={onOpenCollection} style={styles.link}>
          <Text style={styles.linkText}>Mes trésors</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.greenDark} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 16,
  },
  kicker: { fontFamily: fonts.body, fontSize: 14, color: colors.greenDark },
  title: { fontFamily: fonts.title, fontSize: 22, color: colors.text, marginTop: 4 },
  days: { flexDirection: 'row', gap: 8, marginTop: 14 },
  day: { flex: 1, borderRadius: 12, backgroundColor: colors.chip, paddingVertical: 10, alignItems: 'center' },
  dayOn: { backgroundColor: colors.greenSoft },
  dayText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  dayTextOn: { color: colors.greenDark },
  sub: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 8 },
  gift: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.greenSoft,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  giftIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
  link: { marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  linkText: { fontFamily: fonts.body, fontSize: 15, color: colors.greenDark },
});
