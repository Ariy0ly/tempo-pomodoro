import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { MOODS, TEMPO_COLORS, TEMPO_FONTS, type MoodId } from '@/constants/moods';
import type { SessionRecord } from '@/context/session-context';
import { getHourlyDistribution } from '@/utils/history-stats';

interface TimeDistributionCardProps {
  sessions: readonly SessionRecord[];
  selectedDateKey: string;
}

const CHART_HEIGHT = 124;

function getMoodColors(moodId: MoodId) {
  return MOODS.find((item) => item.id === moodId) ?? MOODS[0];
}

export function TimeDistributionCard({
  sessions,
  selectedDateKey,
}: TimeDistributionCardProps) {
  const slots = useMemo(
    () => getHourlyDistribution(sessions, selectedDateKey),
    [sessions, selectedDateKey]
  );

  const maxSlotMinutes = useMemo(
    () => slots.reduce((max, slot) => Math.max(max, slot.minutes), 0),
    [slots]
  );

  const yMax = maxSlotMinutes > 25 ? Math.ceil(maxSlotMinutes / 5) * 5 : 25;
  const yMid = Math.round(yMax * 0.6);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Time Distribution</Text>
      <View style={styles.divider} />

      <View style={styles.chartBody}>
        <View style={[styles.yAxis, { height: CHART_HEIGHT }]}>
          <Text style={styles.axisLabel}>{yMax}</Text>
          <Text style={styles.axisLabel}>{yMid}</Text>
          <Text style={styles.axisLabel}>0 M</Text>
        </View>

        <View style={styles.plotColumn}>
          <View style={[styles.barsRow, { height: CHART_HEIGHT }]}>
            {slots.map((slot) => {
              const barHeight =
                slot.minutes > 0
                  ? Math.max(8, Math.round((slot.minutes / yMax) * (CHART_HEIGHT - 8)))
                  : 0;
              const moodTheme = slot.moodId ? getMoodColors(slot.moodId) : null;

              return (
                <View key={slot.hour} style={styles.barSlot}>
                  {barHeight > 0 && moodTheme ? (
                    <View style={[styles.barContainer, { height: barHeight }]}>
                      <LinearGradient
                        colors={[moodTheme.orbLight, moodTheme.orb, moodTheme.orbDeep]}
                        locations={[0, 0.5, 1]}
                        start={{ x: 0.5, y: 0 }}
                        end={{ x: 0.5, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          <Svg width="100%" height={2}>
            <Line
              x1="0"
              y1="1"
              x2="100%"
              y2="1"
              stroke={TEMPO_COLORS.ink}
              strokeWidth={1.2}
              strokeDasharray="4 4"
            />
          </Svg>

          <View style={styles.xAxisRow}>
            <Text style={styles.axisLabel}>00:00</Text>
            <Text style={styles.axisLabel}>12:00</Text>
            <Text style={styles.axisLabel}>23:00</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#E9E6E0',
    borderRadius: 24,
    padding: 20,
  },
  cardTitle: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 20,
    lineHeight: 26,
    color: TEMPO_COLORS.ink,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(23, 23, 22, 0.16)',
    marginTop: 10,
    marginBottom: 18,
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  yAxis: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    minWidth: 26,
  },
  axisLabel: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 11,
    lineHeight: 14,
    color: TEMPO_COLORS.ink,
  },
  plotColumn: {
    flex: 1,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    paddingBottom: 2,
  },
  barSlot: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barContainer: {
    width: '100%',
    maxWidth: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    overflow: 'hidden',
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
});
