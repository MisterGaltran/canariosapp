import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';

interface Props {
  total: number;
  current: number; // 0-based
}

export function ProgressDots({ total, current }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            {
              backgroundColor: i <= current ? theme.colors.primary : '#E0DAC5',
              width: i === current ? 28 : 10,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginVertical: 12 },
  dot: { height: 10, borderRadius: 5 },
});
