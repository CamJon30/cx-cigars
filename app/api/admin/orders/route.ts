import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { supabaseAdmin } from '@/lib/supabase';
import { sendEmail } from '@/lib/email';
import { formatCents } from '@/lib/checkout-config';
import { decrementStock } from '@/lib/inventory';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: 'Failed to load orders' }, { status: 500 });
  return NextResponse.json({ orders: data });
}

const STATUSES = ['pending', 'paid', 'shipped', 'cancelled'];

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, status, tracking } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  const { data: before } = await supabaseAdmin.from('orders').select('status').eq('id', id).single();

  const update: Record<string, unknown> = { status };
  if (status === 'paid') update.paid_at = new Date().toISOString();
  if (status === 'shipped') {
    update.shipped_at = new Date().toISOString();
    if (typeof tracking === 'string' && tracking.trim()) update.tracking = tracking.trim().slice(0, 100);
  }

  const { data, error } = await supabaseAdmin
    .from('orders')
    .update(update)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Update failed' }, { status: 400 });
  }

  // Stock comes down once, at the moment an order first becomes paid.
  if (status === 'paid' && before?.status === 'pending') {
    for (let i = 0; i < data.quantity; i++) await decrementStock(data.product_id);
  }

  const first = String(data.name).split(' ')[0];
  if (status === 'paid') {
    await sendEmail({
      to: data.email,
      subject: `Payment received for ${data.ref}`,
      text: `Hi ${first},\n\nWe received your payment of ${formatCents(data.amount_cents)} for ${data.product_name}. Your order is being prepared and we will email you when it ships.\n\nOrder reference: ${data.ref}\n\nChristian Xavier`,
    });
  }
  if (status === 'shipped') {
    await sendEmail({
      to: data.email,
      subject: `Your order ${data.ref} has shipped`,
      text: `Hi ${first},\n\nYour ${data.product_name} is on its way.${data.tracking ? `\nTracking: ${data.tracking}` : ''}\n\nOrder reference: ${data.ref}\n\nChristian Xavier`,
    });
  }

  return NextResponse.json({ order: data });
}
