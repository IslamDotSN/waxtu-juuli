import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import IslamIcon from '../assets/Icons';
import { colors, fonts } from '../constants/theme';
import { formatTime } from '../lib/dates';
import { PRAYER_INFO, PrayerWindow, windowState } from '../lib/prayers';
import { PrayerStatus } from '../lib/streaks';

type Props = {
  window: PrayerWindow;
  status: PrayerStatus | undefined;
  now: Date;
  onChange: (status: PrayerStatus | null) => void;
};

const STATUS_LABEL: Record<PrayerStatus, string> = {
  on_time: "À l'heure",
  late: 'En retard',
  missed: 'Pas prié',
};

const STATUS_COLORS: Record<PrayerStatus, { fg: string; bg: string }> = {
  on_time: { fg: colors.green, bg: colors.greenSoft },
  late: { fg: colors.orange, bg: colors.orangeSoft },
  missed: { fg: colors.red, bg: colors.redSoft },
};

export default function PrayItem({ window, status, now, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const info = PRAYER_INFO[window.id];
  const state = windowState(window, now);
  const isOpen = state === 'open';

  // Pendant la plage, on ne peut dire que « j'ai prié à l'heure ».
  // Une fois la plage passée, on peut aussi rattraper : en retard ou pas prié.
  const choices: PrayerStatus[] = isOpen ? ['on_time'] : ['on_time', 'late', 'missed'];

  const choose = (s: PrayerStatus) => {
    onChange(s === status ? null : s);
    setEditing(false);
  };

  let action: React.ReactNode;
  if (state === 'upcoming') {
    action = <Text style={styles.upcoming}>À venir</Text>;
  } else if (status && !editing) {
    const c = STATUS_COLORS[status];
    action = (
      <Pressable
        onPress={() => setEditing(true)}
        style={[styles.badge, { backgroundColor: c.bg }]}
        accessibilityLabel={`${info.name} : ${STATUS_LABEL[status]}. Modifier`}>
        <Text style={[styles.badgeText, { color: c.fg }]}>{STATUS_LABEL[status]}</Text>
      </Pressable>
    );
  } else if (isOpen && !editing) {
    action = (
      <Pressable onPress={() => choose('on_time')} style={styles.primary}>
        <Text style={styles.primaryText}>J’ai prié</Text>
      </Pressable>
    );
  } else {
    action = (
      <View style={styles.choices}>
        {choices.map((s) => (
          <Pressable
            key={s}
            onPress={() => choose(s)}
            style={[
              styles.choice,
              { borderColor: STATUS_COLORS[s].fg },
              s === status && { backgroundColor: STATUS_COLORS[s].bg },
            ]}>
            <Text style={[styles.choiceText, { color: STATUS_COLORS[s].fg }]}>{STATUS_LABEL[s]}</Text>
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <View style={[styles.prayItem, isOpen && styles.prayItemOpen]}>
      <View style={styles.row}>
        <View style={styles.info}>
          <IslamIcon name={info.icon} size={35} color={isOpen ? colors.green : '#000'} />
          <View style={{ marginLeft: 8 }}>
            <Text style={styles.prayname}>{info.name}</Text>
            <Text style={styles.range}>
              {formatTime(window.start)} – {formatTime(window.end)}
            </Text>
          </View>
        </View>
        <Text style={styles.time_text}>{formatTime(window.start)}</Text>
      </View>
      <View style={styles.actionRow}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  prayItem: {
    padding: 10,
    borderBottomWidth: 2,
    borderColor: colors.border,
  },
  prayItemOpen: {
    backgroundColor: '#f6fbf8',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prayname: {
    fontSize: 18,
    fontFamily: fonts.body,
    color: colors.text,
  },
  range: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.muted,
  },
  time_text: {
    fontSize: 25,
    fontFamily: fonts.title,
    color: colors.text,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  upcoming: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 13,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  badgeText: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  primary: {
    backgroundColor: colors.green,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  primaryText: {
    color: '#fff',
    fontFamily: fonts.body,
    fontSize: 15,
  },
  choices: {
    flexDirection: 'row',
    gap: 6,
  },
  choice: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  choiceText: {
    fontFamily: fonts.body,
    fontSize: 13,
  },
});
