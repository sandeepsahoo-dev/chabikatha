import { useState } from 'react';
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
          price: Number(form.price)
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
      </section>
    );
  }

  return (
    <section className="admin-dashboard">
      <div className="admin-header-bar">
        <div>
          <h2>ChhabiKatha Admin — Product &amp; Calendar CRUD</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#466184' }}>
            Add new calendars/products, upload preview images, and manage your Dukaan.
          </p>
        </div>
        <button type="button" className="product-add-btn" onClick={handleLogout}>
          Lock Admin
        </button>
      </div>

      <div className="admin-grid">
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
                    ₹{p.price} · {p.category} · {(p.previewImages || []).length} preview img(s)
                  </p>
                </div>
                <div className="admin-row-actions">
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
      </div>
    </section>
  );
}
