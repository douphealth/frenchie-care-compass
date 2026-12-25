// Payment, refund and seller lines beside the buy buttons.

/**
 * OWNER DECISION: how many days after paying a buyer can ask for a full refund.
 * null = not decided. The offer then says only what the app already said on 24 December 2026.
 */
export const REFUND_DAYS: number | null = null;

/** OWNER DECISION: the seller name Stripe shows at checkout. null = not stated here. */
export const SELLER_NAME: string | null = null;

export const REFUND_EMAIL = 'info@frenchyfab.com';

export const refundLine = (days: number | null = REFUND_DAYS): string =>
  days === null
    ? `Questions or a refund request: ${REFUND_EMAIL}`
    : `Not what you expected? Email ${REFUND_EMAIL} within ${days} days of paying for a full refund.`;

export const sellerLine = (name: string | null = SELLER_NAME): string =>
  name === null ? '' : `Sold by ${name}, who runs FrenchyFab. Stripe shows this name.`;
