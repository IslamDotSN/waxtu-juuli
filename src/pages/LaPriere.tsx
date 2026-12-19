import { useMemo, useState } from 'react';
import { ImageBackground, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Header from '../components/Header';
import PraysList from '../components/PraysList';
import StreakCard from '../components/StreakCard';
import { colors, fonts } from '../constants/theme';
import { addDays, formatCountdown } from '../lib/dates';
import { getPrayerWindows, nextPrayer, PRAYER_INFO, prayerDay } from '../lib/prayers';
import { computeStreaks } from '../lib/streaks';
import { usePrayer } from '../state/PrayerContext';
import { useNow } from '../state/useNow';

// On peut revenir jusqu'à une semaine en arrière pour corriger un oubli.
const MAX_PAST_DAYS = 7;

export default function LaPriere() {
  const insets = useSafeAreaInsets();
  const { place, log, refreshLocation } = usePrayer();
  const now = useNow();
  const [offset, setOffset] = useState(0);
  const today = prayerDay(place, now);
  const day = addDays(today, offset);
  const dayStamp = day.toDateString();
  // Les heures ne changent qu'avec le jour ou la position : pas besoin de les recalculer chaque seconde.
  const windows = useMemo(() => getPrayerWindows(place, day), [place, dayStamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = nextPrayer(place, now);
  const streaks = computeStreaks(log, today);

  return (
    <ScrollView style={styles.page_container} contentContainerStyle={{ paddingBottom: 24 }}>
      <ImageBackground source={require('../assets/img/krus.jpg')} style={styles.hero} resizeMode="cover">
        <View style={[styles.overlay, { paddingTop: insets.top }]}>
          <Header city={place.city} onLocate={() => refreshLocation().catch(() => undefined)} />
          <View style={styles.nextpray}>
            <Text style={styles.nextpray_title}>PROCHAINE PRIÈRE DANS</Text>
            <Text style={styles.nextpray_remain}>{formatCountdown(next.start.getTime() - now.getTime())}</Text>
            <Text style={styles.nextpray_name}>{PRAYER_INFO[next.id].name.toUpperCase()}</Text>
          </View>
        </View>
      </ImageBackground>

      <View style={styles.streaks}>
        <StreakCard
          title="Série 5/5"
          subtitle="Les 5 prières faites"
          days={streaks.complete}
          color={colors.green}
        />
        <StreakCard
          title="Série régularité"
          subtitle="Les 5 prières dans leur temps"
          days={streaks.regular}
          color={colors.orange}
        />
      </View>

      <PraysList
        day={day}
        windows={windows}
        now={now}
        onPrev={offset > -MAX_PAST_DAYS ? () => setOffset(offset - 1) : undefined}
        onNext={offset < 0 ? () => setOffset(offset + 1) : undefined}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page_container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  hero: {
    width: '100%',
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,.45)',
    paddingBottom: 24,
  },
  nextpray: {
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 24,
  },
  nextpray_name: {
    color: '#fff',
    fontFamily: fonts.title,
    fontSize: 35,
    lineHeight: 42,
  },
  nextpray_remain: {
    color: '#fff',
    fontFamily: fonts.body,
    fontSize: 50,
    lineHeight: 58,
  },
  nextpray_title: {
    color: '#fff',
    fontFamily: fonts.body,
    fontSize: 13,
  },
  streaks: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
  },
});
