import { useEffect, useMemo } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

const CLOSED = require('../../assets/images/coffret-ferme.png');
const OPEN = require('../../assets/images/coffret-ouvert.png');

type Props = {
  opened: boolean;
  opening: boolean;
  reduceMotion: boolean;
  size?: number;
};

/** Coffret illustré : fermé tant que le cadeau n'est pas ouvert, puis ouvert avec une lumière douce. */
export default function TreasureChestModel({ opened, opening, reduceMotion, size = 220 }: Props) {
  const breath = useMemo(() => new Animated.Value(0), []);
  const reveal = useMemo(() => new Animated.Value(opened ? 1 : 0), [opened]);

  useEffect(() => {
    if (reduceMotion) {
      breath.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breath, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breath, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      reveal.setValue(opened ? 1 : 0);
      return;
    }
    Animated.timing(reveal, {
      toValue: opened ? 1 : 0,
      duration: opening || opened ? 900 : 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [opened, opening, reduceMotion, reveal]);

  const floatY = breath.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View style={{ transform: [{ translateY: reduceMotion ? 0 : floatY }] }}>
        <Animated.View style={{ opacity: reveal.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}>
          <Image source={CLOSED} style={{ width: size, height: size }} resizeMode="contain" />
        </Animated.View>
        <Animated.View style={[styles.open, { opacity: reveal, transform: [{ scale: reveal.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }]}>
          <Image source={OPEN} style={{ width: size, height: size }} resizeMode="contain" />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  open: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
});
