import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { api } from '@/lib/api';
import { chestArt } from '@/lib/chestArt';
import { TreasureChestCard, TreasureGiftCard } from '@/lib/treasures';
import { useFeatureFlags } from '@/lib/featureFlags';
import { useTreasureFeature } from '@/lib/useTreasureFeature';

export default function Coffret() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [chest, setChest] = useState<TreasureChestCard | null>(null);
  const flags = useFeatureFlags();
  const { ready, enabled } = useTreasureFeature();

  useEffect(() => {
    if (!id || !enabled) return;
    api<TreasureChestCard>('GET', `/api/treasures/chests/${id}`).then(setChest).catch(() => undefined);
  }, [id, enabled]);

  if (!flags.ready) return null;
  if (!enabled) return <Redirect href="/" />;
  if (!ready) return <View style={styles.page} />;
  if (!chest) return <View style={styles.page} />;

  const gifts = chest.completed
    ? [...chest.gifts].sort((a, b) => a.pedagogicalOrder - b.pedagogicalOrder)
    : chest.gifts;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28 }}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('treasures.collection')}</Text>
        <View style={styles.iconBtn} />
      </View>

      <Image source={chestArt(chest.title)} style={styles.art} contentFit="cover" />
      <Text style={styles.h1}>{chest.title}</Text>
      {chest.arabicTitle ? (
        <View style={styles.arabicRow}>
          <View style={styles.rule} />
          <Text style={styles.arabic}>{chest.arabicTitle}</Text>
          <View style={styles.rule} />
        </View>
      ) : null}
      <Text style={styles.desc}>{chest.description}</Text>
      <Text style={styles.meta}>
        {chest.completed ? t('treasures.completed') : t('treasures.giftsOf', { count: chest.owned, owned: chest.owned, total: chest.total })}
      </Text>
      <View style={styles.dots}>
        {Array.from({ length: Math.max(chest.total, 1) }, (_, slot) => (
          <View key={slot} style={[styles.dot, slot < chest.owned && styles.dotOn]} />
        ))}
      </View>

      {chest.completed && chest.completionContent ? (
        <View style={styles.synth}>
          <Text style={styles.synthTitle}>{t('treasures.fullReminder')}</Text>
          <Text style={styles.synthText}>{chest.completionContent}</Text>
        </View>
      ) : null}

      <Text style={styles.section}>{t('treasures.giftsSection')}</Text>
      {gifts.map((g) => (
        <GiftRow key={g.id} gift={g} onPress={() => router.push(g.opened ? `/rappel/${g.id}` : `/cadeau/${g.id}`)} />
      ))}
    </ScrollView>
  );
}

function GiftRow({ gift, onPress }: { gift: TreasureGiftCard; onPress: () => void }) {
  const { t } = useTranslation();
  if (gift.locked) {
    return (
      <View style={[styles.gift, styles.giftLocked]}>
        <Ionicons name="lock-closed-outline" size={22} color={colors.muted} />
        <Text style={styles.lockedText}>{t('treasures.locked')}</Text>
      </View>
    );
  }
  if (!gift.opened) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={[styles.gift, styles.giftOpen]}>
        <Ionicons name="gift-outline" size={22} color="#b0893e" />
        <Text style={styles.openText}>{t('treasures.ready')}</Text>
        <Ionicons name="chevron-forward" size={18} color="#b0893e" />
      </Pressable>
    );
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.gift, styles.giftDone]}>
      <Ionicons name="book-outline" size={22} color={colors.greenDark} />
      <View style={{ flex: 1 }}>
        <Text style={styles.giftTitle}>{gift.title}</Text>
        <Text style={styles.giftMeta}>{t('treasures.discovered')}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.greenDark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.body, fontSize: 19, color: colors.greenDark },
  art: { width: '100%', height: 196, marginTop: 2, backgroundColor: colors.cream },
  h1: { fontFamily: fonts.title, fontSize: 34, color: colors.greenDark, textAlign: 'center', marginTop: 10, paddingHorizontal: 20 },
  arabicRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 6, paddingHorizontal: 28 },
  rule: { flex: 1, height: 1, backgroundColor: '#d8c39a' },
  arabic: { fontFamily: fonts.body, fontSize: 21, color: colors.greenDark },
  desc: { fontFamily: fonts.body, fontSize: 17, color: colors.muted, textAlign: 'center', marginTop: 10, paddingHorizontal: 28, lineHeight: 24 },
  meta: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark, textAlign: 'center', marginTop: 10 },
  dots: { flexDirection: 'row', gap: 6, marginHorizontal: 28, marginTop: 8 },
  dot: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#eadfcd' },
  dotOn: { backgroundColor: colors.greenDark },
  synth: { marginHorizontal: 20, marginTop: 18, backgroundColor: '#fffaf3', borderRadius: 18, padding: 16 },
  synthTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.greenDark },
  synthText: { fontFamily: fonts.body, fontSize: 16, color: colors.text, marginTop: 8, lineHeight: 24 },
  section: { fontFamily: fonts.title, fontSize: 24, color: colors.greenDark, marginTop: 18, marginHorizontal: 20, marginBottom: 4 },
  gift: {
    marginHorizontal: 20,
    marginTop: 8,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  giftDone: { backgroundColor: '#e7f0e4' },
  giftOpen: { backgroundColor: '#f8efd8' },
  giftLocked: { backgroundColor: '#efe8dc' },
  giftTitle: { fontFamily: fonts.body, fontSize: 17, color: colors.text },
  giftMeta: { fontFamily: fonts.body, fontSize: 14, color: colors.greenDark, marginTop: 2 },
  openText: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.text },
  lockedText: { flex: 1, fontFamily: fonts.body, fontSize: 17, color: colors.muted },
});
