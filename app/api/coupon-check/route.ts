import { NextRequest, NextResponse } from 'next/server';
import { products } from '@/lib/products';
import { applyCoupon } from '@/lib/coupons';
import { CHECKOUT_MODE, MAX_QUANTITY } from '@/lib/checkout-config';

// Lets the order form show the discounted total before the customer submits.
// The order-intake route re-checks everything, so this is only a preview.
export async function POST(req: NextRequest) {
  if (CHECKOUT_MODE !== 'cashapp') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }
  const body = await req.json().catch(() => ({}));
  const productId = typeof body.productId === 'string' ? body.productId : '';
  const product = Object.prototype.hasOwnProperty.call(products, productId) ? products[productId] : undefined;
  if (!product || typeof body.code !== 'string') {
    return NextResponse.json({ valid: false, error: 'Invalid request' }, { status: 400 });
  }

  // Small delay makes guessing codes slow.
  await new Promise((r) => setTimeout(r, 400));

  const qty = Math.max(1, Math.min(MAX_QUANTITY, Math.floor(Number(body.quantity) || 1)));
  const email = typeof body.email === 'string' ? body.email : undefined;
  const result = await applyCoupon(body.code, product.price * qty, email);

  if (!result.ok) return NextResponse.json({ valid: false, error: result.error });
  return NextResponse.json({
    valid: true,
    code: result.code,
    discountCents: result.discountCents,
    totalCents: result.totalCents,
  });
}
