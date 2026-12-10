import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function formatRs(val) {
  return `₹${val.toFixed(2)}`;
}

export default function CartDrawer({ isOpen, cart, onClose, onUpdateQty, onRemoveItem, onBrowseDukaan }) {
  const navigate = useNavigate();
  const [showPromo, setShowPromo] = useState(false);
  const [promo, setPromo] = useState('');

  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <>
      {isOpen && <div className="drawer-backdrop" onClick={onClose} />}
      <aside className={`cart-drawer ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen} aria-label="My cart">
        <div className="drawer-header">
          <h3>
            My cart ({totalCount} {totalCount === 1 ? 'item' : 'items'})
          </h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close bag">
            &times;
          </button>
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
              <div key={item.slug} className="drawer-shot-item">
                <img src={item.image} alt={item.title} className="drawer-shot-thumb" />
                <div className="drawer-shot-info">
                  <p className="cart-item-title">{item.title}</p>
                  <div className="drawer-shot-controls-row">
                    <div className="cart-stepper">
                      <button type="button" onClick={() => onUpdateQty(item.slug, -1)} aria-label="Decrease">
                        &minus;
                      </button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => onUpdateQty(item.slug, 1)} aria-label="Increase">
                        +
                      </button>
                    </div>
                    <span className="drawer-shot-price">{formatRs(item.price * item.qty)}</span>
                  </div>
                </div>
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
        </div>

        <div className="drawer-footer">
          <button type="button" className="cart-text-action" onClick={() => setShowPromo((s) => !s)}>
            &#127991; Enter a promo code
          </button>
          {showPromo && (
            <input
              type="text"
              className="cart-inline-input"
              placeholder="Enter promo code"
              value={promo}
              onChange={(e) => setPromo(e.target.value)}
            />
          )}

          <div className="cart-total-row" style={{ marginTop: '6px' }}>
            <span>Estimated total</span>
            <strong>{formatRs(subtotal)}</strong>
          </div>

          <button
            type="button"
            className="checkout-btn"
            onClick={() => {
              onClose();
              navigate('/cart');
            }}
          >
            View cart
          </button>
        </div>
      </aside>
    </>
  );
}
