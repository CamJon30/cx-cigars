// Flip NEXT_PUBLIC_CHECKOUT_MODE to "stripe" once the live Stripe account is ready.
// Anything else (including unset) means Cash App mode.
export const CHECKOUT_MODE: 'stripe' | 'cashapp' =
  process.env.NEXT_PUBLIC_CHECKOUT_MODE === 'stripe' ? 'stripe' : 'cashapp';

// Most lighters one customer can order at once
export const MAX_QUANTITY = 5;

// Cash App tag without the leading $
export const CASHAPP_TAG = (process.env.NEXT_PUBLIC_CASHAPP_TAG || '').replace(/^\$/, '');

export function cashAppLink(amountCents: number): string {
  return `https://cash.app/$${CASHAPP_TAG}/${(amountCents / 100).toFixed(2)}`;
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
