'use client';

import { useState } from 'react';
import { products, type Product } from '@/lib/products';

/* ─── WAITLIST FORM ─── */

function WaitlistForm({ productId }: { productId: string }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setState('loading');
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, email }),
      });
      if (response.ok) {
        setState('success');
      } else {
        setState('error');
      }
    } catch (error) {
      console.error('Waitlist error:', error);
      setState('error');
    }
  };

  if (state === 'success') {
    return (
      <p style={{ color: 'var(--color-gold)', fontSize: '0.9rem' }}>
        You&apos;re on the list! We&apos;ll email you when it&apos;s back.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
      <input
        type="email"
        required
        placeholder="Your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{
          flex: '1 1 200px',
          fontFamily: 'var(--font-body)',
          fontSize: '0.9rem',
          fontWeight: 300,
          color: 'var(--color-cream)',
          background: 'var(--color-bg)',
          border: '1px solid var(--color-border)',
          padding: '0.75rem 1rem',
          outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={state === 'loading'}
        className="btn-buy"
      >
        {state === 'loading' ? 'Joining...' : 'Notify Me'}
      </button>
      {state === 'error' && (
        <p style={{ color: 'var(--color-cream-muted)', fontSize: '0.8rem', width: '100%' }}>
          Something went wrong. Please try again.
        </p>
      )}
    </form>
  );
}

/* ─── PRODUCT GRID ─── */

interface GridProps {
  stockStatus: Record<string, string>;
  loadingProduct: string | null;
  onBuy: (productId: string) => void;
}

// Products that share a group become one card. Everything else gets its own card.
function groupProducts() {
  const groups: Record<string, Product[]> = {};
  Object.values(products).forEach((product) => {
    const key = product.group || product.id;
    (groups[key] = groups[key] || []).push(product);
  });
  return Object.entries(groups);
}

function ProductCard({
  variants,
  stockStatus,
  loadingProduct,
  onBuy,
}: GridProps & { variants: Product[] }) {
  const [picked, setPicked] = useState<string | null>(null);

  // Until the shopper picks a color, show the first one that is actually in stock.
  const inStock = variants.find((v) => {
    const s = stockStatus[v.id] || 'in-stock';
    return s === 'in-stock' || s === 'low-stock';
  });
  const product = variants.find((v) => v.id === picked) || inStock || variants[0];
  const status = stockStatus[product.id] || 'in-stock';
  const badge =
    status === 'sold-out'
      ? 'Sold Out'
      : status === 'low-stock'
      ? 'Almost Gone'
      : status === 'preorder'
      ? product.preorderNote
      : null;

  return (
    <div className="product-card">
      <div className="product-card-image">
        <img
          src={product.image ? new URL(product.image).pathname : '/images/cx-signature-lighter.jpg'}
          alt={product.name}
        />
        {badge && <span className="preorder-badge">{badge}</span>}
      </div>
      <h3 className="product-card-name">{product.groupName || product.name}</h3>
      <p className="product-card-price">{product.displayPrice}</p>

      {variants.length > 1 && (
        <>
          <div className="color-dots">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className={v.id === product.id ? 'color-dot selected' : 'color-dot'}
                style={{ background: v.color?.hex }}
                aria-label={v.color?.label}
                aria-pressed={v.id === product.id}
                onClick={() => setPicked(v.id)}
              />
            ))}
          </div>
          <p className="color-label">{product.color?.label}</p>
        </>
      )}

      <p className="product-card-desc">{product.description}</p>

      <div className="product-card-action">
        {status === 'sold-out' ? (
          <WaitlistForm key={product.id} productId={product.id} />
        ) : (
          <button
            className="btn-buy"
            onClick={() => onBuy(product.id)}
            disabled={loadingProduct === product.id}
          >
            {loadingProduct === product.id ? 'Loading...' : 'Buy Now'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function ProductGrid(props: GridProps) {
  return (
    <div className="product-grid">
      {groupProducts().map(([key, variants]) => (
        <ProductCard key={key} variants={variants} {...props} />
      ))}
    </div>
  );
}
