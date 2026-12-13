import { supabaseAdmin } from '@/lib/supabase';
import { formatCents } from '@/lib/checkout-config';

// Cash App cannot take a $0 payment, and a code should never make an order free by accident.
export const MIN_TOTAL_CENTS = 100;

export type CouponResult =
  | { ok: true; code: string; discountCents: number; totalCents: number }
  | { ok: false; error: string };

type CouponRow = {
  percent_off: number | null;
  amount_off_cents: number | null;
};

// Pure math, kept separate so it is easy to test.
export function computeDiscount(subtotalCents: number, c: CouponRow): number {
  const raw =
    c.percent_off != null
      ? Math.floor((subtotalCents * c.percent_off) / 100)
      : c.amount_off_cents ?? 0;
  // Never discount below the minimum total.
  return Math.max(0, Math.min(raw, subtotalCents - MIN_TOTAL_CENTS));
}

const INVALID = "That promo code isn't valid.";

export async function applyCoupon(
  rawCode: string,
  subtotalCents: number,
  email?: string
): Promise<CouponResult> {
  const code = rawCode.trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, error: INVALID };

  const { data: c } = await supabaseAdmin
    .from('coupons')
    .select('*')
    .eq('code', code)
    .maybeSingle();

  if (!c || !c.active) return { ok: false, error: INVALID };

  const now = Date.now();
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return { ok: false, error: INVALID };
  if (c.expires_at && new Date(c.expires_at).getTime() < now) {
    return { ok: false, error: 'That promo code has expired.' };
  }
  if (subtotalCents < (c.min_subtotal_cents ?? 0)) {
    return { ok: false, error: `This code needs an order of at least ${formatCents(c.min_subtotal_cents)}.` };
  }

  if (c.max_uses != null) {
    const { count } = await supabaseAdmin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('coupon_code', code)
      .neq('status', 'cancelled');
    if ((count ?? 0) >= c.max_uses) {
      return { ok: false, error: 'That promo code has been fully redeemed.' };
    }
  }

  if (c.one_per_email && email) {
    const { count } = await supabaseAdmin
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('coupon_code', code)
      .eq('email', email.trim().toLowerCase())
      .neq('status', 'cancelled');
    if ((count ?? 0) > 0) return { ok: false, error: 'You have already used this code.' };
  }

  const discountCents = computeDiscount(subtotalCents, c);
  if (discountCents <= 0) return { ok: false, error: INVALID };

  return { ok: true, code, discountCents, totalCents: subtotalCents - discountCents };
}
