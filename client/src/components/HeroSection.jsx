export default function HeroSection({ onBuyNow }) {
  return (
    <section className="hero-section">
      <div className="hero-lockup">
        <img
          src="/assets/scooter-mascot.png"
          alt="Minty dog riding a pink scooter"
          className="scooter-mascot-img"
        />
        <div className="hero-title-stack">
          <p className="script-subtitle">calendar pre-order</p>
          <h1 className="now-live-heading" aria-label="NOW LIVE">
            <span className="nl-n">N</span>
            <span className="nl-o">O</span>
            <span className="nl-w">W</span>
            <span className="nl-space" />
            <span className="nl-l">L</span>
            <span className="nl-i">I</span>
            <span className="nl-v">V</span>
            <span className="nl-e">E</span>
          </h1>
          <svg className="hand-underline" viewBox="0 0 320 14" aria-hidden="true">
            <path d="M6 8 Q160 3 314 9" stroke="#1B4D89" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div className="hero-card-wrapper">
        <div className="hero-frame">
          <span className="washi-tape washi-top" aria-hidden="true" />
          <div className="hero-art-box">
            <img
              src="/assets/hero-boy-cow.jpg"
              alt="Illustrated boy and spotted cow sleeping peacefully on green grass"
              className="hero-art-img"
            />
            <button className="buy-now-blob" type="button" onClick={onBuyNow}>
              <span>BUY</span>
              <span>NOW</span>
            </button>
          </div>
          <span className="washi-tape washi-bottom" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
