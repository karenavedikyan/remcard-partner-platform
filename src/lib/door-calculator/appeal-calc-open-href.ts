export function doorCalculatorAppealCalcOpenHref(appealId: string, clientName: string): string {
  const params = new URLSearchParams();
  params.set("new", "1");
  params.set("appealId", appealId.trim());
  const client = clientName.trim();
  if (client) params.set("client", client);
  return `/doors-calculator?${params.toString()}`;
}