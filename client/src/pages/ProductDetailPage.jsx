import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { API_BASE } from '../apiBase.js';

export default function ProductDetailPage({ products, onAddToCart, onToast }) {
  const { slug } = useParams();
  const [product, setProduct] = useState(() => products.find((p) => p.slug === slug) || null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [reviewForm, setReviewForm] = useState({ author: '', rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetch(`${API_BASE}/api/products/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!ignore && data?.product) setProduct(data.product);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [slug]);

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!reviewForm.author.trim() || !reviewForm.comment.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/products/${slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not post review.');
      setProduct(data.product);
      setReviewForm({ author: '', rating: 5, comment: '' });
      onToast('Thanks for your review!');
    } catch (err) {
      onToast(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const previews =
    Array.isArray(product?.previewImages) && product.previewImages.length > 0
      ? product.previewImages
      : product
        ? [product.image]
        : [];

  useEffect(() => {
    if (!previewOpen || previews.length <= 1) return;
    const timer = setInterval(() => {
      setPreviewIndex((idx) => (idx + 1) % previews.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [previewOpen, previewIndex, previews.length]);

  if (!product) {
    return (
      <section className="product-detail-section">
        <p>Product not found.</p>
        <Link to="/dukaan" className="dukaan-add-pill" style={{ display: 'inline-block', textDecoration: 'none' }}>
          Back to Dukaan
        </Link>
      </section>
    );
  }

  const reviews = Array.isArray(product.reviews) ? product.reviews : [];

  return (
    <section className="product-detail-section">
      <div className="product-detail-container">
        <Link to="/dukaan" className="back-dukaan-link">
          &larr; Back to Dukaan
        </Link>

        <div className="product-detail-grid">
          <div className="product-detail-img-box">
            {product.badge && <span className="dukaan-preorder-badge">{product.badge}</span>}
            <img src={product.image} alt={product.title} />
          </div>

          <div className="product-detail-info">
            <h1>{product.title}</h1>
            <p className="product-detail-price">₹{Number(product.price).toFixed(2)}</p>
            <p className="product-detail-desc">{product.description}</p>

            <div className="product-detail-actions">
              <button type="button" className="dukaan-add-pill" onClick={() => onAddToCart(product)}>
                Add to Cart
              </button>
              <button
                type="button"
                className="preview-product-btn"
                onClick={() => {
                  setPreviewIndex(0);
                  setPreviewOpen(true);
                }}
              >
                Preview Product
              </button>
            </div>
          </div>
        </div>

        {/* REVIEWS SECTION */}
        <div className="reviews-section">
          <h2>Customer Reviews ({reviews.length})</h2>

          <div className="reviews-grid">
            <div className="reviews-list">
              {reviews.length === 0 ? (
                <p style={{ color: '#466184', fontSize: '13.5px' }}>
                  No reviews yet. Be the first to review this product!
                </p>
              ) : (
                reviews.map((rev, i) => (
                  <div key={rev._id || i} className="review-card">
                    <div className="review-card-top">
                      <strong>{rev.author}</strong>
                      <span className="review-stars">{'★'.repeat(rev.rating)}</span>
                    </div>
                    <p>{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            <form className="review-form" onSubmit={handleReviewSubmit}>
              <h3>Write a Review</h3>
              <input
                type="text"
                placeholder="Your Name *"
                value={reviewForm.author}
                onChange={(e) => setReviewForm((f) => ({ ...f, author: e.target.value }))}
                required
              />
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
              >
                <option value={5}>5 Stars — Loved it!</option>
                <option value={4}>4 Stars — Really good</option>
                <option value={3}>3 Stars — Nice</option>
                <option value={2}>2 Stars — Okay</option>
                <option value={1}>1 Star — Needs work</option>
              </select>
              <textarea
                rows={3}
                placeholder="Share your thoughts..."
                value={reviewForm.comment}
                onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                required
              />
              <button type="submit" className="purple-cta-btn" style={{ padding: '11px' }} disabled={submitting}>
                {submitting ? 'Posting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* PREVIEW PRODUCT MODAL WITH 40% CHHABIKATHA WATERMARK */}
      {previewOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
        >
          <div className="site-modal" style={{ width: 'min(820px, 100%)' }}>
            <div className="modal-top">
              <h3>Preview Product — {product.title}</h3>
              <button type="button" className="close-btn" onClick={() => setPreviewOpen(false)}>
                &times;
              </button>
            </div>
            <div className="modal-body preview-carousel-body">
              <div className="preview-carousel-stage">
                {previews.length > 1 && (
                  <button
                    type="button"
                    className="preview-arrow-btn preview-arrow-left"
                    onClick={() => setPreviewIndex((idx) => (idx - 1 + previews.length) % previews.length)}
                    aria-label="Previous preview image"
                  >
                    &#8249;
                  </button>
                )}

                <div className="watermarked-preview-frame">
                  <img src={previews[previewIndex]} alt={`${product.title} preview ${previewIndex + 1}`} />
                  <div className="chhabikatha-watermark-overlay" aria-hidden="true">
                    <span>ChhabiKatha</span>
                    <span>ChhabiKatha</span>
                    <span>ChhabiKatha</span>
                  </div>
                </div>

                {previews.length > 1 && (
                  <button
                    type="button"
                    className="preview-arrow-btn preview-arrow-right"
                    onClick={() => setPreviewIndex((idx) => (idx + 1) % previews.length)}
                    aria-label="Next preview image"
                  >
                    &#8250;
                  </button>
                )}
              </div>

              <div className="preview-carousel-footer">
                <span className="preview-counter">
                  {previewIndex + 1} / {previews.length}
                </span>
                {previews.length > 1 && (
                  <div className="preview-dots">
                    {previews.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`preview-dot ${idx === previewIndex ? 'active' : ''}`}
                        onClick={() => setPreviewIndex(idx)}
                        aria-label={`Go to preview ${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
