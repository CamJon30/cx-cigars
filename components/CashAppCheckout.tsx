'use client';

import { useState } from 'react';
import { products } from '@/lib/products';
import { CASHAPP_TAG, formatCents } from '@/lib/checkout-config';

type Props = { productId: string; preorder?: boolean; onClose: () => void };

const field: React.CSSProperties = {
  width: '100%',
  padding: '0.75rem',
  marginBottom: '0.75rem',
  background: 'transparent',
  border: '1px solid rgba(255,255,255,0.2)',
  color: 'var(--color-cream)',
  fontFamily: 'var(--font-body)',
  fontSize: '0.95rem',
  boxSizing: 'border-box',
};

const goldBtn: React.CSSProperties = {
  display: 'inline-block',
  fontFamily: 'var(--font-body)',
  fontSize: '0.75rem',
  fontWeight: 500,
  textTransform: 'uppercase',
  letterSpacing: '0.2em',
  color: 'var(--color-bg)',
  background: 'var(--color-gold)',
  padding: '1rem 2rem',
  border: 'none',
  cursor: 'pointer',
  textDecoration: 'none',
};

const outlineBtn: React.CSSProperties = {
  ...goldBtn,
  background: 'transparent',
  color: 'var(--color-gold)',
  border: '1px solid var(--color-gold)',
};

export default function CashAppCheckout({ productId, preorder = false, onClose }: Props) {
  const product = products[productId];
  const [step, setStep] = useState<'form' | 'pay'>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ ref: string; amountCents: number; payUrl: string } | null>(null);
  const [f, setF] = useState({
    name: '', email: '', phone: '', line1: '', line2: '', city: '', state: '', zip: '', website: '',
  });

  if (!product) return null;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/order-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          quantity: 1,
          name: f.name,
          email: f.email,
          phone: f.phone,
          website: f.website,
          address: { line1: f.line1, line2: f.line2, city: f.city, state: f.state, zip: f.zip },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      setResult(data);
      setStep('pay');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.8)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', overflowY: 'auto',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 460, background: 'var(--color-bg)', color: 'var(--color-cream)',
          border: '1px solid var(--color-gold)', padding: '2rem', maxHeight: '95vh', overflowY: 'auto',
        }}
      >
        {step === 'form' && (
          <form onSubmit={submit}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '1.8rem', marginBottom: '0.25rem' }}>
              {product.name}
            </h2>
            <p style={{ color: 'var(--color-gold)', marginBottom: '0.25rem' }}>{product.displayPrice} + free shipping</p>
            {preorder && (
              <p style={{ color: 'var(--color-cream-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                {product.preorderNote}
              </p>
            )}

            <input style={field} required placeholder="Full name" autoComplete="name" value={f.name} onChange={set('name')} />
            <input style={field} required type="email" placeholder="Email" autoComplete="email" value={f.email} onChange={set('email')} />
            <input style={field} type="tel" placeholder="Phone (optional)" autoComplete="tel" value={f.phone} onChange={set('phone')} />
            <input style={field} required placeholder="Street address" autoComplete="address-line1" value={f.line1} onChange={set('line1')} />
            <input style={field} placeholder="Apt, suite (optional)" autoComplete="address-line2" value={f.line2} onChange={set('line2')} />
            <input style={field} required placeholder="City" autoComplete="address-level2" value={f.city} onChange={set('city')} />
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <input style={field} required maxLength={2} placeholder="State (GA)" autoComplete="address-level1" value={f.state} onChange={set('state')} />
              <input style={field} required placeholder="ZIP" autoComplete="postal-code" value={f.zip} onChange={set('zip')} />
            </div>

            {/* Honeypot: hidden from people, bots tend to fill it */}
            <input
              tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={f.website} onChange={set('website')} name="website"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
            />

            <p style={{ color: 'var(--color-cream-muted)', fontSize: '0.8rem', margin: '0.25rem 0 1rem' }}>
              US shipping only. Next you will pay through Cash App. We ship once payment is confirmed.
            </p>
            {error && <p style={{ color: '#e0867a', marginBottom: '0.75rem' }}>{error}</p>}

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" disabled={busy} style={{ ...goldBtn, opacity: busy ? 0.6 : 1 }}>
                {busy ? 'Saving...' : 'Continue to payment'}
              </button>
              <button type="button" onClick={onClose} style={outlineBtn}>Cancel</button>
            </div>
          </form>
        )}

        {step === 'pay' && result && (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '1.8rem', marginBottom: '0.75rem' }}>
              One last step
            </h2>
            <p style={{ color: 'var(--color-cream-muted)', lineHeight: 1.6 }}>Pay exactly</p>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '2.8rem', color: 'var(--color-gold)', margin: '0.25rem 0' }}>
              {formatCents(result.amountCents)}
            </p>
            <p style={{ color: 'var(--color-cream-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              to <strong>${CASHAPP_TAG}</strong> on Cash App. We match your payment by the name on your
              Cash App account, so if it differs from your order name, reply to your confirmation email
              with your order reference, <strong>{result.ref}</strong>.
            </p>
            <a href={result.payUrl} target="_blank" rel="noopener noreferrer" style={goldBtn}>
              Open Cash App
            </a>
            <p style={{ color: 'var(--color-cream-muted)', fontSize: '0.8rem', marginTop: '1.25rem' }}>
              We emailed you these details. Your order ships once the payment is confirmed.
              Unpaid orders are released after 48 hours.
            </p>
            <button onClick={onClose} style={{ ...outlineBtn, marginTop: '1rem' }}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}
