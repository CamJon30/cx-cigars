'use client';

import { useCallback, useEffect, useState } from 'react';

type Status = 'pending' | 'paid' | 'shipped' | 'cancelled';
type Order = {
  id: string;
  ref: string;
  product_name: string;
  quantity: number;
  amount_cents: number;
  name: string;
  email: string;
  phone: string | null;
  address: { line1: string; line2?: string; city: string; state: string; zip: string };
  status: Status;
  tracking: string | null;
  coupon_code: string | null;
  discount_cents: number;
  created_at: string;
};

const money = (c: number) => `$${(c / 100).toFixed(2)}`;
const FILTERS: (Status | 'all')[] = ['pending', 'paid', 'shipped', 'cancelled', 'all'];

const btn: React.CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.7rem',
  textTransform: 'uppercase',
  letterSpacing: '0.15em',
  padding: '0.6rem 1.1rem',
  border: '1px solid var(--color-gold)',
  background: 'transparent',
  color: 'var(--color-gold)',
  cursor: 'pointer',
};
const btnFill: React.CSSProperties = { ...btn, background: 'var(--color-gold)', color: 'var(--color-bg)' };

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Status | 'all'>('pending');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/orders');
    if (res.status === 401) return setAuthed(false);
    const data = await res.json();
    setOrders(data.orders || []);
    setAuthed(true);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) return setMsg('Wrong password');
    setPassword('');
    load();
  }

  async function logout() {
    await fetch('/api/admin/login', { method: 'DELETE' });
    setAuthed(false);
  }

  async function setStatus(o: Order, status: Status) {
    if (status === 'paid' && !confirm(`Confirm you SEE ${money(o.amount_cents)} from ${o.name} in Cash App?`)) return;
    let tracking: string | undefined;
    if (status === 'shipped') tracking = prompt('Tracking number (optional)') || undefined;
    setMsg('');
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: o.id, status, tracking }),
    });
    if (!res.ok) setMsg((await res.json()).error || 'Update failed');
    load();
  }

  const wrap: React.CSSProperties = { maxWidth: 900, margin: '0 auto', padding: '2rem 1rem', color: 'var(--color-cream)' };

  if (authed === null) return <div style={wrap}>Loading...</div>;

  if (!authed) {
    return (
      <div style={wrap}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '2rem' }}>Orders</h1>
        <form onSubmit={login} style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            style={{ flex: 1, padding: '0.75rem', background: 'transparent', border: '1px solid var(--color-gold)', color: 'var(--color-cream)' }}
          />
          <button type="submit" style={btnFill}>Sign in</button>
        </form>
        {msg && <p style={{ color: '#e0867a', marginTop: '0.75rem' }}>{msg}</p>}
      </div>
    );
  }

  const shown = orders.filter((o) => filter === 'all' || o.status === filter);
  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div style={wrap}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '2rem' }}>Orders</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button style={btn} onClick={load}>Refresh</button>
          <button style={btn} onClick={logout}>Sign out</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '1.25rem 0' }}>
        {FILTERS.map((f) => (
          <button key={f} style={filter === f ? btnFill : btn} onClick={() => setFilter(f)}>
            {f}{f === 'pending' ? ` (${pendingCount})` : ''}
          </button>
        ))}
      </div>

      {msg && <p style={{ color: '#e0867a' }}>{msg}</p>}
      {shown.length === 0 && <p style={{ color: 'var(--color-cream-muted)' }}>No {filter === 'all' ? '' : filter} orders.</p>}

      {shown.map((o) => (
        <div key={o.id} style={{ border: '1px solid rgba(255,255,255,0.12)', padding: '1.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <strong style={{ color: 'var(--color-gold)' }}>{o.ref}</strong>
            <span style={{ fontSize: '1.4rem' }}>{money(o.amount_cents)}</span>
          </div>
          <p style={{ margin: '0.5rem 0' }}>{o.product_name} x{o.quantity}</p>
          {o.coupon_code && (
            <p style={{ margin: '0.25rem 0', color: 'var(--color-gold)', fontSize: '0.85rem' }}>
              Promo {o.coupon_code}: -{money(o.discount_cents)}
            </p>
          )}
          <p style={{ margin: '0.25rem 0', color: 'var(--color-cream-muted)', fontSize: '0.9rem' }}>
            {o.name} | {o.email}{o.phone ? ` | ${o.phone}` : ''}
          </p>
          <p style={{ margin: '0.25rem 0', color: 'var(--color-cream-muted)', fontSize: '0.9rem' }}>
            {o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ''}, {o.address.city}, {o.address.state} {o.address.zip}
          </p>
          <p style={{ margin: '0.25rem 0 0.9rem', color: 'var(--color-cream-muted)', fontSize: '0.8rem' }}>
            {o.status.toUpperCase()} | placed {new Date(o.created_at).toLocaleString()}
            {o.tracking ? ` | tracking ${o.tracking}` : ''}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {o.status === 'pending' && (
              <>
                <button style={btnFill} onClick={() => setStatus(o, 'paid')}>Mark paid</button>
                <button style={btn} onClick={() => setStatus(o, 'cancelled')}>Cancel</button>
              </>
            )}
            {o.status === 'paid' && <button style={btnFill} onClick={() => setStatus(o, 'shipped')}>Mark shipped</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
