import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import ChestProgressCard from '@/components/ChestProgressCard';
import TreasureChestModel from '@/components/TreasureChestModel';
import { colors, fonts } from '@/constants/theme';
import { api } from '@/lib/api';
import { dayKey } from '@/lib/dates';
import { prayerDay } from '@/lib/prayers';
import { useFeatureFlags } from '@/lib/featureFlags';
import { TreasureChestCard, TreasureCollection, TreasureGiftCard, TreasureReading } from '@/lib/treasures';
import { useTreasureFeature } from '@/lib/useTreasureFeature';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

/** Ouverture : le thème n'apparaît qu'après le geste. */
export default function OuvrirCadeau() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Les onglets gardent l'écran monté : une nouvelle clé remet l'état à zéro.
  return id ? <OuvrirCadeauScreen key={id} id={id} /> : null;
}

function OuvrirCadeauScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { place } = usePrayer();
  const now = useNow(60_000);
  const [gift, setGift] = useState<TreasureGiftCard | null>(null);
  const [reading, setReading] = useState<TreasureReading | null>(null);
  const [chest, setChest] = useState<TreasureChestCard | null>(null);
  const [cycleDays, setCycleDays] = useState(3);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [ready, setReady] = useState(false);
  const appear = useMemo(() => new Animated.Value(0), []);
  const flags = useFeatureFlags();
  const { ready: featureReady, enabled } = useTreasureFeature();

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const today = dayKey(prayerDay(place, now));
    api<TreasureCollection>('GET', `/api/treasures?today=${today}`)
      .then((collection) => {
        if (!cancelled && collection) setCycleDays(collection.progress.cycleDays);
      })
      .catch(() => undefined);
    api<TreasureReading>('GET', `/api/treasures/gifts/${id}`)
      .then(async (detail) => {
        if (cancelled || !detail) return;
        setReading(detail);
        setGift({
          id: detail.id,
          title: detail.title,
          contentType: detail.contentType,
          content: detail.content,
          arabicContent: detail.arabicContent,
          translation: detail.translation,
          source: detail.source,
          sourceReference: detail.sourceReference,
          sourceUrl: detail.sourceUrl,
          pedagogicalOrder: 0,
          opened: true,
          favorite: detail.favorite,
          locked: false,
        });
        const card = await api<TreasureChestCard>('GET', `/api/treasures/chests/${detail.chestId}`);
        if (!cancelled && card) setChest(card);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
    // `now` ne doit pas relancer le chargement : ça réafficherait le coffret fermé.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, place]);

  useEffect(() => {
    if (!gift) {
      appear.setValue(0);
      return;
    }
    if (reduceMotion) {
      appear.setValue(1);
      return;
    }
    appear.setValue(0);
    Animated.timing(appear, {
      toValue: 1,
      duration: 800,
      delay: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appear, gift, reduceMotion]);

  const open = async () => {
    if (!id || busy) return;
    setBusy(true);
    setOpening(true);
    try {
      const opened = await api<TreasureGiftCard>('POST', `/api/treasures/gifts/${id}/open`);
      if (!opened) return;
      const detail = await api<TreasureReading>('GET', `/api/treasures/gifts/${id}`);
      if (detail) {
        setReading(detail);
        const card = await api<TreasureChestCard>('GET', `/api/treasures/chests/${detail.chestId}`);
        if (card) setChest(card);
      }
      if (!reduceMotion) await new Promise((resolve) => setTimeout(resolve, 700));
      setGift(opened);
    } finally {
      setBusy(false);
      setOpening(false);
    }
  };

  const rise = appear.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  if (!flags.ready) return null;
  if (!enabled) return <Redirect href="/" />;
  if (!featureReady) return <View style={styles.page} />;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28 }]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.greenDark} />
        </Pressable>
        <Text style={styles.headerTitle}>{gift ? t('treasures.newGift') : t('treasures.waiting')}</Text>
        <View style={styles.iconBtn} />
      </View>

      <View style={styles.hero}>
        <TreasureChestModel opened={!!gift || opening} opening={opening} reduceMotion={reduceMotion} />
      </View>

      {!ready ? null : !gift ? (
        <View style={styles.closed}>
          <Text style={styles.closedTitle}>{t('treasures.openWhenReady')}</Text>
          <Text style={styles.lead}>{t('treasures.secret')}</Text>
          <Pressable accessibilityRole="button" disabled={busy} onPress={open} style={styles.primary}>
            <Text style={styles.primaryText}>{busy ? t('treasures.opening') : t('treasures.open')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.later}>
            <Text style={styles.laterText}>{t('common.later')}</Text>
          </Pressable>
        </View>
      ) : (
        <Animated.View style={{ opacity: appear, transform: [{ translateY: rise }] }}>
          <View style={styles.badge}>
            <Ionicons name="checkmark-circle" size={16} color={colors.gold} />
            <Text style={styles.badgeText}>{t('treasures.constancy', { count: cycleDays })}</Text>
          </View>
          <Text style={styles.title}>{gift.title}</Text>
          {reading?.chestDescription ? <Text style={styles.lead}>{reading.chestDescription}</Text> : null}
          {chest ? (
            <View style={styles.chest}>
              <ChestProgressCard title={chest.title} owned={chest.owned} total={chest.total} />
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace(`/rappel/${id}`)}
            style={styles.primary}>
            <Text style={styles.primaryText}>{t('treasures.discover')}</Text>
            <Ionicons name="chevron-forward" size={18} color="#fff" />
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.later}>
            <Text style={styles.laterText}>{t('common.later')}</Text>
          </Pressable>
        </Animated.View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { paddingHorizontal: 22 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: fonts.body, fontSize: 19, color: colors.greenDark },
  hero: { alignItems: 'center', marginTop: 8, marginBottom: 8 },
  closed: { alignItems: 'center' },
  closedTitle: { fontFamily: fonts.title, fontSize: 28, color: colors.greenDark, textAlign: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 4 },
  badgeText: { fontFamily: fonts.body, fontSize: 14, letterSpacing: 1.2, color: '#b0893e' },
  title: { fontFamily: fonts.title, fontSize: 34, color: colors.greenDark, textAlign: 'center', marginTop: 10 },
  lead: { fontFamily: fonts.body, fontSize: 17, color: colors.muted, textAlign: 'center', marginTop: 12, lineHeight: 26 },
  chest: { marginTop: 22 },
  primary: {
    marginTop: 22,
    backgroundColor: colors.greenDark,
    borderRadius: 28,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
  later: { alignItems: 'center', paddingVertical: 16 },
  laterText: { fontFamily: fonts.body, fontSize: 17, color: colors.greenDark },
});
