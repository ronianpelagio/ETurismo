import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../context/ThemeContext';

interface ExpandableTextProps {
  text: string;
  lines?: number;
  accentColor?: string;
  textStyle?: object;
}

/**
 * Text that truncates to N lines with "Read more" / "Show less" toggle.
 * Shared replacement for duplicate ExpandableText in Announcements, Events, and Home.
 */
export default function ExpandableText({
  text,
  lines = 3,
  accentColor,
  textStyle,
}: ExpandableTextProps) {
  const { theme } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  
  const color = accentColor || theme.gold;

  return (
    <View style={{ width: '100%', alignSelf: 'stretch' }}>
      <Text
        style={[
          {
            width: '100%',
            alignSelf: 'stretch',
            fontSize: 13,
            lineHeight: 20,
            color: theme.inkMid,
            textAlign: 'justify',
          },
          textStyle,
        ]}
        numberOfLines={expanded ? undefined : lines}
        onTextLayout={(e) => {
          if (!expanded) setTruncated(e.nativeEvent.lines.length >= lines);
        }}
      >
        {text}
      </Text>
      {(truncated || expanded) && (
        <TouchableOpacity
          onPress={() => setExpanded((v) => !v)}
          activeOpacity={0.7}
          style={{
            marginTop: 6,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            alignSelf: 'flex-start',
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '800', color }}>
            {expanded ? 'Show less' : 'Read more'}
          </Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={13}
            color={color}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}
