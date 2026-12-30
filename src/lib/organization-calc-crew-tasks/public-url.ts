export function calcCrewTaskPublicUrl(token: string): string {
  const t = token.trim();
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/doors-calculator/crew-task/${encodeURIComponent(t)}`;
  }
  return `/doors-calculator/crew-task/${encodeURIComponent(t)}`;
}