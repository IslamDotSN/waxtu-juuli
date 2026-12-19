import { Pressable, StyleSheet, Text, View } from 'react-native';

import IslamIcon from '../assets/Icons';
import { fonts } from '../constants/theme';

type Props = {
  city: string | null;
  onLocate?: () => void;
};

export default function Header({ city, onLocate }: Props) {
  return (
    <View style={styles.header_container}>
      <View style={styles.head_bar}>
        <Pressable onPress={onLocate} hitSlop={12} accessibilityLabel="Mettre à jour ma position">
          <Text style={styles.city}>{city ?? 'Ma position'}</Text>
        </Pressable>
        <IslamIcon name="qibla" size={36} color="#fff" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header_container: {
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  head_bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  city: {
    color: '#fff',
    fontFamily: fonts.body,
    fontSize: 16,
  },
});
