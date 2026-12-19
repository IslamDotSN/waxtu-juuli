import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../constants/theme';

export default function Conferences() {
  return (
    <View style={styles.page_container}>
      <Text style={styles.title}>Conférences</Text>
      <Text style={styles.soon}>Bientôt disponible</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page_container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  title: {
    fontFamily: fonts.title,
    fontSize: 24,
    color: colors.text,
  },
  soon: {
    fontFamily: fonts.body,
    color: colors.muted,
    marginTop: 4,
  },
});
