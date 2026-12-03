import React, { useRef } from 'react';
import { View, Animated, StyleProp, ImageStyle, ViewStyle } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

interface FadeInImageProps {
  uri: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
}

/**
 * Image that fades in once loaded — eliminates blank flash and pop-in.
 * Shared replacement for the duplicate FadeInImage in Announcements, Events, and Home.
 */
export default function FadeInImage({ uri, style, resizeMode = 'cover' }: FadeInImageProps) {
  const { theme } = useAppTheme();
  const opacity = useRef(new Animated.Value(0)).current;

  return (
    <View style={[{ backgroundColor: theme.deep, overflow: 'hidden' }, style]}>
      <Animated.Image
        source={{ uri }}
        style={[{ width: '100%', height: '100%' }, { opacity }]}
        resizeMode={resizeMode}
        onLoad={() =>
          Animated.timing(opacity, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true,
          }).start()
        }
      />
    </View>
  );
}
