import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { decrementStock } from '@/lib/inventory';

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_CHECKOUT_MODE !== 'stripe') {
    return NextResponse.json({ error: 'Checkout disabled' }, { status: 404 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature')!;

    // Verify the webhook is actually from Stripe
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;

        // Extract order details
        const orderDetails = {
          orderId: session.id,
          customerEmail: session.customer_details?.email,
          customerName: session.customer_details?.name,
          shippingAddress: session.shipping_details?.address,
          shippingName: session.shipping_details?.name,
          productId: session.metadata?.productId,
          productName: session.metadata?.productName,
          amountPaid: session.amount_total
            ? `$${(session.amount_total / 100).toFixed(2)}`
            : 'Unknown',
          paymentStatus: session.payment_status,
          createdAt: new Date().toISOString(),
        };

        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🔥 NEW ORDER RECEIVED!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(JSON.stringify(orderDetails, null, 2));
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        // Reduce stock count for the purchased product
        if (orderDetails.productId) {
          await decrementStock(orderDetails.productId);
        }

        // ──────────────────────────────────────────────
        // TODO: Send yourself an email notification!
        //
        // Option A: Use a service like Resend, SendGrid, or Mailgun
        //
        // Example with Resend (npm install resend):
        //
        // import { Resend } from 'resend';
        // const resend = new Resend(process.env.RESEND_API_KEY);
        //
        // await resend.emails.send({
        //   from: 'orders@christianxaviercigars.com',
        //   to: 'cameron@youremail.com',
        //   subject: `New Order: ${orderDetails.productName}`,
        //   html: `
        //     <h2>New Order from Christian Xavier Shop</h2>
        //     <p><strong>Product:</strong> ${orderDetails.productName}</p>
        //     <p><strong>Amount:</strong> ${orderDetails.amountPaid}</p>
        //     <p><strong>Customer:</strong> ${orderDetails.customerName}</p>
        //     <p><strong>Email:</strong> ${orderDetails.customerEmail}</p>
        //     <p><strong>Ship to:</strong></p>
        //     <p>${orderDetails.shippingName}<br/>
        //        ${orderDetails.shippingAddress?.line1}<br/>
        //        ${orderDetails.shippingAddress?.line2 || ''}<br/>
        //        ${orderDetails.shippingAddress?.city}, ${orderDetails.shippingAddress?.state} ${orderDetails.shippingAddress?.postal_code}
        //     </p>
        //   `,
        // });
        //
        // Option B: Use a simple fetch to a Slack webhook
        //
        // await fetch(process.env.SLACK_WEBHOOK_URL!, {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({
        //     text: `🔥 New Order!\nProduct: ${orderDetails.productName}\nAmount: ${orderDetails.amountPaid}\nCustomer: ${orderDetails.customerName}\nShip to: ${orderDetails.shippingAddress?.city}, ${orderDetails.shippingAddress?.state}`,
        //   }),
        // });
        // ──────────────────────────────────────────────

        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        console.log('❌ Payment failed:', paymentIntent.id);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}
