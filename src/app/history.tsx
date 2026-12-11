import { router } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { HistoryCalendarCard } from '@/components/history/history-calendar-card';
import { TagDistributionCard } from '@/components/history/tag-distribution-card';
import { TimeDistributionCard } from '@/components/history/time-distribution-card';
import { TEMPO_COLORS, TEMPO_FONTS } from '@/constants/moods';
import { useSessions } from '@/context/session-context';
import { formatLocalDateKey } from '@/utils/history-stats';

const BACK_SWIPE_DISTANCE = 56;
const BACK_SWIPE_VELOCITY = 380;

export default function HistoryScreen() {
  const { sessions } = useSessions();
  const initialDate = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(() =>
    formatLocalDateKey(initialDate)
  );

  const handlePrevMonth = useCallback(() => {
    setViewMonth((prevMonth) => {
      if (prevMonth === 0) {
        setViewYear((y) => y - 1);
        return 11;
      }
      return prevMonth - 1;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setViewMonth((prevMonth) => {
      if (prevMonth === 11) {
        setViewYear((y) => y + 1);
        return 0;
      }
      return prevMonth + 1;
    });
  }, []);

  const goBackHome = useCallback(() => {
    router.back();
  }, []);

  const backSwipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-24, 100000])
        .failOffsetY([-16, 16])
        .onEnd((event) => {
          'worklet';
          if (
            event.translationX < -BACK_SWIPE_DISTANCE ||
            (event.translationX < -20 && event.velocityX < -BACK_SWIPE_VELOCITY)
          ) {
            scheduleOnRN(goBackHome);
          }
        }),
    [goBackHome]
  );

  return (
    <GestureDetector gesture={backSwipeGesture}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>
          <HistoryCalendarCard
            sessions={sessions}
            year={viewYear}
            month={viewMonth}
            selectedDateKey={selectedDateKey}
            onSelectDateKey={setSelectedDateKey}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
          />

          <TimeDistributionCard
            sessions={sessions}
            selectedDateKey={selectedDateKey}
          />

          <TagDistributionCard sessions={sessions} />

          <Text style={styles.hint}>Slide left to return</Text>
        </ScrollView>
      </SafeAreaView>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: TEMPO_COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 18,
  },
  hint: {
    fontFamily: TEMPO_FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    color: '#5C5C57',
    textAlign: 'center',
    marginTop: 4,
  },
});
