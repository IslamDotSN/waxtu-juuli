import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import ChestProgressCard from '@/components/ChestProgressCard';
import { colors, fonts } from '@/constants/theme';
import { api } from '@/lib/api';
import { dayKey } from '@/lib/dates';
import { prayerDay } from '@/lib/prayers';
import { useFeatureFlags } from '@/lib/featureFlags';
import { TreasureChestCard, TreasureCollection, TreasureReading } from '@/lib/treasures';
import { useTreasureFeature } from '@/lib/useTreasureFeature';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

export default function LectureRappel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id ? <LectureRappelScreen key={id} id={id} /> : null;
}

function LectureRappelScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { place } = usePrayer();
  const now = useNow(60_000);
  const [reading, setReading] = useState<TreasureReading | null>(null);
  const [chest, setChest] = useState<TreasureChestCard | null>(null);
  const [nextGiftId, setNextGiftId] = useState<string | null>(null);
  const [nextReady, setNextReady] = useState(false);
  const flags = useFeatureFlags();
  const { ready: featureReady, enabled } = useTreasureFeature();

  useEffect(() => {
    let cancelled = false;
    api<TreasureReading>('GET', `/api/treasures/gifts/${id}`)
      .then(async (detail) => {
        if (cancelled || !detail) return;
        setReading(detail);
        const card = await api<TreasureChestCard>('GET', `/api/treasures/chests/${detail.chestId}`);
        if (!cancelled && card) setChest(card);
      })
      .catch(() => undefined);
    const today = dayKey(prayerDay(place, now));
    api<TreasureCollection>('GET', `/api/treasures?today=${today}`)
      .then((collection) => {
        if (cancelled) return;
        const next = collection?.unopened.find((g) => g.giftId !== id);
        setNextGiftId(next?.giftId ?? null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setNextReady(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, place]);

  if (!flags.ready) return null;
  if (!enabled) return <Redirect href="/" />;
  if (!featureReady) return <View style={styles.page} />;
  if (!reading) return <View style={styles.page} />;

  const share = () =>
    Share.share({
      message: [reading.title, reading.arabicContent, reading.content, reading.translation, reading.sourceReference]
        .filter(Boolean)
        .join('\n\n'),
    }).catch(() => undefined);

  const toggleFavorite = async () => {
    await api('PUT', `/api/treasures/gifts/${reading.id}/favorite`, { favorite: !reading.favorite });
    setReading({ ...reading, favorite: !reading.favorite });
  };

  const finish = () => {
    if (!nextReady) return;
    if (nextGiftId) router.replace(`/cadeau/${nextGiftId}`);
    else router.replace('/');
  };

  return (
    <View style={styles.page}>
      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24 }}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={24} color={colors.greenDark} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {reading.chestTitle}
          </Text>
          <View style={styles.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('treasures.favorite')} onPress={toggleFavorite} style={styles.iconBtn}>
              <Ionicons name={reading.favorite ? 'bookmark' : 'bookmark-outline'} size={22} color={colors.gold} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('treasures.share')} onPress={share} style={styles.iconBtn}>
              <Ionicons name="share-outline" size={22} color={colors.greenDark} />
            </Pressable>
          </View>
        </View>

        <Text style={styles.type}>{t(`treasures.type.${reading.contentType}`, { defaultValue: t('treasures.type.reminder') }).toUpperCase()}</Text>
        <Text style={styles.h1}>{reading.title}</Text>
        {reading.arabicContent ? <Text style={styles.arabic}>{reading.arabicContent}</Text> : null}
        <Text style={styles.body}>{reading.content}</Text>
        {reading.translation ? (
          <View style={styles.reflect}>
            <Ionicons name="leaf-outline" size={22} color={colors.greenDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.reflectTitle}>{t('treasures.reflect')}</Text>
              <Text style={styles.reflectText}>{reading.translation}</Text>
            </View>
          </View>
        ) : null}
        {reading.source || reading.sourceReference ? (
          <Text style={styles.source}>{[reading.source, reading.sourceReference].filter(Boolean).join(' · ')}</Text>
        ) : null}
        {chest ? (
          <View style={styles.chest}>
            <ChestProgressCard
              title={chest.title}
              owned={chest.owned}
              total={chest.total}
              onPress={() => router.push(`/coffret/${chest.id}`)}
            />
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable accessibilityRole="button" disabled={!nextReady} onPress={finish} style={styles.primary}>
          <Text style={styles.primaryText}>{nextGiftId ? t('treasures.openNext') : t('treasures.finish')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.body, fontSize: 19, color: colors.greenDark },
  headerActions: { flexDirection: 'row' },
  type: { fontFamily: fonts.body, fontSize: 14, letterSpacing: 1.4, color: '#b0893e', paddingHorizontal: 22, marginTop: 18 },
  h1: { fontFamily: fonts.title, fontSize: 34, color: colors.greenDark, paddingHorizontal: 22, marginTop: 8 },
  arabic: {
    fontFamily: fonts.body,
    fontSize: 24,
    color: colors.text,
    paddingHorizontal: 22,
    marginTop: 16,
    textAlign: 'right',
    writingDirection: 'rtl',
    lineHeight: 36,
  },
  body: { fontFamily: fonts.body, fontSize: 18, color: colors.text, paddingHorizontal: 22, marginTop: 16, lineHeight: 28 },
  reflect: {
    marginHorizontal: 22,
    marginTop: 22,
    backgroundColor: '#e7f0e4',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  reflectTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.greenDark },
  reflectText: { fontFamily: fonts.body, fontSize: 16, color: colors.text, marginTop: 6, lineHeight: 24 },
  source: { fontFamily: fonts.body, fontSize: 14, color: colors.greenDark, paddingHorizontal: 22, marginTop: 16 },
  chest: { marginHorizontal: 22, marginTop: 22 },
  footer: { paddingHorizontal: 22, paddingTop: 8 },
  primary: { backgroundColor: colors.greenDark, borderRadius: 28, paddingVertical: 16, alignItems: 'center' },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
});
