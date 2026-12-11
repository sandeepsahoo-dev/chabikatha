import { useRef, useState } from 'react';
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

export default function CheckoutPage({ cart, authUser, onOrderCreated, onOpenAccount }) {
  const nameParts = (authUser?.name || '').trim().split(/\s+/);
  const [form, setForm] = useState({
    email: authUser?.email || '',
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    phone: authUser?.phone || '',
    country: 'India',
    houseNumber: '',
    street: '',
    city: '',
    district: '',
    region: 'West Bengal',
    zip: '700008'
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [paymentMode, setPaymentMode] = useState('razorpay');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const idempotencyRef = useRef(`idem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const delivery = cart.length > 0 ? 63 : 0;
  const total = subtotal + delivery;
  const igst = total * 0.1525;

  if (!authUser) {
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
        <section className="admin-gate-section">
          <div className="admin-gate-card" style={{ textAlign: 'center' }}>
            <h2>Login Required</h2>
            <p>Please log in or register first to place your order. You will be redirected right back to checkout.</p>
            <button type="button" className="purple-cta-btn" style={{ padding: '12px' }} onClick={onOpenAccount}>
              Login / Register to Continue
            </button>
          </div>
        </section>
      </div>
    );
  }

  function handleScreenshotChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setScreenshotDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (cart.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!/^\d{6}$/.test(form.zip.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    if (paymentMode === 'manual_upi' && !screenshotDataUrl) {
      setError('Please upload your UPI payment screenshot.');
      return;
    }

    setSubmitting(true);
    setError('');

    const customerName = `${form.firstName} ${form.lastName}`.trim();
    const customerEmail = form.email.trim();
    const items = cart.map((item) => ({ slug: item.slug, qty: item.qty }));

    try {
      // Step 1: Create pending_payment order in MongoDB (idempotent)
      const createRes = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone: form.phone.trim(),
          shippingAddress: `${form.houseNumber.trim()}, ${form.street.trim()}`,
          houseNumber: form.houseNumber.trim(),
          street: form.street.trim(),
          city: form.city.trim(),
          district: form.district.trim(),
          state: form.region,
          pinCode: form.zip.trim(),
          country: form.country,
          items,
          paymentMethod: paymentMode,
          idempotencyKey: idempotencyRef.current
        })
      });
      const createData = await createRes.json();
      if (!createRes.ok) {
        throw new Error(createData.error || 'Could not create order.');
      }
      const appOrder = createData.order;
      const resolvedOrderId = appOrder?.orderId || appOrder?.orderNumber;
      if (!resolvedOrderId) {
        throw new Error('Order created without an Order ID.');
      }

      // Optional Manual UPI flow
      if (paymentMode === 'manual_upi') {
        const upiRes = await fetch(`${API_BASE}/api/payment/manual-upi`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: appOrder.orderId,
            screenshotDataUrl
          })
        });
        const upiData = await upiRes.json();
        if (!upiRes.ok) {
          throw new Error(upiData.error || 'Could not upload payment screenshot.');
        }
        onOrderCreated(upiData.order);
        return;
      }

      // Step 2: Razorpay Standard Checkout
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Could not load Razorpay Checkout. Check your internet connection.');
      }

      const rzpOrderRes = await fetch(`${API_BASE}/api/payment/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: resolvedOrderId })
      });
      const rzpOrderData = await rzpOrderRes.json();
      if (!rzpOrderRes.ok) {
        throw new Error(rzpOrderData.error || 'Could not initiate Razorpay order.');
      }

      const options = {
        key: rzpOrderData.keyId,
        amount: rzpOrderData.amount,
        currency: rzpOrderData.currency,
        name: 'ChhabiKatha',
        description: `Order ${appOrder.orderId}`,
        order_id: rzpOrderData.orderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: form.phone.trim()
        },
        theme: { color: '#1b4d89' },
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${API_BASE}/api/payment/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                orderId: appOrder.orderId,
                ...response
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
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setSubmitting(false);
      });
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
            {authUser ? (
              <span>Signed in as <strong>{authUser.name}</strong> ({authUser.email})</span>
            ) : (
              <>
                Please{' '}
                <button type="button" className="link-inline-btn" onClick={onOpenAccount}>
                  Log in / Register
                </button>{' '}
                before placing your order.
              </>
            )}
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

          <div className="chk-two-col">
            <label className="chk-field">
              <span>House / Flat Number *</span>
              <input
                type="text"
                required
                value={form.houseNumber}
                onChange={(e) => setForm((f) => ({ ...f, houseNumber: e.target.value }))}
              />
            </label>
            <label className="chk-field">
              <span>Street / Locality *</span>
              <input
                type="text"
                required
                value={form.street}
                onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))}
              />
            </label>
          </div>

          <div className="chk-two-col">
            <label className="chk-field">
              <span>Village / City *</span>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              />
            </label>
            <label className="chk-field">
              <span>District *</span>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
              />
            </label>
          </div>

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

          <div style={{ margin: '12px 0', display: 'flex', gap: '16px', fontSize: '13px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="paymentMode"
                checked={paymentMode === 'razorpay'}
                onChange={() => setPaymentMode('razorpay')}
              />
              <span>Razorpay (UPI / Cards / NetBanking)</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="paymentMode"
                checked={paymentMode === 'manual_upi'}
                onChange={() => setPaymentMode('manual_upi')}
              />
              <span>Manual UPI Screenshot</span>
            </label>
          </div>

          {paymentMode === 'manual_upi' && (
            <label className="chk-field">
              <span>Upload UPI Payment Screenshot (JPG, PNG, WebP) *</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleScreenshotChange} />
            </label>
          )}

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
