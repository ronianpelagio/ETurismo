import React, {
  createContext, forwardRef, useCallback, useContext, useEffect, useRef,
} from 'react';
import {
  AccessibilityInfo, Animated, Dimensions, Easing, ImageSourcePropType,
  LayoutAnimation, Platform, ScrollView, ScrollViewProps, StyleProp,
  TouchableOpacity, TouchableOpacityProps, UIManager, View, ViewStyle,
} from 'react-native';
import type { HostInstance } from 'react-native';

// ─────────────────────────────────────────────────────────────────────────────
// Motion kit — the same motion language as the Home page, packaged so every
// screen can reuse it. Everything respects the OS "Reduce Motion" setting.
//
//   Enter            staggered fade + slide on mount (above-the-fold content)
//   Reveal           same, but waits until scrolled into view (inside RevealScrollView)
//   RevealScrollView ScrollView that drives <Reveal> children
//   HeroBackdrop     background image that settles from a slight zoom
//   Press            TouchableOpacity with a springy press-scale
//   Pop              spring-in scale (icons, badges, checkmarks); re-pops on `trigger`
//   Breathe / Float  gentle ambient loops
//   GrowLine         divider line that draws outward from the centre
//   Shimmer          skeleton pulse
//   ProgressFill     progress bar fill that animates to its value
//   useShake         error shake for forms
//   animateLayout    smooth height change for accordions / conditional rows
// ─────────────────────────────────────────────────────────────────────────────

if (Platform.OS === 'android') {
  try { UIManager.setLayoutAnimationEnabledExperimental?.(true); } catch (_) {}
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
type ScrollViewRef = React.ElementRef<typeof ScrollView>;
// HostInstance is the native view handle (has measureInWindow, etc.).
// If your React Native version is older than 0.80 and doesn't export it, use:
//   type ViewRef = React.ElementRef<typeof View>;
type ViewRef = HostInstance;

export function useReduceMotion(): boolean {
  const [reduce, setReduce] = React.useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

export function animateLayout(): void {
  LayoutAnimation.configureNext(
    LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity),
  );
}

type From = 'bottom' | 'top' | 'left' | 'right' | 'zoom' | 'fade';

function entranceStyle(progress: Animated.Value, from: From, distance: number): object {
  const range = { inputRange: [0, 1], outputRange: [distance, 0] };
  switch (from) {
    case 'left':  return { opacity: progress, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-distance, 0] }) }] };
    case 'right': return { opacity: progress, transform: [{ translateX: progress.interpolate(range) }] };
    case 'top':   return { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-distance, 0] }) }] };
    case 'zoom':  return { opacity: progress, transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] };
    case 'fade':  return { opacity: progress };
    default:      return { opacity: progress, transform: [{ translateY: progress.interpolate(range) }] };
  }
}

// ── Enter ────────────────────────────────────────────────────────────────────
export function Enter({
  children, index = 0, delay = 0, from = 'bottom', distance = 22, duration = 480, style,
}: {
  children?: React.ReactNode;
  index?: number;
  delay?: number;
  from?: From;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}): React.ReactElement {
  const reduce = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(progress, {
      toValue: 1, duration, delay: delay + Math.min(index, 8) * 70,
      easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, []);
  return (
    <Animated.View style={[style, !reduce && entranceStyle(progress, from, distance)]}>
      {children}
    </Animated.View>
  );
}

// ── Reveal + RevealScrollView ────────────────────────────────────────────────
const RevealContext = createContext<Set<() => void> | null>(null);

export const RevealScrollView = forwardRef<ScrollViewRef, ScrollViewProps>(function RevealScrollView(props, ref): React.ReactElement {
  const checks = useRef(new Set<() => void>()).current;
  const run = useCallback(() => checks.forEach(c => c()), [checks]);
  return (
    <RevealContext.Provider value={checks}>
      <ScrollView
        ref={ref}
        scrollEventThrottle={16}
        {...props}
        onScroll={e => { run(); props.onScroll?.(e); }}
        onContentSizeChange={(w, h) => { run(); props.onContentSizeChange?.(w, h); }}
      />
    </RevealContext.Provider>
  );
});

export function Reveal({
  children, index = 0, delay = 0, from = 'bottom', distance = 26, duration = 520, style,
}: {
  children?: React.ReactNode;
  index?: number;
  delay?: number;
  from?: From;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}): React.ReactElement {
  const registry = useContext(RevealContext);
  const reduce = useReduceMotion();
  const viewRef = useRef<ViewRef>(null);
  const shown = useRef(false);
  const progress = useRef(new Animated.Value(0)).current;

  const play = useCallback(() => {
    shown.current = true;
    Animated.timing(progress, {
      toValue: 1, duration, delay: delay + Math.min(index, 6) * 70,
      easing: Easing.out(Easing.cubic), useNativeDriver: true,
    }).start();
  }, [delay, duration, index, progress]);

  const check = useCallback(() => {
    if (shown.current) return;
    viewRef.current?.measureInWindow((_x: number, y: number, _w: number, height: number) => {
      if (shown.current || !height || y > SCREEN_HEIGHT - 60) return;
      play();
    });
  }, [play]);

  useEffect(() => {
    if (!registry) { play(); return; }
    registry.add(check);
    const t = setTimeout(check, 400);
    return () => { clearTimeout(t); registry.delete(check); };
  }, [registry, check, play]);

  return (
    <View ref={viewRef} collapsable={false} onLayout={check} style={style}>
      <Animated.View style={reduce ? undefined : entranceStyle(progress, from, distance)}>
        {children}
      </Animated.View>
    </View>
  );
}

// ── HeroBackdrop ─────────────────────────────────────────────────────────────
export function HeroBackdrop({
  source, imageOpacity = 0.1, style, children,
}: {
  source: ImageSourcePropType;
  imageOpacity?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}): React.ReactElement {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1.18)).current;
  useEffect(() => {
    const anim = Animated.timing(scale, {
      toValue: 1, duration: 2400, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, []);
  return (
    <View style={[style, { overflow: 'hidden' }]}>
      <Animated.Image
        source={source}
        resizeMode="cover"
        fadeDuration={0}
        style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          opacity: imageOpacity, transform: [{ scale: reduce ? 1 : scale }],
        }}
      />
      {children}
    </View>
  );
}

