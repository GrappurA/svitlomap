// Pure RGBA pixels for the striped building pattern: diagonal bands, one per status colour.

/** Band width in image pixels; with pixelRatio 2 that is 4 CSS pixels. */
export const BAND = 8;

export interface RgbaImage { width: number; height: number; data: Uint8Array }

/** "#rrggbb" to [r, g, b]. */
export function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * A square tile of diagonal stripes. Its side is colours × BAND, so the period of the
 * stripes equals the tile size and neighbouring tiles join without a seam.
 * No colours: a 1×1 transparent image.
 */
export function stripePixels(colors: readonly string[], alpha = 255): RgbaImage {
  if (!colors.length) return { width: 1, height: 1, data: new Uint8Array(4) };
  const rgb = colors.map(hexToRgb);
  const size = colors.length * BAND;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = rgb[Math.floor(((x + y) % size) / BAND)]!;
      const i = (y * size + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = alpha;
    }
  }
  return { width: size, height: size, data };
}
