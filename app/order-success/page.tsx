'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    if (sessionId) {
      // You could verify the session here with another API route if needed
      setStatus('success');
    } else {
      setStatus('error');
    }
  }, [sessionId]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      textAlign: 'center',
    }}>
      <div style={{ maxWidth: '500px' }}>
        {status === 'loading' && (
          <p style={{ color: 'var(--color-cream-muted)' }}>Confirming your order...</p>
        )}

        {status === 'success' && (
          <>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              border: '2px solid var(--color-gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 2rem',
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1 style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.5rem',
              fontWeight: 300,
              color: 'var(--color-cream)',
              marginBottom: '1rem',
            }}>
              Order Confirmed
            </h1>
            <p style={{
              fontSize: '1rem',
              fontWeight: 300,
              color: 'var(--color-cream-muted)',
              lineHeight: 1.7,
              marginBottom: '2rem',
            }}>
              Thank you for your purchase from Christian Xavier.
              You&apos;ll receive a confirmation email shortly with your order details.
              We&apos;ll have your lighter shipped and on its way soon.
            </p>
            <a
              href="/"
              style={{
                display: 'inline-block',
                fontFamily: 'var(--font-body)',
                fontSize: '0.75rem',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'var(--color-bg)',
                background: 'var(--color-gold)',
                padding: '1rem 2.5rem',
                textDecoration: 'none',
                transition: 'all 0.3s ease',
              }}
            >
              Back to Home
            </a>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2rem',
              fontWeight: 300,
              color: 'var(--color-cream)',
              marginBottom: '1rem',
            }}>
              Something went wrong
            </h1>
            <p style={{
              fontSize: '1rem',
              fontWeight: 300,
              color: 'var(--color-cream-muted)',
              marginBottom: '2rem',
            }}>
              We couldn&apos;t confirm your order. Please contact us if you were charged.
            </p>
            <a
              href="/#contact"
              style={{
                display: 'inline-block',
                fontFamily: 'var(--font-body)',
                fontSize: '0.75rem',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'var(--color-bg)',
                background: 'var(--color-gold)',
                padding: '1rem 2.5rem',
                textDecoration: 'none',
              }}
            >
              Contact Us
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export default function OrderSuccess() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <p style={{ color: 'var(--color-cream-muted)' }}>Loading...</p>
      </div>
    }>
      <OrderSuccessContent />
    </Suspense>
  );
}
