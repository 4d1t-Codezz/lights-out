// How sharp the picture is drawn: 1 is every pixel of the screen. A Retina screen has more pixels than a laptop's graphics chip can fill 60 times a second,
// so the game starts at a sharpness the chip is likely to manage instead of finding it by running slowly first.
export const LEAST = 0.5;
const LIMITS = [[/Apple M\d+ (Max|Ultra)/, Infinity], [/Apple M\d+ Pro/, 4.2e6], [/Apple|Intel|Iris|UHD|Radeon\(?T?M?\)? (Graphics|Vega)|Adreno|Mali/, 2.3e6]]; // pixels a frame
export function firstDetail(gpu, pixels) { const limit = LIMITS.find(([name]) => name.test(gpu || ''))?.[1] ?? Infinity; return Math.max(LEAST, Math.min(1, Math.sqrt(limit / pixels))); }
// The next sharpness to try after running too slowly. The time a frame takes goes with the number of pixels, the square of this.
export const nextDetail = (detail, fps) => Math.max(LEAST, detail * Math.min(0.94, Math.max(0.72, Math.sqrt(fps / 60))));
