export default function DukaanPage({ products, onAddToCart }) {
  const calendarItem = products.find((p) => p.slug === 'calendar-2027') || {
    slug: 'calendar-2027',
    title: '2027 Neha Doodles Calendar (pre-order)',
    price: 675,
    image: '/assets/calendar-polaroid.png'
  };

  return (
    <section className="dukaan-page-section">
      <div className="dukaan-page-grid">
        <article className="dukaan-shot-card">
          <div className="dukaan-shot-img-wrap">
            <span className="dukaan-preorder-badge">pre-order</span>
            <img src={calendarItem.image} alt={calendarItem.title} className="dukaan-shot-img" />
          </div>
          <h2 className="dukaan-shot-title">2027 Neha Doodles Calendar (pre-order)</h2>
          <div className="dukaan-shot-divider" />
          <p className="dukaan-shot-price">₹675.00</p>
          <button
            type="button"
            className="dukaan-add-pill"
            onClick={() =>
              onAddToCart({
                ...calendarItem,
                title: '2027 Neha Doodles Calendar (pre-order)',
                price: 675
              })
            }
          >
            Add to Cart
          </button>
        </article>
      </div>
    </section>
  );
}
