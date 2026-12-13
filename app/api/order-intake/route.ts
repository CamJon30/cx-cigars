import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { products } from '@/lib/products';
import { supabaseAdmin } from '@/lib/supabase';
import { sendEmail } from '@/lib/email';
import { getStock } from '@/lib/inventory';
import { CHECKOUT_MODE, CASHAPP_TAG, cashAppLink, formatCents } from '@/lib/checkout-config';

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

  const stock = await getStock(product.id);
  if (stock?.status === 'sold-out') {
    return NextResponse.json({ error: 'Sorry, this item is sold out.' }, { status: 409 });
  }

  const quantity = Math.max(1, Math.min(10, Math.floor(Number(body.quantity) || 1)));
  const name = clean(body.name);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 30);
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

  // Housekeeping: free up amounts held by abandoned orders.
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
  const baseCents = product.price * quantity;

  // Add a unique 1 to 99 cent offset so the payment amount identifies the order.
  // The partial unique index in Postgres guarantees no two pending orders collide,
  // so if we lose a race we just try the next offset.
  for (let offset = 1; offset <= 99; offset++) {
    const amountCents = baseCents + offset;
    const ref = newRef();

    const { error } = await supabaseAdmin.from('orders').insert({
      ref,
      product_id: product.id,
      product_name: product.name,
      quantity,
      amount_cents: amountCents,
      name,
      email,
      phone: phone || null,
      address,
    });

    if (error) {
      if (error.code === '23505') continue; // amount (or very rarely ref) already taken
      console.error('Order insert failed:', error.message);
      return NextResponse.json({ error: 'Could not save your order. Please try again.' }, { status: 500 });
    }

    const amount = formatCents(amountCents);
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
          `Expect Cash App payment of EXACTLY: ${amount}`,
          `Name: ${name}`,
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
        `Please pay EXACTLY ${amount} to $${CASHAPP_TAG} on Cash App.`,
        `Pay link: ${cashAppLink(amountCents)}`,
        ``,
        `The exact amount is how we match your payment to your order, so please do not round it.`,
        `Order reference: ${ref}`,
        ``,
        `We ship as soon as your payment is confirmed. Unpaid orders are released after ${STALE_HOURS} hours.`,
        product.isPreorder ? `\n${product.preorderNote || 'This is a pre-order.'}` : '',
      ].join('\n'),
    });

    return NextResponse.json({ ref, amountCents, payUrl: cashAppLink(amountCents) });
  }

  return NextResponse.json(
    { error: 'We are processing a lot of orders right now. Please try again in a few minutes.' },
    { status: 503 }
  );
}
