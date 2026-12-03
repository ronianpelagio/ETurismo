import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { useAppTheme } from '../context/ThemeContext';
import { spacing, fontSize, borderRadius } from '../constants/spacing';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  const { theme } = useAppTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing['4xl'],
      gap: spacing.md,
    },
    iconWrapper: {
      width: 72,
      height: 72,
      borderRadius: borderRadius.full,
      backgroundColor: theme.goldSoft,
      borderWidth: 1,
      borderColor: theme.borderGold,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.sm,
    },
    title: {
      fontSize: fontSize.lg,
      fontWeight: '800',
      color: theme.ink,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    description: {
      fontSize: fontSize.sm,
      color: theme.inkDim,
      textAlign: 'center',
      lineHeight: 20,
      marginBottom: spacing.lg,
      maxWidth: 280,
    },
  });

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconWrapper}>
        <Ionicons name={icon} size={34} color={theme.gold} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {onAction && actionLabel && (
        <Button title={actionLabel} onPress={onAction} />
      )}
    </View>
  );
}
