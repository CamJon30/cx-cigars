'use client';

import { useEffect, useState } from 'react';
import { products } from '@/lib/products';
import { CHECKOUT_MODE } from '@/lib/checkout-config';
import CashAppCheckout from '@/components/CashAppCheckout';

/* ─── SVG ICON COMPONENTS ─── */

function IconFlame() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22c-4.97 0-9-2.69-9-6 0-4 4.5-8.5 6-11 .5 3 2.5 5 4 5s3-1.5 3-3c0 0 2 3 2 7 0 3.31-2.69 6-6 6z"/>
    </svg>
  );
}

function IconTarget() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
    </svg>
  );
}

function IconBook() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  );
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  );
}

function IconApple() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
    </svg>
  );
}

function IconPlayStore() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M3.61 1.814L13.793 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .61-.92zM14.5 12.707l2.302 2.302-9.058 5.17 6.756-7.472zm4.39-2.46l1.87 1.068a1 1 0 0 1 0 1.74L18.89 14.12l-2.556-2.12 2.556-2.12zM7.744 4.288l9.058 5.17L14.5 11.76 7.744 4.288z"/>
    </svg>
  );
}

function IconInstagram() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
    </svg>
  );
}

function IconSkool() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
    </svg>
  );
}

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

/* ─── MAIN PAGE ─── */

