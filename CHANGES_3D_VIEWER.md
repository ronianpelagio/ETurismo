# 3D Viewer Updates

## Summary
Updated the 3D artifact viewer in both Home and QRScanner pages with:
1. **Lighter theme** - Changed from dark (#100e0b) to a warm light gradient (#f5f1e8 to #e8dcc8)
2. **Building animation** - Models now reveal from bottom to top as they load using CSS clip-path

## Changes Made

### Both Files (Home.tsx & QRScanner.tsx)

#### 1. HTML WebView Background
- **Before**: Dark background `#100e0b`
- **After**: Light gradient `linear-gradient(135deg, #f5f1e8 0%, #e8dcc8 100%)`

#### 2. Building Animation
Added CSS clip-path animation in the model-viewer HTML:
```css
model-viewer {
  clip-path: inset(0 0 0 0);
  transition: clip-path 0.3s ease-out;
}
```

JavaScript dynamically updates the clip as model loads:
```javascript
function updateBuildingEffect(progress) {
  const clipBottom = Math.max(0, 100 - progress);
  viewer.style.clipPath = 'inset(0 0 ' + clipBottom + '% 0)';
}
```

This creates a "building from bottom to top" reveal effect tied to actual load progress (0-100%).

#### 3. UI Color Updates

**Loading Overlay:**
- Background: `rgba(245,241,232,0.92)` (semi-transparent light)
- Card: White `#fff` with soft shadow
- Text: Dark `#1a1510` for readability on light background
- Progress track: `rgba(0,0,0,0.08)` (subtle gray)
- Positioned at bottom instead of center for better UX

**Header Bar:**
- Background: `rgba(245,241,232,0.88)` (translucent light)
- Title text: Dark `#1a1510`
- Close button: White background `rgba(255,255,255,0.9)` with shadow
- Close icon: Dark `#1a1510`

**Interaction Hint:**
- Background: `rgba(26,21,16,0.85)` (dark for contrast)
- Text: White `#fff`
- Border: Gold with shadow for depth

**Error State:**
- Text color: Dark `#1a1510` on light background

## Visual Flow

1. **Initial state (0%)**: Model is completely clipped (invisible)
2. **Loading (1-99%)**: Model gradually reveals from bottom to top, following load percentage
3. **Loaded (100%)**: Full model visible, loading card fades out
4. **User can interact**: Drag to rotate, pinch to zoom

## Files Modified
- `src/screens/main/Home.tsx`
- `src/screens/main/QRScanner.tsx`

## Testing
- ✅ TypeScript compilation passes
- ✅ No breaking changes to existing functionality
- ✅ Both Home and QRScanner pages updated consistently
