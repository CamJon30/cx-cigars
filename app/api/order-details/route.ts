import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function GET(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_CHECKOUT_MODE !== 'stripe') {
    return NextResponse.json({ error: 'Checkout disabled' }, { status: 404 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const sessionId = request.nextUrl.searchParams.get('session_id');

  if (!sessionId) {
    return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return NextResponse.json({
      productName: session.metadata?.productName || '',
      isPreorder: session.metadata?.isPreorder === 'true',
      preorderNote: session.metadata?.preorderNote || '',
    });
  } catch (error) {
    console.error('Error retrieving session:', error);
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }
}
