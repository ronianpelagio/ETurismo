import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * Staggered entrance animation hook
 * Returns opacity and translateY values for fade-in-up effect
 * 
 * Shared replacement for duplicate useEntrance in Announcements, Events, and Home.
 * 
 * @param index - Item index in list (used for stagger delay)
 * @param duration - Animation duration in ms (default: 420)
 * @param staggerDelay - Delay per index in ms (default: 70)
 * @param maxStagger - Maximum stagger delay regardless of index (default: 6)
 */
export function useEntranceAnimation(
  index: number,
  duration = 420,
  staggerDelay = 70,
  maxStagger = 6
) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration,
      delay: Math.min(index, maxStagger) * staggerDelay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [index, duration, staggerDelay, maxStagger, v]);

  return {
    opacity: v,
    transform: [
      {
        translateY: v.interpolate({
          inputRange: [0, 1],
          outputRange: [18, 0],
        }),
      },
    ],
  };
}
