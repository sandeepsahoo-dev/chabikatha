import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE } from '../apiBase.js';

function formatRs(val) {
  return `₹${val.toFixed(2)}`;
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage({ cart, onOrderCreated, onOpenAccount }) {
  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    country: 'India',
    address: '',
    city: '',
    region: 'West Bengal',
    zip: '700008'
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const delivery = cart.length > 0 ? 63 : 0;
  const total = subtotal + delivery;
  const igst = total * 0.1525;

  async function handleSubmit(e) {
    e.preventDefault();
    if (cart.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    setSubmitting(true);
    setError('');

    const customerName = `${form.firstName} ${form.lastName}`.trim();
    const customerEmail = form.email.trim();
    const shippingAddress = `${form.address}, ${form.city}, ${form.region} ${form.zip}, ${form.country}`;
    const items = cart.map((item) => ({ slug: item.slug, qty: item.qty }));

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Could not load Razorpay Checkout. Check your internet connection.');
      }

      const orderRes = await fetch(`${API_BASE}/api/payments/razorpay/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items })
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Could not initiate Razorpay order.');
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'ChhabiKatha',
        description: '2027 Calendar & Dukaan Pre-Order',
        order_id: orderData.orderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: form.phone.trim()
        },
        theme: { color: '#1b4d89' },
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payments/razorpay/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                customerName,
                customerEmail,
                shippingAddress,
                items
              })
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(verifyData.error || 'Payment verification failed.');
            }
            onOrderCreated(verifyData.order);
          } catch (err) {
            setError(err.message);
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => setSubmitting(false)
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="checkout-page-shell">
      <header className="checkout-topbar">
        <div className="checkout-brand">
          <span className="checkout-mini-logo">ChhabiKatha</span>
          <span className="checkout-title">CHECKOUT</span>
        </div>
        <Link to="/dukaan" className="checkout-continue-link">
          Continue Browsing
        </Link>
      </header>

      <div className="checkout-grid">
        <form className="checkout-left" onSubmit={handleSubmit}>
          <div className="checkout-login-pill">
            Have an account?{' '}
            <button type="button" className="link-inline-btn" onClick={onOpenAccount}>
              Log in
            </button>
          </div>

          <h2 className="checkout-section-h2">Customer details</h2>

          <label className="chk-field">
            <span>Email *</span>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </label>

          <div className="chk-two-col">
            <label className="chk-field">
              <span>First name *</span>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
              />
            </label>
            <label className="chk-field">
              <span>Last name *</span>
              <input
                type="text"
                required
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
              />
            </label>
          </div>

          <label className="chk-field">
            <span>Phone *</span>
            <div className="phone-input-wrap">
              <span className="flag-prefix">🇮🇳</span>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
          </label>

          <p className="chk-address-warning">
            Kindly double check your address &amp; pincode before ordering. Any non-delivery due to incomplete / incorrect
            address is non-refundable
          </p>

          <h2 className="checkout-section-h2">Delivery details</h2>

          <label className="chk-field">
            <span>Country/Region *</span>
            <select value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}>
              <option value="India">India</option>
            </select>
          </label>

          <label className="chk-field">
            <span>Address *</span>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </label>

          <label className="chk-field">
            <span>City *</span>
            <input
              type="text"
              required
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            />
          </label>

          <label className="chk-field">
            <span>Region *</span>
            <select value={form.region} onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}>
              <option value="West Bengal">West Bengal</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Delhi">Delhi</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
            </select>
          </label>

          <label className="chk-field">
            <span>Zip / Postal code *</span>
            <input
              type="text"
              required
              value={form.zip}
              onChange={(e) => setForm((f) => ({ ...f, zip: e.target.value }))}
            />
          </label>

          {error && <p style={{ color: '#b42318', fontSize: '13px', margin: '4px 0' }}>{error}</p>}

          <button type="submit" className="chk-continue-btn" disabled={submitting}>
            {submitting ? 'Processing...' : 'Continue'}
          </button>

          <p className="chk-delivery-method-muted">Delivery method</p>
        </form>

        <aside className="checkout-right">
          <div className="chk-summary-top">
            <h3>Order summary ({cart.reduce((s, i) => s + i.qty, 0)} item)</h3>
            <Link to="/cart" aria-label="Edit cart" style={{ color: '#1b4d89', textDecoration: 'none' }}>
              &#9998;
            </Link>
          </div>

          {cart.map((item) => (
            <div key={item.slug} className="chk-summary-item">
              <div className="chk-thumb-badge-wrap">
                <img src={item.image} alt={item.title} />
                <span className="chk-qty-pill">{item.qty}</span>
              </div>
              <span className="chk-item-name">{item.title}</span>
              <span className="chk-item-price">{formatRs(item.price * item.qty)}</span>
            </div>
          ))}

          <div className="chk-promo-box">&#127991; Enter a promo code</div>

          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatRs(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Delivery</span>
            <span>{formatRs(delivery)}</span>
          </div>
          <div className="summary-total-row" style={{ marginTop: '10px' }}>
            <span>Total</span>
            <span>{formatRs(total)}</span>
          </div>
          <p className="summary-tax-note">Includes {formatRs(igst)} IGST</p>
        </aside>
      </div>
    </div>
  );
}
