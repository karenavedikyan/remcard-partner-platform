export function roundClientPrice(n: number): number {
  return Math.max(10, Math.round(n / 10) * 10);
}

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function dealerFromRrc(rrc: number, modelId: string): number {
  const discount = 22 + (hashSeed(`dealer:${modelId}`) % 9);
  return roundClientPrice(rrc * (1 - discount / 100));
}