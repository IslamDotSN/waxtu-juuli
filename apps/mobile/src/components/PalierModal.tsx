import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/constants/theme';
import { track } from '@/lib/analytics';
import { prayerDay } from '@/lib/prayers';
import { computeStreaks, GOALS, goalProgress } from '@/lib/streaks';
import { usePrayer } from '@/state/PrayerContext';
import { useNow } from '@/state/useNow';

/** Écran de fête quand la série 5/5 atteint un nouveau palier. Montré une seule fois par palier. */
export default function PalierModal() {
  const { t } = useTranslation();
  const { place, log, settings, updateSettings } = usePrayer();
  const now = useNow(60_000);
  const streak = computeStreaks(log, prayerDay(place, now)).complete;
  const { reached } = goalProgress(streak);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
  }, []);

  // Série retombée : on baisse le palier fêté sans rien montrer, pour fêter à nouveau la prochaine fois.
  useEffect(() => {
    if (reached < settings.celebratedGoal) updateSettings({ celebratedGoal: reached });
  }, [reached, settings.celebratedGoal, updateSettings]);

  const visible = reached > settings.celebratedGoal;
  useEffect(() => {
    if (visible) track('Goal Reached', { goal: reached });
  }, [visible, reached]);
  const close = () => updateSettings({ celebratedGoal: reached });
  const nextGoal = GOALS.find((g) => g > reached);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={close}>
      <Celebration
        reached={reached}
        nextGoal={nextGoal}
        reduceMotion={reduceMotion}
        onClose={close}
        onShare={() => {
          track('Goal Shared', { goal: reached });
          Share.share({ message: t('palier.share', { count: reached }) }).catch(() => undefined);
        }}
      />
    </Modal>
  );
}

function Celebration({
  reached,
  nextGoal,
  reduceMotion,
  onClose,
  onShare,
}: {
  reached: number;
  nextGoal: number | undefined;
  reduceMotion: boolean;
  onClose: () => void;
  onShare: () => void;
}) {
  const { t } = useTranslation();
  const appear = useMemo(() => new Animated.Value(reduceMotion ? 1 : 0), [reduceMotion]);
  const breath = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    if (reduceMotion) {
      appear.setValue(1);
      return;
    }
    appear.setValue(0);
    breath.setValue(0);
    const intro = Animated.timing(appear, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breath, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    intro.start();
    loop.start();
    return () => {
      intro.stop();
      loop.stop();
    };
  }, [appear, breath, reached, reduceMotion]);

  const flameScale = Animated.multiply(
    appear.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
    breath.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.06] }),
  );
  const haloScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.22] });
  const haloOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.16, 0.38] });
  const ringScale = appear.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.8] });
  const ringOpacity = appear.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.35, 0] });
  const rise = (start: number, end: number) =>
    appear.interpolate({ inputRange: [start, end], outputRange: [18, 0], extrapolate: 'clamp' });
  const fade = (start: number, end: number) =>
    appear.interpolate({ inputRange: [start, end], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <View style={styles.page}>
      <View style={styles.emblem}>
        <Animated.View style={[styles.ring, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]} />
        <Animated.View style={[styles.halo, { opacity: haloOpacity, transform: [{ scale: haloScale }] }]} />
        <Animated.View style={{ opacity: fade(0, 0.45), transform: [{ scale: flameScale }] }}>
          <Ionicons name="flame" size={96} color={colors.gold} />
        </Animated.View>
      </View>
      <Animated.Text style={[styles.big, { opacity: fade(0.2, 0.55), transform: [{ translateY: rise(0.2, 0.55) }] }]}>
        {t('palier.days', { count: reached })}
      </Animated.Text>
      <Animated.Text style={[styles.title, { opacity: fade(0.35, 0.7), transform: [{ translateY: rise(0.35, 0.7) }] }]}>
        {t('palier.title')}
      </Animated.Text>
      <Animated.Text style={[styles.sub, { opacity: fade(0.45, 0.8), transform: [{ translateY: rise(0.45, 0.8) }] }]}>
        {t('palier.sub', { count: reached })}
      </Animated.Text>
      {nextGoal ? (
        <Animated.Text style={[styles.next, { opacity: fade(0.55, 0.85) }]}>{t('palier.next', { count: nextGoal })}</Animated.Text>
      ) : null}
      <Animated.View style={[styles.actions, { opacity: fade(0.7, 1), transform: [{ translateY: rise(0.7, 1) }] }]}>
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.primary}>
          <Text style={styles.primaryText}>{t('common.continue')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onShare} style={styles.secondary}>
          <Text style={styles.secondaryText}>{t('common.share')}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.greenDark, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emblem: { width: 180, height: 140, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: colors.gold,
  },
  halo: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.gold,
  },
  big: { fontFamily: fonts.title, fontSize: 64, color: '#fff', marginTop: 8 },
  title: { fontFamily: fonts.title, fontSize: 24, color: '#fff', textAlign: 'center', marginTop: 8 },
  sub: { fontFamily: fonts.body, fontSize: 17, color: '#e3f4ea', textAlign: 'center', marginTop: 8 },
  next: { fontFamily: fonts.body, fontSize: 16, color: colors.gold, marginTop: 16 },
  actions: { alignSelf: 'stretch', marginTop: 40 },
  primary: { backgroundColor: '#fff', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  primaryText: { fontFamily: fonts.body, fontSize: 18, color: colors.greenDark },
  secondary: { paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  secondaryText: { fontFamily: fonts.body, fontSize: 18, color: '#fff' },
});
