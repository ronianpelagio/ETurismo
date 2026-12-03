/**
 * Z-Index Scale
 * 
 * Maintains consistent stacking order across the app.
 * Always use these constants instead of arbitrary z-index values.
 */
export const zIndex = {
  base: 0,
  dropdown: 10,
  stickyHeader: 20,
  overlay: 50,
  drawer: 80,
  modalBackdrop: 90,
  modal: 100,
  modalContent: 110,
  popover: 150,
  toast: 200,
  tooltip: 210,
  loadingOverlay: 300,
  appIntro: 400,
} as const;

export type ZIndex = typeof zIndex[keyof typeof zIndex];
