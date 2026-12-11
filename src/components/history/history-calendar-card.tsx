import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MOODS, TEMPO_COLORS, TEMPO_FONTS, type MoodId } from '@/constants/moods';
import type { SessionRecord } from '@/context/session-context';
import { buildDateKey, getMonthDayMoodMap } from '@/utils/history-stats';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

interface HistoryCalendarCardProps {
  sessions: readonly SessionRecord[];
  year: number;
  month: number;
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

function getMoodColors(moodId: MoodId) {
  return MOODS.find((item) => item.id === moodId) ?? MOODS[0];
}

function ArrowIcon({ direction, color }: { direction: 'left' | 'right'; color: string }) {
  const path =
    direction === 'left'
      ? 'M11 4L5 10L11 16M6 10H16'
      : 'M9 4L15 10L9 16M14 10H4';

  return (
    <Svg width={16} height={16} viewBox="0 0 20 20" fill="none">
      <Path
        d={path}
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HistoryCalendarCard({
  sessions,
  year,
  month,
  selectedDateKey,
  onSelectDateKey,
  onPrevMonth,
  onNextMonth,
}: HistoryCalendarCardProps) {
  const currentYear = new Date().getFullYear();
  const monthTitle =
    year === currentYear ? MONTH_NAMES[month] : `${MONTH_NAMES[month]} ${year}`;

  const dayMoodMap = useMemo(
    () => getMonthDayMoodMap(sessions, year, month),
    [sessions, year, month]
  );

  const rows = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const grouped: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      grouped.push(cells.slice(i, i + 7));
    }
    return grouped;
  }, [year, month]);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.monthTitle}>{monthTitle}</Text>

        <View style={styles.arrowGroup}>
          <Pressable
            onPress={onPrevMonth}
            hitSlop={9}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            style={({ pressed }) => [styles.arrowOutlined, pressed && styles.pressed]}>
            <ArrowIcon direction="left" color={TEMPO_COLORS.ink} />
          </Pressable>

          <Pressable
            onPress={onNextMonth}
            hitSlop={9}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            style={({ pressed }) => [styles.arrowFilled, pressed && styles.pressed]}>
            <ArrowIcon direction="right" color={TEMPO_COLORS.background} />
          </Pressable>
        </View>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((day, index) => (
          <View key={`${day}-${index}`} style={styles.weekdayCell}>
            <Text style={styles.weekdayLabel}>{day}</Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {rows.map((row, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.gridRow}>
            {row.map((dayNumber, colIndex) => {
              if (dayNumber === null) {
                return <View key={`empty-${rowIndex}-${colIndex}`} style={styles.dayCell} />;
              }

              const dateKey = buildDateKey(year, month, dayNumber);
              const moodId = dayMoodMap[dayNumber];
              const isSelected = dateKey === selectedDateKey;
              const moodTheme = moodId ? getMoodColors(moodId) : null;

              return (
                <View key={dateKey} style={styles.dayCell}>
                  <Pressable
                    onPress={() => onSelectDateKey(dateKey)}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={`${MONTH_NAMES[month]} ${dayNumber}${moodTheme ? `, ${moodTheme.label}` : ''}`}
                    style={({ pressed }) => [
                      styles.dayCircle,
                      isSelected && styles.dayCircleSelected,
                      pressed && styles.pressed,
                    ]}>
                    {moodTheme ? (
                      <LinearGradient
                        colors={[moodTheme.orbLight, moodTheme.orb, moodTheme.orbDeep]}
                        locations={[0, 0.5, 1]}
                        start={{ x: 0.5, y: 0 }}
                        end={{ x: 0.5, y: 1 }}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <View style={styles.emptyCircleFill} />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  monthTitle: {
    fontFamily: TEMPO_FONTS.serifRegular,
    fontSize: 22,
    lineHeight: 28,
    color: TEMPO_COLORS.ink,
  },
  arrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  arrowOutlined: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.2,
    borderColor: TEMPO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowFilled: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: TEMPO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekdayLabel: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    color: TEMPO_COLORS.ink,
  },
  grid: {
    gap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
  },
  dayCircle: {
    width: '100%',
    maxWidth: 38,
    aspectRatio: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  dayCircleSelected: {
    borderWidth: 1.5,
    borderColor: TEMPO_COLORS.ink,
  },
  emptyCircleFill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
