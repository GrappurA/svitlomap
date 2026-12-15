// Pure sizes for keeping a panel above the on-screen keyboard. Phones open the keyboard over
// the page without shrinking it; only the "visual viewport" says what is still visible.

export interface ViewportSizes {
  pageHeight: number;      // the page the panels are pinned to
  visibleHeight: number;   // what the keyboard leaves
  visibleTop: number;      // how far down the page the visible part starts
  scale: number;           // pinch zoom
}

/** Smaller gaps are browser bars coming and going, not a keyboard. */
const MIN_KEYBOARD = 120;

export interface KeyboardSpace { bottom: number; height: number }

/** Where a panel's bottom goes and how tall it may be; null while no keyboard is open. */
export function keyboardSpace(sizes: ViewportSizes): KeyboardSpace | null {
  const { pageHeight, visibleHeight, visibleTop, scale } = sizes;
  if (scale > 1.01) return null; // zoomed in: the visible part is small for another reason
  if (pageHeight - visibleHeight < MIN_KEYBOARD) return null;
  const bottom = Math.max(0, Math.round(pageHeight - visibleTop - visibleHeight));
  return { bottom, height: Math.round(visibleHeight) };
}

export interface Span { top: number; bottom: number }

/**
 * How far to scroll a panel (down is positive) so the field and its submit button both show.
 * If both cannot fit, or the field has no button, the field goes to the top of the panel.
 */
export function fieldScroll(panel: Span, field: Span, button: Span | null): number {
  const toTop = field.top - panel.top;
  if (!button) return toTop;
  const top = Math.min(field.top, button.top);
  const bottom = Math.max(field.bottom, button.bottom);
  if (bottom - top > panel.bottom - panel.top) return toTop;
  if (top < panel.top) return top - panel.top;
  return Math.max(0, bottom - panel.bottom);
}