// ── Press ────────────────────────────────────────────────────────────────────
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function Press({
  style, scaleTo = 0.96, onPressIn, onPressOut, children, ...rest
}: TouchableOpacityProps & { scaleTo?: number }): React.ReactElement {
  const scale = useRef(new Animated.Value(1)).current;
  const go = (v: number): void => {
    Animated.spring(scale, { toValue: v, useNativeDriver: true, tension: 300, friction: 12 }).start();
  };
  return (
    <AnimatedTouchable
      activeOpacity={0.85}
      {...rest}
      onPressIn={e => { go(scaleTo); onPressIn?.(e); }}
      onPressOut={e => { go(1); onPressOut?.(e); }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedTouchable>
  );
}

// ── Pop ──────────────────────────────────────────────────────────────────────
export function Pop({
  children, delay = 0, from = 0.55, trigger, style,
}: {
  children?: React.ReactNode;
  delay?: number;
  from?: number;
  trigger?: unknown;
  style?: StyleProp<ViewStyle>;
}): React.ReactElement {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(from)).current;
  const first = useRef(true);
  useEffect(() => {
    scale.setValue(from);
    const anim = Animated.spring(scale, {
      toValue: 1, delay: first.current ? delay : 0, useNativeDriver: true, tension: 170, friction: 8,
    });
    first.current = false;
    anim.start();
    return () => anim.stop();
  }, [trigger]);
  return <Animated.View style={[style, !reduce && { transform: [{ scale }] }]}>{children}</Animated.View>;
}

// ── Ambient loops ────────────────────────────────────────────────────────────
export function Breathe({
  children, active = true, amount = 0.06, duration = 1600, style,
}: {
  children?: React.ReactNode;
  active?: boolean;
  amount?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}): React.ReactElement {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active || reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => { loop.stop(); v.setValue(0); };
  }, [active, reduce]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + amount] });
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

export function Float({
  children, active = true, distance = 5, style,
}: {
  children?: React.ReactNode;
  active?: boolean;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}): React.ReactElement {
  const reduce = useReduceMotion();
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active || reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue: -distance, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(y, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => { loop.stop(); y.setValue(0); };
  }, [active, reduce]);
  return <Animated.View style={[style, { transform: [{ translateY: y }] }]}>{children}</Animated.View>;
}

// ── GrowLine ─────────────────────────────────────────────────────────────────
export function GrowLine({ style, delay = 0 }: { style?: StyleProp<ViewStyle>; delay?: number }): React.ReactElement {
  const reduce = useReduceMotion();
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(w, {
      toValue: 1, duration: 700, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, []);
  return <Animated.View style={[style, !reduce && { transform: [{ scaleX: w }] }]} />;
}

// ── Shimmer (skeleton) ───────────────────────────────────────────────────────
export function Shimmer({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }): React.ReactElement {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.9] });
  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}

// ── Shake ────────────────────────────────────────────────────────────────────
export function useShake(): { shake: () => void; shakeStyle: { transform: { translateX: Animated.Value }[] } } {
  const x = useRef(new Animated.Value(0)).current;
  const shake = useCallback(() => {
    const step = (toValue: number) => Animated.timing(x, { toValue, duration: 55, useNativeDriver: true });
    Animated.sequence([step(10), step(-10), step(7), step(-7), step(3), step(0)]).start();
  }, [x]);
  return { shake, shakeStyle: { transform: [{ translateX: x }] } };
}

// ── ProgressFill ─────────────────────────────────────────────────────────────
export function ProgressFill({
  pct, style, duration = 900, delay = 300,
}: { pct: number; style?: StyleProp<ViewStyle>; duration?: number; delay?: number }): React.ReactElement {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.timing(v, {
      toValue: Math.max(0, Math.min(pct, 100)),
      duration: reduce ? 0 : duration, delay: reduce ? 0 : delay,
      easing: Easing.out(Easing.cubic), useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [pct, reduce]);
  const width = v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });
  return <Animated.View style={[style, { width }]} />;
}