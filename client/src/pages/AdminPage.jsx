import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE } from '../apiBase.js';

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

const EMPTY_FORM = {
  title: '',
  price: '675',
  stock: '200',
  status: 'Active',
  category: 'calendar',
  badge: 'pre-order',
  description: '',
  image: '/assets/calendar-polaroid.png',
  previewImages: []
};

export default function AdminPage({ products, onProductsChanged, onToast }) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [adminCode, setAdminCode] = useState(() => sessionStorage.getItem('nd_admin_code') || '');
  const [authError, setAuthError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingSlug, setEditingSlug] = useState(null);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalOrders: 0,
    paidOrders: 0,
    pendingPayments: 0,
    totalRevenue: 0,
    shippedOrders: 0,
    deliveredOrders: 0
  });
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [reviewModalProduct, setReviewModalProduct] = useState(null);
  const [orderPatch, setOrderPatch] = useState({
    orderStatus: 'confirmed',
    paymentStatus: 'paid',
    courierName: '',
    trackingNumber: ''
  });

  async function fetchAdminOrders(code = adminCode) {
    if (!code) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/orders`, {
        headers: { 'x-admin-passcode': code }
      });
      if (!res.ok) return;
      const data = await res.json();
      setOrders(data.orders || []);
      if (data.stats) setStats(data.stats);
    } catch {}
  }

  useEffect(() => {
    if (adminCode) fetchAdminOrders(adminCode);
  }, [adminCode]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput })
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Incorrect passcode.');
        return;
      }
      sessionStorage.setItem('nd_admin_code', passcodeInput);
      setAdminCode(passcodeInput);
      setPasscodeInput('');
      onToast('Admin access granted!');
    } catch {
      setAuthError('Could not verify passcode.');
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('nd_admin_code');
    setAdminCode('');
    setEditingSlug(null);
    setForm(EMPTY_FORM);
  }

  async function handleMainImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    setForm((f) => ({ ...f, image: dataUrl }));
  }

  async function handlePreviewImagesUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const urls = await Promise.all(files.map(readFileAsDataUrl));
    setForm((f) => ({ ...f, previewImages: [...f.previewImages, ...urls] }));
  }

  function removePreviewAt(index) {
    setForm((f) => ({
      ...f,
      previewImages: f.previewImages.filter((_, idx) => idx !== index)
    }));
  }

  function startEdit(product) {
    setEditingSlug(product.slug);
    setForm({
      title: product.title,
      price: String(product.price),
      stock: String(product.stock ?? 200),
      status: product.status || 'Active',
      category: product.category || 'calendar',
      badge: product.badge || '',
      description: product.description || '',
      image: product.image || '/assets/calendar-polaroid.png',
      previewImages: Array.isArray(product.previewImages) ? product.previewImages : []
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const url = editingSlug ? `${API_BASE}/api/admin/products/${editingSlug}` : `${API_BASE}/api/admin/products`;
      const method = editingSlug ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-passcode': adminCode
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          stock: Math.max(0, Number(form.stock) || 0)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product.');
      onToast(editingSlug ? 'Product updated!' : 'New product added!');
      setForm(EMPTY_FORM);
      setEditingSlug(null);
      await onProductsChanged();
    } catch (err) {
      onToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(slug) {
    if (!window.confirm('Delete this product?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/products/${slug}`, {
        method: 'DELETE',
        headers: { 'x-admin-passcode': adminCode }
      });
      if (!res.ok) throw new Error('Delete failed.');
      onToast('Product deleted.');
      await onProductsChanged();
    } catch (err) {
      onToast(err.message);
    }
  }

  if (!adminCode) {
    async function handleAdminDeleteReview(productSlug, reviewId) {
    if (!window.confirm('Delete this customer review?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/products/${productSlug}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { 'x-admin-passcode': adminCode }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete review.');
      setReviewModalProduct(data.product);
      onToast('Customer review deleted.');
      await onProductsChanged();
    } catch (err) {
      onToast(err.message);
    }
  }

  return (
      <section className="admin-gate-section">
        <form className="admin-gate-card" onSubmit={handleLogin}>
          <h2>Admin Access</h2>
          <p>Enter the admin passcode to manage calendars, products, and preview images.</p>
          <input
            type="password"
            placeholder="Enter Admin Passcode"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            required
          />
          {authError && <p className="admin-error-text">{authError}</p>}
          <button type="submit" className="purple-cta-btn" style={{ width: '100%', padding: '12px' }}>
            Unlock Admin
          </button>
        </form>
        {reviewModalProduct && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewModalProduct(null);
          }}
        >
          <div className="site-modal">
            <div className="modal-top">
              <h3>Reviews — {reviewModalProduct.title}</h3>
              <button type="button" className="close-btn" onClick={() => setReviewModalProduct(null)}>
                &times;
              </button>
            </div>
            <div className="modal-body">
              {(reviewModalProduct.reviews || []).length === 0 ? (
                <p>No customer reviews yet for this product.</p>
              ) : (
                <div className="reviews-list">
                  {reviewModalProduct.reviews.map((rev) => (
                    <div key={rev._id} className="review-card">
                      <div className="review-card-top">
                        <strong>{rev.author}</strong>
                        <span className="review-stars">{'★'.repeat(rev.rating)}</span>
                      </div>
                      <p style={{ marginBottom: '8px' }}>{rev.comment}</p>
                      <button
                        type="button"
                        className="admin-delete-btn"
                        onClick={() => handleAdminDeleteReview(reviewModalProduct.slug, rev._id)}
                      >
                        Delete Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
    );
  }

  function openOrderDetails(order) {
    setSelectedOrder(order);
    setOrderPatch({
      orderStatus: order.orderStatus || 'pending_payment',
      paymentStatus: order.paymentStatus || 'pending',
      courierName: order.courierName || '',
      trackingNumber: order.trackingNumber || ''
    });
  }

  async function handleUpdateOrder(e) {
    e.preventDefault();
    if (!selectedOrder) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/orders/${selectedOrder.orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-passcode': adminCode
        },
        body: JSON.stringify(orderPatch)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update order.');
      onToast(`Order ${selectedOrder.orderId} updated!`);
      setSelectedOrder(null);
      await fetchAdminOrders();
    } catch (err) {
      onToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminDeleteReview(productSlug, reviewId) {
    if (!window.confirm('Delete this customer review?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/products/${productSlug}/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { 'x-admin-passcode': adminCode }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete review.');
      setReviewModalProduct(data.product);
      onToast('Customer review deleted.');
      await onProductsChanged();
    } catch (err) {
      onToast(err.message);
    }
  }

  return (
    <section className="admin-dashboard">
      <div className="admin-header-bar">
        <div>
          <h2>ChhabiKatha Admin Dashboard</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#466184' }}>
            Manage orders, payments, shipping, and Dukaan products.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={activeTab === 'orders' ? 'purple-cta-btn' : 'product-add-btn'}
            style={{ padding: '10px 16px' }}
            onClick={() => setActiveTab('orders')}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            className={activeTab === 'products' ? 'purple-cta-btn' : 'product-add-btn'}
            style={{ padding: '10px 16px' }}
            onClick={() => setActiveTab('products')}
          >
            Products ({products.length})
          </button>
          <button type="button" className="product-add-btn" onClick={handleLogout}>
            Lock Admin
          </button>
        </div>
      </div>

      {activeTab === 'orders' && (
        <div>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <span>Total Orders</span>
              <strong>{stats.totalOrders}</strong>
            </div>
            <div className="admin-kpi-card">
              <span>Paid Orders</span>
              <strong>{stats.paidOrders}</strong>
            </div>
            <div className="admin-kpi-card">
              <span>Pending Payments</span>
              <strong>{stats.pendingPayments}</strong>
            </div>
            <div className="admin-kpi-card">
              <span>Total Revenue</span>
              <strong>₹{stats.totalRevenue}</strong>
            </div>
            <div className="admin-kpi-card">
              <span>Shipped Orders</span>
              <strong>{stats.shippedOrders}</strong>
            </div>
            <div className="admin-kpi-card">
              <span>Delivered Orders</span>
              <strong>{stats.deliveredOrders}</strong>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: '24px' }}>
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((ord) => (
                    <tr key={ord.orderId}>
                      <td><strong>{ord.orderId}</strong></td>
                      <td>{ord.customerName}</td>
                      <td>{ord.customerPhone}</td>
                      <td>{(ord.items || []).map((i) => i.title).join(', ')}</td>
                      <td>{ord.quantity}</td>
                      <td>₹{ord.totalAmount ?? ord.total}</td>
                      <td><span className={`status-pill sp-${ord.paymentStatus}`}>{ord.paymentStatus}</span></td>
                      <td><span className={`status-pill sp-${ord.orderStatus}`}>{ord.orderStatus}</span></td>
                      <td>{ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : '-'}</td>
                      <td>
                        <button type="button" className="admin-action-btn" onClick={() => openOrderDetails(ord)}>
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="site-modal">
            <div className="modal-top">
              <h3>Order {selectedOrder.orderId}</h3>
              <button type="button" className="close-btn" onClick={() => setSelectedOrder(null)}>
                &times;
              </button>
            </div>
            <div className="modal-body">
              <p><strong>Customer:</strong> {selectedOrder.customerName} ({selectedOrder.customerPhone})</p>
              <p><strong>Email:</strong> {selectedOrder.customerEmail}</p>
              <p>
                <strong>Address:</strong> {selectedOrder.shippingAddress}, {selectedOrder.city}, {selectedOrder.state} -{' '}
                {selectedOrder.pinCode}
              </p>
              <p>
                <strong>Payment:</strong> {selectedOrder.paymentMethod} | <strong>RZP Order:</strong>{' '}
                {selectedOrder.razorpayOrderId || '-'} | <strong>RZP Payment:</strong>{' '}
                {selectedOrder.razorpayPaymentId || '-'}
              </p>
              {selectedOrder.paymentScreenshotUrl && (
                <div style={{ margin: '10px 0' }}>
                  <strong>Uploaded UPI Screenshot:</strong>
                  <br />
                  <img
                    src={selectedOrder.paymentScreenshotUrl}
                    alt="UPI Screenshot"
                    style={{ maxWidth: '240px', borderRadius: '8px', marginTop: '6px' }}
                  />
                </div>
              )}

              <form className="modal-form" onSubmit={handleUpdateOrder} style={{ marginTop: '14px' }}>
                <div className="chk-two-col">
                  <label className="chk-field">
                    <span>Payment Status</span>
                    <select
                      value={orderPatch.paymentStatus}
                      onChange={(e) => setOrderPatch((p) => ({ ...p, paymentStatus: e.target.value }))}
                    >
                      <option value="pending">pending</option>
                      <option value="paid">paid</option>
                      <option value="failed">failed</option>
                      <option value="refunded">refunded</option>
                      <option value="awaiting_manual_verification">awaiting_manual_verification</option>
                    </select>
                  </label>
                  <label className="chk-field">
                    <span>Order Status</span>
                    <select
                      value={orderPatch.orderStatus}
                      onChange={(e) => setOrderPatch((p) => ({ ...p, orderStatus: e.target.value }))}
                    >
                      <option value="pending_payment">pending_payment</option>
                      <option value="confirmed">confirmed</option>
                      <option value="processing">processing</option>
                      <option value="shipped">shipped</option>
                      <option value="delivered">delivered</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </label>
                </div>
                <div className="chk-two-col">
                  <label className="chk-field">
                    <span>Courier Name</span>
                    <input
                      type="text"
                      placeholder="e.g. Delhivery / India Post"
                      value={orderPatch.courierName}
                      onChange={(e) => setOrderPatch((p) => ({ ...p, courierName: e.target.value }))}
                    />
                  </label>
                  <label className="chk-field">
                    <span>Tracking Number</span>
                    <input
                      type="text"
                      placeholder="e.g. DLV123456789"
                      value={orderPatch.trackingNumber}
                      onChange={(e) => setOrderPatch((p) => ({ ...p, trackingNumber: e.target.value }))}
                    />
                  </label>
                </div>
                <button type="submit" className="purple-cta-btn" style={{ padding: '12px' }} disabled={busy}>
                  {busy ? 'Updating...' : 'Save Order Update'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'products' && <div className="admin-grid">
        <form className="admin-form-card" onSubmit={handleSaveProduct}>
          <h3>{editingSlug ? 'Edit Product' : 'Add New Calendar / Product'}</h3>

          <label className="chk-field">
            <span>Product Title *</span>
            <input
              type="text"
              required
              placeholder="e.g. 2027 ChhabiKatha Desk Calendar"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </label>

          <div className="chk-two-col">
            <label className="chk-field">
              <span>Price (₹) *</span>
              <input
                type="number"
                required
                min="1"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              />
            </label>
            <label className="chk-field">
              <span>Category</span>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                <option value="calendar">Calendar</option>
                <option value="merch">Merch / Stickers</option>
                <option value="bundle">Bundle</option>
              </select>
            </label>
          </div>

          <div className="chk-two-col">
            <label className="chk-field">
              <span>Stock Quantity *</span>
              <input
                type="number"
                required
                min="0"
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
              />
            </label>
            <label className="chk-field">
              <span>Status</span>
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                <option value="Active">Active</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </label>
          </div>

          <label className="chk-field">
            <span>Badge (optional)</span>
            <input
              type="text"
              placeholder="e.g. pre-order"
              value={form.badge}
              onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
            />
          </label>

          <label className="chk-field">
            <span>Description *</span>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </label>

          <div className="admin-upload-box">
            <label className="chk-field" style={{ marginBottom: '8px' }}>
              <span>Main Product Image (Upload or URL)</span>
              <input type="file" accept="image/*" onChange={handleMainImageUpload} />
            </label>
            {form.image && <img src={form.image} alt="Main preview" className="admin-thumb-preview" />}
          </div>

          <div className="admin-upload-box">
            <label className="chk-field" style={{ marginBottom: '8px' }}>
              <span>Preview Product Images (shown with 40% ChhabiKatha watermark)</span>
              <input type="file" accept="image/*" multiple onChange={handlePreviewImagesUpload} />
            </label>
            {form.previewImages.length > 0 && (
              <div className="admin-preview-strip">
                {form.previewImages.map((src, idx) => (
                  <div key={idx} className="admin-preview-chip">
                    <img src={src} alt={`Preview ${idx + 1}`} />
                    <button type="button" onClick={() => removePreviewAt(idx)} aria-label="Remove preview">
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
            <button type="submit" className="purple-cta-btn" style={{ flex: 1, padding: '12px' }} disabled={busy}>
              {busy ? 'Saving...' : editingSlug ? 'Update Product' : 'Add Product'}
            </button>
            {editingSlug && (
              <button
                type="button"
                className="product-add-btn"
                onClick={() => {
                  setEditingSlug(null);
                  setForm(EMPTY_FORM);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="admin-list-card">
          <h3>All Website Products ({products.length})</h3>
          <div className="admin-product-list">
            {products.map((p) => (
              <div key={p.slug} className="admin-product-row">
                <img src={p.image} alt={p.title} className="admin-row-thumb" />
                <div className="admin-row-info">
                  <strong>{p.title}</strong>
                  <p>
                    ₹{p.price} · Stock: {p.stock ?? 0} ({p.status || 'Active'}) · {(p.previewImages || []).length} preview(s) ·{' '}
                    {(p.reviews || []).length} review(s)
                  </p>
                </div>
                <div className="admin-row-actions">
                  <button
                    type="button"
                    className="admin-action-link"
                    onClick={() => setReviewModalProduct(p)}
                  >
                    Reviews
                  </button>
                  <Link to={`/product/${p.slug}`} className="admin-action-link">
                    View
                  </Link>
                  <button type="button" className="admin-action-btn" onClick={() => startEdit(p)}>
                    Edit
                  </button>
                  <button type="button" className="admin-delete-btn" onClick={() => handleDelete(p.slug)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>}
      {reviewModalProduct && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewModalProduct(null);
          }}
        >
          <div className="site-modal">
            <div className="modal-top">
              <h3>Reviews — {reviewModalProduct.title}</h3>
              <button type="button" className="close-btn" onClick={() => setReviewModalProduct(null)}>
                &times;
              </button>
            </div>
            <div className="modal-body">
              {(reviewModalProduct.reviews || []).length === 0 ? (
                <p>No customer reviews yet for this product.</p>
              ) : (
                <div className="reviews-list">
                  {reviewModalProduct.reviews.map((rev) => (
                    <div key={rev._id} className="review-card">
                      <div className="review-card-top">
                        <strong>{rev.author}</strong>
                        <span className="review-stars">{'★'.repeat(rev.rating)}</span>
                      </div>
                      <p style={{ marginBottom: '8px' }}>{rev.comment}</p>
                      <button
                        type="button"
                        className="admin-delete-btn"
                        onClick={() => handleAdminDeleteReview(reviewModalProduct.slug, rev._id)}
                      >
                        Delete Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
