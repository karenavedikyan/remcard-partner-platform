export class RemcardApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, message: string, body: unknown = null) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function remcardFetch(url: string) {
  if (String(url).includes("certificate-policy")) {
    return {
      general: {
        effective: {
          validityDays: 30,
          purchaseLimit: 2,
          minimumPurchaseAmount: null,
          promotionsCompatible: true,
          exclusionsText: null,
        },
      },
    };
  }
  return { ok: true };
}
