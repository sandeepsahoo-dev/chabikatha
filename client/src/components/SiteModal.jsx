import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../apiBase.js';

const POLICY_MAP = {
  about: {
    title: 'About ChhabiKatha',
    paragraphs: [
      'ChhabiKatha is a cozy little corner of the internet celebrating everyday warmth, silly animals, good karma, and honest doodles.',
      'Every annual calendar is illustrated with love and packed carefully from our studio—with Minty supervising (mostly napping) nearby.'
    ]
  },
  terms: {
    title: 'Terms & Conditions',
    paragraphs: [
      'Pre-order items ship in batches starting late December. Limited stock is produced per run.',
      "The complimentary ChhabiKatha's Colouring Book applies automatically to the first 200 confirmed 2027 Calendar pre-orders."
    ]
  },
  privacy: {
    title: 'Privacy Policy',
    paragraphs: [
      'We only use your name, email, and shipping details to fulfill your Dukaan order and send launch alerts if you opted into the colouring book waitlist.',
      'We never sell or share your personal details with third parties.'
    ]
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    paragraphs: [
      'Free Shipping across India on all orders over Rs. 1499.',
      'Pre-orders typically dispatch within 7–10 business days once printing wraps, with tracking sent straight to your email.'
    ]
  },
  refund: {
    title: 'Refund Policy',
    paragraphs: [
      'If your calendar arrives damaged or misprinted, email us within 48 hours of delivery with a photo at chhabikatha@gmail.com and we will gladly send a replacement.'
    ]
  }
};