export default function Home() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stockStatus, setStockStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Scroll reveal observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Fetch live stock status for all products
  useEffect(() => {
    fetch('/api/inventory')
      .then((res) => res.json())
      .then((data) => {
        const statusMap: Record<string, string> = {};
        Object.entries(data).forEach(([productId, info]) => {
          statusMap[productId] = (info as { status: string }).status;
        });
        setStockStatus(statusMap);
      })
      .catch((error) => console.error('Failed to fetch inventory:', error));
  }, []);

  const [loadingProduct, setLoadingProduct] = useState<string | null>(null);
  const [cashProduct, setCashProduct] = useState<string | null>(null);

  const handleBuy = async (productId: string) => {
    // Cash App mode: collect the address on our site first, then send them to pay.
    if (CHECKOUT_MODE === 'cashapp') {
      setCashProduct(productId);
      return;
    }
    setLoadingProduct(productId);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert('Something went wrong. Please try again.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Something went wrong. Please try again.');
    } finally {
      setLoadingProduct(null);
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* ─── NAVIGATION ─── */}
      <nav className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-inner">
          <a href="#home" className="nav-logo">Christian Xavier</a>
          <ul className="nav-links">
            <li><a href="#about">About</a></li>
            <li><a href="#hop">House of Pairings</a></li>
            <li><a href="#shop">Shop</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>
          <button
            className={`hamburger ${menuOpen ? 'open' : ''}`}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <span /><span /><span />
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div className={`mobile-menu ${menuOpen ? 'open' : ''}`}>
        <a href="#about" onClick={closeMenu}>About</a>
        <a href="#hop" onClick={closeMenu}>House of Pairings</a>
        <a href="#shop" onClick={closeMenu}>Shop</a>
        <a href="#contact" onClick={closeMenu}>Contact</a>
      </div>

      {/* ─── HERO ─── */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="hero-tagline">Est. 2024 &mdash; Premium Cigar Culture</p>
          <h1 className="hero-title">
            An Invitation to<br />Experience <em>More</em>
          </h1>
          <p className="hero-subtitle">
            Premium cigars. Timeless style. Curated pairings.<br />
            Christian Xavier brings you a refined approach to cigar enjoyment &mdash;
            discovering the perfect pairing for every moment, every palate, every occasion.
          </p>
          <a href="#about" className="hero-cta">Discover Our World</a>
        </div>
        <div className="hero-scroll-indicator">
          <span>Scroll</span>
          <div className="scroll-line" />
        </div>
      </section>

      {/* ─── ABOUT ─── */}
      <section className="section" id="about">
        <div className="section-inner">
          <div className="about-grid reveal">
            <div>
              <p className="section-label">Our Story</p>
              <h2 className="section-title">More Than a Brand.<br />A Lifestyle.</h2>
              <div className="divider" />
              <p className="section-text">
                Christian Xavier is more than a luxury cigar brand. It&apos;s a lifestyle built on class,
                refinement, and balanced complexity. We&apos;re here for the everyday smoker who knows
                that no matter how fast life moves, there&apos;s always time to slow down, savor the
                moment, and enjoy good company.
              </p>
              <br />
              <p className="section-text">
                At Christian Xavier, we believe in celebrating life&apos;s simple pleasures with
                intentionality, craftsmanship, and community.
              </p>
            </div>
            <div className="about-image-wrapper">
              <img
                src="/images/cx-logo.png"
                alt="Christian Xavier Cigars logo"
                style={{ objectFit: 'contain', background: 'var(--color-bg)' }}
              />
            </div>
          </div>

          <div className="founders-grid reversed reveal">
            <div className="about-image-wrapper">
              <img
                src="/images/founders.jpg"
                alt="Christian and Cameron, founders of Christian Xavier Cigars"
              />
            </div>
            <div>
              <p className="section-label">The Founders</p>
              <h2 className="section-title">Built by Family,<br />Fueled by Passion</h2>
              <div className="divider" />
              <p className="section-text">
                Christian Xavier Cigars was founded by cousins Christian and Cameron (Xavier)
                who share a love for cigars, craftsmanship, and the culture that surrounds them.
                Together, we&apos;re building a brand that celebrates the ritual, the flavor,
                and the moments cigars create.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── HOUSE OF PAIRINGS ─── */}
      <section className="section hop-section" id="hop">
        <div className="section-inner">
          <div className="hop-header reveal">
            <p className="section-label">House of Pairings</p>
            <h2 className="section-title">Your AI Pairing Companion</h2>
            <div className="divider" style={{ margin: '1.5rem auto' }} />
            <p className="section-text">
              House of Pairings is an intelligent platform designed to help you discover,
              explore, and master the art of pairing cigars with premium whiskeys, spirits,
              and fine cuisine.
            </p>
          </div>

          <div className="hop-features reveal">
            <div className="hop-feature">
              <div className="hop-feature-icon"><IconFlame /></div>
              <h3>Instant Picks</h3>
              <p>AI-powered pairing suggestions tailored to your taste and the moment.</p>
            </div>
            <div className="hop-feature">
              <div className="hop-feature-icon"><IconTarget /></div>
              <h3>Flavor Profiles</h3>
              <p>Detailed taste notes and aroma breakdowns for every recommendation.</p>
            </div>
            <div className="hop-feature">
              <div className="hop-feature-icon"><IconBook /></div>
              <h3>Learn &amp; Grow</h3>
              <p>Expert education and insights to deepen your cigar knowledge.</p>
            </div>
            <div className="hop-feature">
              <div className="hop-feature-icon"><IconUser /></div>
              <h3>Your Preferences</h3>
              <p>Personalized to your palate — the more you use it, the smarter it gets.</p>
            </div>
          </div>

          <div className="hop-download reveal">
            <p className="hop-coming-soon-label">Coming Soon</p>
            <p>House of Pairings is being built for iOS and Android. Stay tuned for launch updates.</p>
            <div className="store-buttons">
              <span className="store-btn store-btn-disabled" aria-label="App Store coming soon">
                <IconApple />
                <div className="store-btn-text">
                  <small>Coming soon to</small>
                  <span>App Store</span>
                </div>
              </span>
              <span className="store-btn store-btn-disabled" aria-label="Google Play coming soon">
                <IconPlayStore />
                <div className="store-btn-text">
                  <small>Coming soon to</small>
                  <span>Google Play</span>
                </div>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SHOP ─── */}
      <section className="section" id="shop">
        <div className="section-inner">
          <div className="shop-header reveal">
            <p className="section-label">Shop</p>
            <h2 className="section-title">Curated Accessories</h2>
            <div className="divider" style={{ margin: '1.5rem auto' }} />
            <p className="section-text">
              Premium accessories handpicked to enhance your experience.
              From lighters to cutters, built for the discerning aficionado.
            </p>
          </div>

          {Object.values(products).map((product) => {
            const status = stockStatus[product.id] || 'in-stock';
            const isSoldOut = status === 'sold-out';
            const isLowStock = status === 'low-stock';

            return (
              <div className="featured-product reveal" key={product.id}>
                <div className="featured-product-image">
                  <img
                    <img
                      src={product.image ? new URL(product.image).pathname : '/images/cx-signature-lighter.jpg'}
                      alt={product.name}
                    />
                  />
                  {isSoldOut ? (
                    <span className="preorder-badge">Sold Out</span>
                  ) : isLowStock ? (
                    <span className="preorder-badge">Almost Gone</span>
                  ) : status === 'preorder' ? (
                    <span className="preorder-badge">{product.preorderNote}</span>
                  ) : null}
                </div>
                <div className="featured-product-details">
                  <p className="section-label">Featured</p>
                  <h3 className="featured-product-name">{product.name}</h3>
                  <div className="divider" />
                  <p className="featured-product-desc">{product.description}</p>

                  {isSoldOut ? (
                    <WaitlistForm productId={product.id} />
                  ) : (
                    <div className="featured-product-bottom">
                      <span className="featured-product-price">{product.displayPrice}</span>
                      <button
                        className="btn-buy"
                        onClick={() => handleBuy(product.id)}
                        disabled={loadingProduct === product.id}
                      >
                        {loadingProduct === product.id ? 'Loading...' : 'Buy Now'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {cashProduct && (
       <CashAppCheckout
          productId={cashProduct}
          preorder={stockStatus[cashProduct] === 'preorder'}
          onClose={() => setCashProduct(null)}
        />
      )}

      {/* ─── CONTACT ─── */}
      <section className="section contact-section" id="contact">
        <div className="section-inner">
          <div className="contact-grid reveal">
            <div>
              <p className="section-label">Get in Touch</p>
              <h2 className="section-title">Let&apos;s Connect</h2>
              <div className="divider" />
              <form className="contact-form" onSubmit={(e) => e.preventDefault()}>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="name">Name</label>
                    <input type="text" id="name" placeholder="Your name" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input type="email" id="email" placeholder="your@email.com" />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="subject">Subject</label>
                  <input type="text" id="subject" placeholder="What's this about?" />
                </div>
                <div className="form-group">
                  <label htmlFor="message">Message</label>
                  <textarea id="message" placeholder="Tell us what's on your mind..." />
                </div>
                <button type="submit" className="btn-submit">Send Message</button>
              </form>
            </div>
            <div className="contact-info">
              <h3>Have a question? Want to collaborate?</h3>
              <p>
                Whether you&apos;re interested in partnerships, events, or simply want
                to vibe with the Christian Xavier family &mdash; we&apos;d love to hear from you.
              </p>
              <p className="section-label" style={{ marginBottom: '1rem' }}>Follow Us</p>
              <div className="social-links">
                <a
                  href="https://www.instagram.com/christianxaviercigars/?hl=en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  aria-label="CX Instagram"
                >
                  <IconInstagram />
                </a>
                <a
                  href="https://www.instagram.com/house.of.pairings/?hl=en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  aria-label="HoP Instagram"
                >
                  <IconInstagram />
                </a>
                <a
                  href="https://www.skool.com/technical-tobacconist-5502"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-link"
                  aria-label="Skool Community"
                >
                  <IconSkool />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-grid">
            <div className="footer-brand">
              <a href="#home" className="nav-logo">Christian Xavier</a>
              <p>
                Premium cigars. Timeless style. Curated experiences.
                More than a brand &mdash; it&apos;s a lifestyle.
              </p>
            </div>
            <div className="footer-col">
              <h4>Navigate</h4>
              <ul>
                <li><a href="#about">About</a></li>
                <li><a href="#hop">House of Pairings</a></li>
                <li><a href="#shop">Shop</a></li>
                <li><a href="#contact">Contact</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Connect</h4>
              <ul>
                <li><a href="https://www.instagram.com/christianxaviercigars/" target="_blank" rel="noopener noreferrer">CX Instagram</a></li>
                <li><a href="https://www.instagram.com/house.of.pairings/" target="_blank" rel="noopener noreferrer">HoP Instagram</a></li>
                <li><a href="https://www.skool.com/technical-tobacconist-5502" target="_blank" rel="noopener noreferrer">Skool Community</a></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Download HoP</h4>
              <ul>
                <li><span style={{ fontSize: '0.85rem', fontWeight: 300, color: 'var(--color-text-muted)' }}>Coming Soon</span></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; {new Date().getFullYear()} Christian Xavier Cigars &amp; House of Pairings. All rights reserved.</p>
            <div className="footer-bottom-links">
              <a href="#contact">Get in Touch</a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
