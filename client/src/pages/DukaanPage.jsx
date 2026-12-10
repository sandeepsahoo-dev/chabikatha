import { Link } from 'react-router-dom';

export default function DukaanPage({ products, onAddToCart }) {
  return (
    <section className="dukaan-page-section">
      <div className="dukaan-page-grid">
        {products.map((item) => (
          <article key={item.slug} className="dukaan-shot-card">
            <Link to={`/product/${item.slug}`} className="dukaan-shot-img-wrap" style={{ display: 'block' }}>
              {item.badge && <span className="dukaan-preorder-badge">{item.badge}</span>}
              <img src={item.image} alt={item.title} className="dukaan-shot-img" />
            </Link>
            <Link to={`/product/${item.slug}`} style={{ textDecoration: 'none' }}>
              <h2 className="dukaan-shot-title">{item.title}</h2>
            </Link>
            <div className="dukaan-shot-divider" />
            <p className="dukaan-shot-price">₹{Number(item.price).toFixed(2)}</p>
            <button type="button" className="dukaan-add-pill" onClick={() => onAddToCart(item)}>
              Add to Cart
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
