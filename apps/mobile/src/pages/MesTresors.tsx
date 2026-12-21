import { Ionicons } from '@expo/vector-icons';
import { Image, ImageBackground } from 'expo-image';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/constants/theme';
import { chestArt } from '@/lib/chestArt';
import { TreasureChestCard } from '@/lib/treasures';
import { useFeatureFlags } from '@/lib/featureFlags';
import { useTreasureFeature } from '@/lib/useTreasureFeature';

const HEADER = require('../../assets/images/tresors-entete.jpg');

function unopenedCount(chest: TreasureChestCard): number {
  return chest.gifts.filter((g) => !g.locked && !g.opened).length;
}

/** Collection personnelle : uniquement les coffrets déjà découverts. */
export default function MesTresors() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const flags = useFeatureFlags();
  const { ready, enabled, collection: data } = useTreasureFeature();
  const [sort, setSort] = useState<'recent' | 'progress'>('recent');

  if (!flags.ready) return null;
  if (!enabled) return <Redirect href="/" />;
  if (!ready) return <View style={styles.page} />;

  const chests = [...(data?.chests ?? [])].sort((a, b) =>
    sort === 'progress' ? b.owned / Math.max(1, b.total) - a.owned / Math.max(1, a.total) : b.discoveredAt.localeCompare(a.discoveredAt),
  );

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingBottom: 96 + insets.bottom }}>
        <View style={{ paddingTop: insets.top + 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={() => router.back()} style={styles.back}>
            <Ionicons name="chevron-back" size={24} color={colors.greenDark} />
          </Pressable>
          <ImageBackground source={HEADER} style={styles.hero} contentFit="cover">
            <Text style={styles.h1}>Mes trésors</Text>
            <Text style={styles.count}>
              {chests.length} coffret{chests.length > 1 ? 's' : ''} découvert{chests.length > 1 ? 's' : ''}
            </Text>
          </ImageBackground>
        </View>

        <View style={styles.sort}>
          <Pressable onPress={() => setSort('recent')} style={[styles.chip, sort === 'recent' && styles.chipOn]}>
            <Text style={[styles.chipText, sort === 'recent' && styles.chipTextOn]}>Découverte</Text>
          </Pressable>
          <Pressable onPress={() => setSort('progress')} style={[styles.chip, sort === 'progress' && styles.chipOn]}>
            <Text style={[styles.chipText, sort === 'progress' && styles.chipTextOn]}>Progression</Text>
          </Pressable>
        </View>

        {chests.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Aucun coffret pour l’instant</Text>
            <Text style={styles.emptyText}>
              Trois journées avec les cinq prières à l’heure ouvrent un premier cadeau. Le coffret se révèle alors.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {chests.map((c, i) => {
              const waiting = unopenedCount(c);
              return (
                <Pressable key={c.id} onPress={() => router.push(`/coffret/${c.id}`)} style={styles.card}>
                  <Image source={chestArt(c.title, i)} style={styles.art} contentFit="cover" />
                  <Text style={styles.title}>{c.title}</Text>
                  {c.arabicTitle ? <Text style={styles.arabic}>{c.arabicTitle}</Text> : null}
                  {waiting > 0 ? (
                    <View style={styles.wait}>
                      <Ionicons name="gift-outline" size={14} color="#b0893e" />
                      <Text style={styles.waitText}>
                        {waiting} à ouvrir
                      </Text>
                    </View>
                  ) : null}
                  <Text style={styles.meta}>{c.completed ? 'Coffret complété' : `${c.owned}/${c.total} cadeaux`}</Text>
                  <View style={styles.dots}>
                    {Array.from({ length: Math.max(c.total, 1) }, (_, slot) => (
                      <View key={slot} style={[styles.dot, slot < c.owned && styles.dotOn]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  hero: {
    height: 148,
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  back: { width: 40, height: 40, justifyContent: 'center', marginLeft: 12 },
  h1: { fontFamily: fonts.title, fontSize: 34, color: colors.greenDark, textAlign: 'center' },
  count: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, textAlign: 'center', marginTop: 4 },
  sort: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 8,
    backgroundColor: '#fffaf3',
    borderRadius: 22,
    padding: 4,
  },
  chip: { flex: 1, borderRadius: 18, paddingVertical: 10, alignItems: 'center' },
  chipOn: { backgroundColor: colors.greenDark },
  chipText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  chipTextOn: { color: '#fff' },
  empty: { margin: 20, backgroundColor: '#fffaf3', borderRadius: 18, padding: 20 },
  emptyTitle: { fontFamily: fonts.title, fontSize: 20, color: colors.greenDark },
  emptyText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, marginTop: 8, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, marginTop: 16, gap: 12 },
  card: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: '#fffaf3',
    borderRadius: 20,
    padding: 10,
    paddingBottom: 14,
  },
  art: { width: '100%', height: 124, borderRadius: 14, backgroundColor: colors.cream },
  title: { fontFamily: fonts.title, fontSize: 20, color: colors.greenDark, textAlign: 'center', marginTop: 10 },
  arabic: { fontFamily: fonts.body, fontSize: 16, color: colors.greenDark, textAlign: 'center', marginTop: 2 },
  wait: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 6 },
  waitText: { fontFamily: fonts.body, fontSize: 14, color: '#b0893e' },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 6 },
  dots: { flexDirection: 'row', gap: 4, marginTop: 8 },
  dot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#eadfcd' },
  dotOn: { backgroundColor: colors.greenDark },
});
