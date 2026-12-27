import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';

const CLOSED = require('../../assets/images/coffret-ferme.png');

type Props = {
  title: string;
  owned: number;
  total: number;
  onPress?: () => void;
};

/** Carte du coffret : progression sans révéler les cadeaux encore voilés. */
export default function ChestProgressCard({ title, owned, total, onPress }: Props) {
  const { t } = useTranslation();
  const slots = Math.max(total, 1);
  const body = (
    <>
      <View style={styles.thumbWrap}>
        <Image source={CLOSED} style={styles.thumb} resizeMode="cover" />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>{t('treasures.chest', { title })}</Text>
        <Text style={styles.meta}>{t('treasures.giftsOf', { count: owned, owned, total })}</Text>
        <View style={styles.dots}>
          {Array.from({ length: slots }, (_, i) => (
            <View key={i} style={[styles.dot, i < owned && styles.dotOn]} />
          ))}
        </View>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={18} color={colors.greenDark} /> : null}
    </>
  );

  if (!onPress) return <View style={styles.card}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fffaf3',
    borderWidth: 1,
    borderColor: '#ead9b8',
    borderRadius: 18,
    padding: 12,
  },
  thumbWrap: { width: 52, height: 52, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.cream },
  thumb: { width: 52, height: 52 },
  copy: { flex: 1 },
  title: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, marginTop: 2 },
  dots: { flexDirection: 'row', gap: 5, marginTop: 8 },
  dot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#eadfcd' },
  dotOn: { backgroundColor: colors.greenDark },
});
