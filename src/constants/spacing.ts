/**
 * Spacing Scale
 * 
 * Based on 4px grid for consistent layout spacing.
 * Use these instead of arbitrary pixel values.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
} as const;

export type Spacing = typeof spacing[keyof typeof spacing];

/**
 * Border Radius Scale
 */
export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  '3xl': 32,
  full: 9999,
} as const;

export type BorderRadius = typeof borderRadius[keyof typeof borderRadius];

/**
 * Font Size Scale
 * 
 * Standardized type scale to replace inconsistent sizes (8.5, 9.5, 10.5, 11.5, etc.)
 */
export const fontSize = {
  xs: 10,    // Labels, micro-copy
  sm: 12,    // Captions, metadata
  base: 14,  // Body text
  md: 16,    // Prominent body
  lg: 18,    // Subheadings
  xl: 20,    // Section headers
  '2xl': 24, // Page titles
  '3xl': 28, // Hero headings
  '4xl': 32, // Large heroes
} as const;

export type FontSize = typeof fontSize[keyof typeof fontSize];

/**
 * Line Height Scale
 */
export const lineHeight = {
  tight: 1.2,   // Headings
  normal: 1.5,  // Body
  relaxed: 1.7, // Long-form
} as const;

export type LineHeight = typeof lineHeight[keyof typeof lineHeight];

/**
 * Minimum Touch Target Size (iOS Human Interface Guidelines)
 */
export const MINIMUM_TOUCH_TARGET = 44;
