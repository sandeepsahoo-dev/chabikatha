import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE } from '../apiBase.js';

const STEPS = ['pending_payment', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function MyOrdersPage({ authUser, authToken, onOpenAccount }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authToken) {
      setLoading(false);
      return;
    }
    fetch(`${API_BASE}/api/orders/my-orders`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.orders) setOrders(data.orders);
      })
      .finally(() => setLoading(false));
  }, [authToken]);

  if (!authUser || !authToken) {
    return (
      <section className="admin-gate-section">
        <div className="admin-gate-card" style={{ textAlign: 'center' }}>
          <h2>My Orders</h2>
          <p>Please log in to view your order history and live shipping status.</p>
          <button type="button" className="purple-cta-btn" style={{ padding: '12px' }} onClick={onOpenAccount}>
            Login / Register
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-dashboard">
      <div className="admin-header-bar">
        <div>
          <h2>My Orders ({orders.length})</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#466184' }}>
            Signed in as {authUser.name} ({authUser.email})
          </p>
        </div>
        <Link to="/dukaan" className="admin-action-link">
          Continue Shopping
        </Link>
      </div>

      {loading ? (
        <p>Loading your orders...</p>
      ) : orders.length === 0 ? (
        <div className="order-card">
          <p style={{ margin: 0 }}>You haven&apos;t placed any orders yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {orders.map((ord) => {
            const currentStep = STEPS.indexOf(ord.orderStatus || 'pending_payment');
            return (
              <div key={ord.orderId || ord.orderNumber} className="order-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <strong>{ord.orderId || ord.orderNumber}</strong>
                  <span style={{ fontSize: '12.5px', color: '#466184' }}>
                    {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
                <p style={{ margin: '6px 0' }}>
                  <strong>Items:</strong> {(ord.items || []).map((i) => `${i.title} (x${i.qty})`).join(', ')}
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Total Paid:</strong> ₹{ord.totalAmount ?? ord.total} ·{' '}
                  <strong>Payment:</strong> <span className={`status-pill sp-${ord.paymentStatus}`}>{ord.paymentStatus}</span>
                </p>
                <p style={{ margin: '4px 0' }}>
                  <strong>Delivery Address:</strong> {ord.shippingAddress}, {ord.city}, {ord.state} - {ord.pinCode}
                </p>
                {ord.trackingNumber && (
                  <p style={{ margin: '4px 0' }}>
                    <strong>Courier:</strong> {ord.courierName || 'Courier'} · <strong>Tracking:</strong> {ord.trackingNumber}
                  </p>
                )}

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                  {STEPS.map((st, idx) => (
                    <span
                      key={st}
                      className={`status-pill ${idx <= currentStep ? 'sp-paid' : ''}`}
                      style={{ opacity: idx <= currentStep ? 1 : 0.45 }}
                    >
                      {st.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
