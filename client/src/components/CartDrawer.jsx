import { useState } from 'react';

function formatINR(amount) {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

export default function CartDrawer({
  isOpen,
  cart,
  onClose,
  onUpdateQty,
  onBrowseDukaan,
  onOrderCreated
}) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const remaining = Math.max(0, 1499 - subtotal);
  const hasCalendar = cart.some((item) => item.slug === 'calendar-2027' || item.slug === 'karma-bundle');

  async function handleCheckout(e) {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerName.trim() || !customerEmail.trim()) {
      setErrorMsg('Please enter your name and email to place your pre-order.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          shippingAddress: shippingAddress.trim(),
          items: cart.map((item) => ({ slug: item.slug, qty: item.qty }))
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed.');
      setCustomerName('');
      setCustomerEmail('');
      setShippingAddress('');
      onOrderCreated(data.order);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {isOpen && <div className="drawer-backdrop" onClick={onClose} />}
      <aside className={`cart-drawer ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen} aria-label="Shopping Bag">
        <div className="drawer-header">
          <h3>Your Dukaan Bag</h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close bag">
            &times;
          </button>
        </div>

        <div className="free-ship-banner">
          {subtotal >= 1499 ? (
            <>
              Woohoo! You unlocked <strong>FREE SHIPPING</strong>!
            </>
          ) : (
            <>
              Add <strong>{formatINR(remaining)}</strong> more for FREE shipping!
            </>
          )}
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div className="cart-empty">
              <p>
                <strong>Your Dukaan bag is empty!</strong>
              </p>
              <p>Pre-order the 2027 Calendar to grab the free colouring book.</p>
              <button type="button" className="product-add-btn" onClick={onBrowseDukaan}>
                Browse Dukaan
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.slug} className="cart-item">
                <img src={item.image} alt={item.title} />
                <div className="cart-item-info">
                  <p className="cart-item-title">{item.title}</p>
                  <p className="cart-item-price">{formatINR(item.price)}</p>
                  <div className="qty-controls">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => onUpdateQty(item.slug, -1)}
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span>{item.qty}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => onUpdateQty(item.slug, 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <form className="drawer-footer" onSubmit={handleCheckout}>
          <div className="cart-total-row">
            <span>Subtotal</span>
            <strong>{formatINR(subtotal)}</strong>
          </div>
          {hasCalendar && (
            <p className="freebie-note">Yay! Includes FREE Colouring Book (First 200 orders)!</p>
          )}
          {cart.length > 0 && (
            <div className="modal-form">
              <input
                type="text"
                placeholder="Your Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="Email for Order Confirmation *"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="City / Delivery Address (optional)"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
              />
              {errorMsg && <p style={{ margin: 0, color: '#b42318', fontSize: '12px' }}>{errorMsg}</p>}
            </div>
          )}
          <button type="submit" className="checkout-btn" disabled={cart.length === 0 || submitting}>
            {submitting ? 'Placing Pre-Order...' : 'Pre-Order Checkout'}
          </button>
        </form>
      </aside>
    </>
  );
}
