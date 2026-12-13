import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { products } from '@/lib/products';
import { supabaseAdmin } from '@/lib/supabase';
import { sendEmail } from '@/lib/email';
import { getStock } from '@/lib/inventory';
import { applyCoupon } from '@/lib/coupons';
import { CHECKOUT_MODE, CASHAPP_TAG, MAX_QUANTITY, cashAppLink, formatCents } from '@/lib/checkout-config';

const STALE_HOURS = 48; // pending orders older than this are auto-cancelled
const MAX_PENDING_PER_EMAIL_PER_HOUR = 3;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ZIP_RE = /^\d{5}(-\d{4})?$/;
const STATE_RE = /^[A-Za-z]{2}$/;

function newRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
  const bytes = randomBytes(6);
  return 'CX-' + Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

const clean = (v: unknown, max = 120): string =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

export async function POST(req: NextRequest) {
  if (CHECKOUT_MODE !== 'cashapp') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }

  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  // Honeypot: real users never see or fill this field.
  if (body.website) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const productId = clean(body.productId, 80);
  const product = Object.prototype.hasOwnProperty.call(products, productId)
    ? products[productId]
    : undefined;
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 400 });
  }

  const quantity = Math.max(1, Math.min(MAX_QUANTITY, Math.floor(Number(body.quantity) || 1)));

  // Stock: sold out blocks the order; in-stock items cannot exceed what is on hand.
  // Pre-order items (stock at 0) are allowed any quantity.
  const stock = await getStock(product.id);
  if (stock?.status === 'sold-out') {
    return NextResponse.json({ error: 'Sorry, this item is sold out.' }, { status: 409 });
  }
  if (stock && stock.status !== 'preorder' && quantity > stock.stock) {
    return NextResponse.json(
      { error: `Only ${stock.stock} left in stock. Please lower the quantity.` },
      { status: 409 }
    );
  }

  const name = clean(body.name);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 30);
  const promo = clean(body.coupon, 40);
  const a = body.address || {};
  const address = {
    line1: clean(a.line1),
    line2: clean(a.line2),
    city: clean(a.city, 80),
    state: clean(a.state, 2).toUpperCase(),
    zip: clean(a.zip, 10),
  };

  if (
    !name || !EMAIL_RE.test(email) ||
    !address.line1 || !address.city ||
    !STATE_RE.test(address.state) || !ZIP_RE.test(address.zip)
  ) {
    return NextResponse.json({ error: 'Please check your details and try again.' }, { status: 400 });
  }

  // Housekeeping: cancel abandoned orders so they stop holding promo uses.
  const staleCutoff = new Date(Date.now() - STALE_HOURS * 3600 * 1000).toISOString();
  await supabaseAdmin
    .from('orders')
    .update({ status: 'cancelled' })
    .eq('status', 'pending')
    .lt('created_at', staleCutoff);

  // Basic abuse limit: too many open orders from one email in the last hour.
  const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count } = await supabaseAdmin
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('email', email)
    .eq('status', 'pending')
    .gte('created_at', hourAgo);
  if ((count ?? 0) >= MAX_PENDING_PER_EMAIL_PER_HOUR) {
    return NextResponse.json(
      { error: 'You already have open orders. Please complete payment on those first.' },
      { status: 429 }
    );
  }

  // Price always comes from the server, never from the browser.
  const subtotalCents = product.price * quantity;
  let discountCents = 0;
  let couponCode: string | null = null;

  if (promo) {
    const result = await applyCoupon(promo, subtotalCents, email);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    discountCents = result.discountCents;
    couponCode = result.code;
  }
  const amountCents = subtotalCents - discountCents;

  let ref = '';
  let saved = false;
  for (let attempt = 0; attempt < 5 && !saved; attempt++) {
    ref = newRef();
    const { error } = await supabaseAdmin.from('orders').insert({
      ref,
      product_id: product.id,
      product_name: product.name,
      quantity,
      amount_cents: amountCents,
      coupon_code: couponCode,
      discount_cents: discountCents,
      name,
      email,
      phone: phone || null,
      address,
    });
    if (!error) {
      saved = true;
    } else if (error.code !== '23505') {
      console.error('Order insert failed:', error.message);
      break;
    }
  }
  if (!saved) {
    return NextResponse.json({ error: 'Could not save your order. Please try again.' }, { status: 500 });
  }

  const amount = formatCents(amountCents);
  const promoLine = couponCode ? `Promo ${couponCode}: -${formatCents(discountCents)}` : '';
  const addr = `${address.line1}${address.line2 ? ', ' + address.line2 : ''}, ${address.city}, ${address.state} ${address.zip}`;
  const notify = (process.env.ORDER_NOTIFY_EMAILS || '')
    .split(',').map((s) => s.trim()).filter(Boolean);

  if (notify.length) {
    await sendEmail({
      to: notify,
      subject: `New order ${ref}: ${product.name} x${quantity} (${amount})`,
      text: [
        `Order: ${ref}`,
        `Item: ${product.name} x${quantity}`,
        ...(couponCode ? [promoLine] : []),
        `Expect a Cash App payment of ${amount} from: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone || 'n/a'}`,
        `Ship to: ${addr}`,
        ``,
        `Status: AWAITING PAYMENT. Do not ship until it shows in Cash App.`,
      ].join('\n'),
    });
  }

  await sendEmail({
    to: email,
    subject: `Your Christian Xavier order ${ref}`,
    text: [
      `Thank you for your order, ${name.split(' ')[0]}.`,
      ``,
      `Item: ${product.name} x${quantity}`,
      ...(couponCode ? [promoLine] : []),
      `Please pay ${amount} to $${CASHAPP_TAG} on Cash App.`,
      `Pay link: ${cashAppLink(amountCents)}`,
      ``,
      `We match your payment to your order by the name on your Cash App account. If that name differs from the name on this order, reply to this email with your order reference.`,
      `Order reference: ${ref}`,
      ``,
      `We ship as soon as your payment is confirmed. Unpaid orders are released after ${STALE_HOURS} hours.`,
      stock?.status === 'preorder' ? `\n${product.preorderNote || 'This is a pre-order.'}` : '',
    ].join('\n'),
  });

  return NextResponse.json({
    ref,
    amountCents,
    discountCents,
    couponCode,
    payUrl: cashAppLink(amountCents),
  });
}