function formatINR(amount) {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

export default function SiteModal({
  modalState,
  products,
  authUser,
  authToken,
  onLoginSuccess,
  onLogout,
  onClose,
  onAddToCart,
  onOpenDukaan,
  onToast
}) {
  const navigate = useNavigate();
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [secretEmail, setSecretEmail] = useState('');
  const [lookupOrderId, setLookupOrderId] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [myOrders, setMyOrders] = useState([]);
  const [authTab, setAuthTab] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const googleBtnRef = useRef(null);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (modalState?.type !== 'account' || authUser || !googleClientId || !googleBtnRef.current) return;

    function renderGoogleBtn() {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          try {
            const res = await fetch(`${API_BASE}/api/auth/google`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Google login failed.');
            onLoginSuccess(data.token, data.user);
          } catch (err) {
            onToast(err.message);
          }
        }
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 280
      });
    }

    if (window.google?.accounts?.id) {
      renderGoogleBtn();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = renderGoogleBtn;
    document.body.appendChild(script);
  }, [modalState?.type, authUser, googleClientId]);

  useEffect(() => {
    if (modalState?.type !== 'account' || !authToken) return;
    fetch(`${API_BASE}/api/orders/my-orders`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.orders) setMyOrders(data.orders);
      })
      .catch(() => {});
  }, [modalState?.type, authToken]);

  if (!modalState) return null;

  const { type, policyKey, order } = modalState;
  const calendarProduct = products.find((p) => p.slug === 'calendar-2027') || products[0];

  async function handleContactSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setContactForm({ name: '', email: '', message: '' });
      onClose();
      onToast(data.message);
    } catch (err) {
      onToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSecretSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/secret-club`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: secretEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to join Secret Club.');
      setSecretEmail('');
      onClose();
      onToast(data.message);
    } catch (err) {
      onToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleManualAuthSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const endpoint = authTab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        authTab === 'register'
          ? authForm
          : { email: authForm.email, password: authForm.password };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed.');
      setAuthForm({ name: '', email: '', phone: '', password: '' });
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      onToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLookupSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setTrackedOrder(null);
    try {
      const res = await fetch(
        `${API_BASE}/api/orders/track/${encodeURIComponent(lookupOrderId.trim())}?phone=${encodeURIComponent(
          lookupPhone.trim()
        )}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not find order.');
      setTrackedOrder(data.tracking);
    } catch (err) {
      onToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  let title = 'ChhabiKatha';
  if (type === 'calendar') title = '2027 Calendar Pre-Order';
  else if (type === 'dukaan') title = 'ChhabiKatha Dukaan';
  else if (type === 'questions') title = 'Questions & FAQs';
  else if (type === 'contact') title = 'Contact Us';
  else if (type === 'secret-club') title = 'Secret Club';
  else if (type === 'account') title = 'Your Account & Orders';
  else if (type === 'order-success') title = 'Pre-Order Confirmed!';
  else if (type === 'policy') title = POLICY_MAP[policyKey]?.title || 'Information';

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="site-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div className="modal-top">
          <h3 id="modalTitle">{title}</h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <div className="modal-body">
          {type === 'calendar' && calendarProduct && (
            <div className="product-card" style={{ border: 'none' }}>
              <img
                src={calendarProduct.image}
                alt={calendarProduct.title}
                style={{ height: '240px', borderRadius: '10px' }}
              />
              <div className="product-card-body" style={{ padding: '16px 4px 4px' }}>
                <span className="product-badge">{calendarProduct.badge}</span>
                <h4 style={{ margin: '6px 0 2px', fontSize: '18px' }}>{calendarProduct.title}</h4>
                <p style={{ margin: '0 0 8px', fontWeight: 800, color: '#1b4d89' }}>
                  {formatINR(calendarProduct.price)}
                </p>
                <p style={{ margin: '0 0 14px', fontSize: '13.5px', lineHeight: 1.55 }}>
                  {calendarProduct.description}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="purple-cta-btn"
                    style={{ padding: '12px 24px' }}
                    onClick={() => {
                      onClose();
                      onAddToCart(calendarProduct);
                    }}
                  >
                    Add to Bag — {formatINR(calendarProduct.price)}
                  </button>
                  <button type="button" className="product-add-btn" onClick={onOpenDukaan}>
                    View Full Dukaan
                  </button>
                </div>
              </div>
            </div>
          )}

          {type === 'dukaan' && (
            <div className="dukaan-grid">
              {products.map((p) => (
                <article key={p.slug} className="product-card">
                  <img src={p.image} alt={p.title} />
                  <div className="product-card-body">
                    <span className="product-badge">{p.badge}</span>
                    <h4 style={{ margin: '4px 0 0', fontSize: '14.5px' }}>{p.title}</h4>
                    <strong style={{ color: '#1b4d89' }}>{formatINR(p.price)}</strong>
                    <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#2b4a70' }}>{p.description}</p>
                    <button
                      type="button"
                      className="product-add-btn"
                      onClick={() => {
                        onClose();
                        onAddToCart(p);
                      }}
                    >
                      Add to Bag
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {type === 'questions' && (
            <div>
              <details className="faq-item" open>
                <summary>How do I get the free ChhabiKatha&apos;s Colouring Book?</summary>
                <p>
                  The first 200 pre-orders of the 2027 Calendar automatically include the colouring book freebie in the
                  box—no coupon code needed!
                </p>
              </details>
              <details className="faq-item">
                <summary>When will the standalone colouring book launch?</summary>
                <p>
                  It is currently in production! Fill out the brown blob waitlist form on the homepage and we will email
                  you as soon as it goes live.
                </p>
              </details>
              <details className="faq-item">
                <summary>Is shipping really free over Rs. 1499?</summary>
                <p>Yes! Any order above Rs. 1499 qualifies automatically for free shipping across India.</p>
              </details>
              <details className="faq-item">
                <summary>Is this Minty approved?</summary>
                <p>Minty approved (maybe). Mostly in exchange for belly rubs and afternoon naps.</p>
              </details>
            </div>
          )}

          {type === 'contact' && (
            <>
              <p style={{ marginTop: 0 }}>
                Got a question about your order or want to say hi? Write to us below or email{' '}
                <a href="mailto:chhabikatha@gmail.com">
                  <strong>chhabikatha@gmail.com</strong>
                </a>
                .
              </p>
              <form className="modal-form" onSubmit={handleContactSubmit}>
                <input
                  type="text"
                  placeholder="Your Name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
                <input
                  type="email"
                  placeholder="Your Email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                  required
                />
                <textarea
                  rows={4}
                  placeholder="Tell us what's on your mind..."
                  value={contactForm.message}
                  onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                  required
                />
                <button type="submit" className="purple-cta-btn" style={{ padding: '12px' }} disabled={busy}>
                  {busy ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </>
          )}

          {type === 'secret-club' && (
            <>
              <p style={{ marginTop: 0 }}>
                Welcome to the <strong>ChhabiKatha Secret Club</strong>! Members get early access to calendar drops,
                printable phone wallpapers, and studio behind-the-scenes.
              </p>
              <form className="modal-form" onSubmit={handleSecretSubmit}>
                <input
                  type="email"
                  placeholder="Enter your email for your secret passcode"
                  value={secretEmail}
                  onChange={(e) => setSecretEmail(e.target.value)}
                  required
                />
                <button type="submit" className="lime-submit-btn" style={{ borderRadius: '8px' }} disabled={busy}>
                  {busy ? 'Joining...' : 'Join Secret Club'}
                </button>
              </form>
            </>
          )}

          {type === 'account' && (
            <>
              {authUser ? (
                <div className="order-card" style={{ marginTop: 0, marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {authUser.avatar && (
                        <img
                          src={authUser.avatar}
                          alt={authUser.name}
                          style={{ width: '38px', height: '38px', borderRadius: '50%' }}
                        />
                      )}
                      <div>
                        <strong>{authUser.name}</strong>
                        <p style={{ margin: 0, fontSize: '12px', color: '#466184' }}>{authUser.email}</p>
                        {authUser.phone && (
                          <p style={{ margin: 0, fontSize: '12px', color: '#466184' }}>{authUser.phone}</p>
                        )}
                      </div>
                    </div>
                    <button type="button" className="admin-delete-btn" onClick={onLogout}>
                      Logout
                    </button>
                  </div>

                  <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e1ebf7' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '13px' }}>Your Orders ({myOrders.length})</strong>
                      <button
                        type="button"
                        className="admin-action-link"
                        onClick={() => {
                          onClose();
                          navigate('/my-orders');
                        }}
                      >
                        View My Orders
                      </button>
                    </div>
                    {myOrders.length === 0 ? (
                      <p style={{ margin: '6px 0 0', fontSize: '12.5px', color: '#466184' }}>
                        No orders placed from this account yet.
                      </p>
                    ) : (
                      myOrders.map((ord) => (
                        <p key={ord.orderId || ord.orderNumber} style={{ margin: '6px 0 0', fontSize: '12.5px' }}>
                          <strong>{ord.orderId || ord.orderNumber}</strong> — {ord.orderStatus || ord.status} (₹
                          {ord.totalAmount ?? ord.total})
                        </p>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #d5e3f5' }}>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    <button
                      type="button"
                      className={authTab === 'login' ? 'purple-cta-btn' : 'admin-action-link'}
                      style={{ padding: '7px 14px', borderRadius: '8px' }}
                      onClick={() => setAuthTab('login')}
                    >
                      Login
                    </button>
                    <button
                      type="button"
                      className={authTab === 'register' ? 'purple-cta-btn' : 'admin-action-link'}
                      style={{ padding: '7px 14px', borderRadius: '8px' }}
                      onClick={() => setAuthTab('register')}
                    >
                      Register
                    </button>
                  </div>

                  <form className="modal-form" onSubmit={handleManualAuthSubmit} style={{ marginBottom: '12px' }}>
                    {authTab === 'register' && (
                      <>
                        <input
                          type="text"
                          placeholder="Full Name *"
                          value={authForm.name}
                          onChange={(e) => setAuthForm((f) => ({ ...f, name: e.target.value }))}
                          required
                        />
                        <input
                          type="tel"
                          placeholder="Phone Number (10 digits) *"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm((f) => ({ ...f, phone: e.target.value }))}
                          required
                        />
                      </>
                    )}
                    <input
                      type="email"
                      placeholder="Email *"
                      value={authForm.email}
                      onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
                      required
                    />
                    <input
                      type="password"
                      placeholder="Password (min 6 chars) *"
                      value={authForm.password}
                      onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
                      required
                    />
                    <button type="submit" className="purple-cta-btn" style={{ padding: '10px' }} disabled={busy}>
                      {busy ? 'Please wait...' : authTab === 'register' ? 'Create Account' : 'Login'}
                    </button>
                  </form>

                  {googleClientId && (
                    <div>
                      <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#466184' }}>Or continue with Google:</p>
                      <div ref={googleBtnRef} />
                    </div>
                  )}
                </div>
              )}

              <p style={{ marginTop: 0 }}>Track your order by entering your Order ID and registered phone number:</p>
              <form className="modal-form" onSubmit={handleLookupSubmit}>
                <input
                  type="text"
                  placeholder="Order ID (e.g. ORD-12345)"
                  value={lookupOrderId}
                  onChange={(e) => setLookupOrderId(e.target.value)}
                  required
                />
                <input
                  type="tel"
                  placeholder="Registered Phone Number"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  required
                />
                <button type="submit" className="product-add-btn" disabled={busy}>
                  {busy ? 'Tracking...' : 'Track Order'}
                </button>
              </form>
              {trackedOrder && (
                <div className="order-card" style={{ marginTop: '14px' }}>
                  <p style={{ margin: '0 0 6px' }}><strong>Order ID:</strong> {trackedOrder.orderId}</p>
                  <p style={{ margin: '0 0 6px' }}><strong>Product:</strong> {trackedOrder.productName}</p>
                  <p style={{ margin: '0 0 6px' }}><strong>Payment Status:</strong> {trackedOrder.paymentStatus}</p>
                  <p style={{ margin: '0 0 6px' }}><strong>Order Status:</strong> {trackedOrder.orderStatus}</p>
                  {trackedOrder.courierName && (
                    <p style={{ margin: '0 0 6px' }}><strong>Courier:</strong> {trackedOrder.courierName}</p>
                  )}
                  {trackedOrder.trackingNumber && (
                    <p style={{ margin: '0 0 6px' }}><strong>Tracking Number:</strong> {trackedOrder.trackingNumber}</p>
                  )}
                  <p style={{ margin: 0, fontSize: '12px', color: '#466184' }}>
                    Ordered on: {trackedOrder.orderDate ? new Date(trackedOrder.orderDate).toLocaleDateString() : '-'}
                  </p>
                </div>
              )}
            </>
          )}

          {type === 'order-success' && order && (
            <div>
              <p style={{ marginTop: 0 }}>
                Thank you, <strong>{order.customerName}</strong>! Your 2027 good karma is officially reserved.
              </p>
              <div className="order-card">
                <p style={{ margin: '0 0 6px' }}>
                  <strong>Order Number:</strong> {order.orderNumber}
                </p>
                <p style={{ margin: '0 0 6px' }}>
                  <strong>Total Paid:</strong> {formatINR(order.total)} (Shipping: {formatINR(order.shippingFee)})
                </p>
                {order.includesFreeColouringBook && (
                  <p style={{ margin: 0, color: '#1b4d89', fontWeight: 700 }}>
                    Free ChhabiKatha&apos;s Colouring Book included!
                  </p>
                )}
              </div>
            </div>
          )}

          {type === 'policy' &&
            POLICY_MAP[policyKey]?.paragraphs.map((text, idx) => (
              <p key={idx} style={{ marginTop: idx === 0 ? 0 : undefined, lineHeight: 1.6 }}>
                {text}
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}
