export async function probeOrganizationDoorQuotes() {
  return 'forbidden' as const;
}

export async function postOrganizationDoorQuote() {
  return { locked: false, item: { id: 'q1' } };
}

export async function fetchOrganizationDoorQuote(id: string) {
  return { item: { id, client: '', title: '', meta: '', total: 0, status: 'quote' as const, state: {} } };
}

export async function fetchOrganizationDoorQuotesMine() {
  return { items: [], canManageOrders: true };
}