import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { productId, email } = await request.json();

    if (!productId || !email) {
      return NextResponse.json({ error: 'Missing productId or email' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('waitlist')
      .insert({ product_id: productId, email });

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Waitlist error:', error);
    return NextResponse.json({ error: 'Failed to join waitlist' }, { status: 500 });
  }
}
