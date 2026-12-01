export function taxFor(subtotal: number, basisPoints: number) {
  return Math.round(subtotal * basisPoints / 10_000);
}
