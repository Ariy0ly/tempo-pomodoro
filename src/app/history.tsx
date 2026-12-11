import { router } from 'expo-router';
import React, { useCallback, useMemo } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import { HistoryView } from '@/components/history/history-view';

const BACK_SWIPE_DISTANCE = 56;
const BACK_SWIPE_VELOCITY = 380;

export default function HistoryScreen() {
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
      <HistoryView />
    </GestureDetector>
  );
}
