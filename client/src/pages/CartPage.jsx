import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function formatRs(val) {
  return `₹${val.toFixed(2)}`;
}

export default function CartPage({ cart, authUser, onUpdateQty, onRemoveItem, onRequireLoginForCheckout }) {
  const navigate = useNavigate();
  const [showPromo, setShowPromo] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState('');

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const delivery = cart.length > 0 ? 63 : 0;
  const total = subtotal + delivery;

  return (
    <section className="cart-page-section">
      <div className="cart-page-container">
        <div className="cart-page-left">
          <h2 className="cart-page-heading">My cart</h2>
          <div className="cart-line-divider" />

          {cart.length === 0 ? (
            <div className="cart-page-empty">
              <p>Your cart is empty.</p>
              <Link to="/dukaan" className="dukaan-add-pill" style={{ display: 'inline-block', textDecoration: 'none' }}>
                Go to Dukaan
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.slug} className="cart-page-item-row">
                <img src={item.image} alt={item.title} className="cart-page-thumb" />
                <div className="cart-page-item-details">
                  <p className="cart-page-item-title">{item.title}</p>
                  <p className="cart-page-item-unit">{formatRs(item.price)}</p>
                </div>
                <div className="cart-stepper">
                  <button type="button" onClick={() => onUpdateQty(item.slug, -1)} aria-label="Decrease">
                    &minus;
                  </button>
                  <span>{item.qty}</span>
                  <button type="button" onClick={() => onUpdateQty(item.slug, 1)} aria-label="Increase">
                    +
                  </button>
                </div>
                <div className="cart-page-item-total">{formatRs(item.price * item.qty)}</div>
                <button
                  type="button"
                  className="trash-icon-btn"
                  onClick={() => onRemoveItem(item.slug)}
                  aria-label="Remove item"
                >
                  &#128465;
                </button>
              </div>
            ))
          )}

          <div className="cart-line-divider" />

          <div className="cart-extras">
            <button type="button" className="cart-text-action" onClick={() => setShowPromo((s) => !s)}>
              &#127991; Enter a promo code
            </button>
            {showPromo && (
              <input
                type="text"
                className="cart-inline-input"
                placeholder="Enter promo code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
              />
            )}

            <button type="button" className="cart-text-action" onClick={() => setShowNote((s) => !s)}>
              &#128196; Add a note for ChhabiKatha?
            </button>
            {showNote && (
              <textarea
                rows={2}
                className="cart-inline-input"
                placeholder="Write a note..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            )}
          </div>
        </div>

        <aside className="cart-page-summary">
          <h2 className="cart-page-heading">Order summary</h2>
          <div className="cart-line-divider" />

          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatRs(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Delivery</span>
            <span>{formatRs(delivery)}</span>
          </div>
          <p className="summary-region">West Bengal, India</p>

          <div className="cart-line-divider" />

          <div className="summary-total-row">
            <span>Total</span>
            <span>{formatRs(total)}</span>
          </div>
          <p className="summary-tax-note">Tax included</p>

          <button
            type="button"
            className="summary-checkout-btn"
            disabled={cart.length === 0}
            onClick={() => {
              if (!authUser) {
                onRequireLoginForCheckout();
                return;
              }
              navigate('/checkout');
            }}
          >
            Checkout
          </button>
          <p className="secure-checkout-note">&#128274; Secure Checkout</p>
        </aside>
      </div>
    </section>
  );
}
