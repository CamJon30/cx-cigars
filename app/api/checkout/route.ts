import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { products } from '@/lib/products';
// Flat shipping in cents. Set to 0 to bake shipping into the product price
// and always ship free (promo codes then only discount the product).
const SHIPPING_AMOUNT = 0; // Shipping cost baked into product price
export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_CHECKOUT_MODE !== 'stripe') {
    return NextResponse.json({ error: 'Checkout disabled' }, { status: 404 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  try {
    const { productId } = await request.json();
    // Validate the product exists
    const product = products[productId];
    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 400 }
      );
    }
    // Get the origin for redirect URLs
    const origin = request.headers.get('origin') || 'http://localhost:3000';
    // Create Stripe Checkout session
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      // Let Stripe Tax calculate sales tax from the shipping address.
      // Requires Stripe Tax to be enabled in the Dashboard (see setup notes).
      automatic_tax: { enabled: false }, //will enable once the Stripe account is live
      // Show the "Add promotion code" field at checkout.
      allow_promotion_codes: true,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: product.name,
              description: product.isPreorder
                ? `${product.description} — ${product.preorderNote}`
                : product.description,
              // General - Tangible Goods. Adjust in the Dashboard if a more
              // specific tax category fits.
              tax_code: 'txcd_99999999',
              images: product.image ? [product.image] : [],
            },
            unit_amount: product.price,
            // Tax is added on top of the listed price.
            tax_behavior: 'exclusive',
          },
          quantity: 1,
        },
      ],
      // Collect shipping address (also drives tax calculation)
      shipping_address_collection: {
        allowed_countries: ['US'], // Add more countries if needed
      },
      // Free shipping — cost is baked into the product price
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: {
              amount: SHIPPING_AMOUNT,
              currency: 'usd',
            },
            display_name: 'Free Standard Shipping',
            tax_behavior: 'exclusive',
            delivery_estimate: {
              minimum: { unit: 'business_day', value: 5 },
              maximum: { unit: 'business_day', value: 5 },
            },
          },
        },
      ],
      // Where to send the customer after checkout
      success_url: `${origin}/order-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#shop`,
      // Store product info in metadata for the webhook
      metadata: {
        productId: product.id,
        productName: product.name,
        isPreorder: product.isPreorder ? 'true' : 'false',
        preorderNote: product.preorderNote || '',
      },
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
