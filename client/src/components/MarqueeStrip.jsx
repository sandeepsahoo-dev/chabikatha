const TICKER_TEXT =
  'PRE-ORDER THE CALENDAR // LIMITED STOCK (AS ALWAYS) // MINTY APPROVED (MAYBE) // FREE SHIPPING OVER RS. 1499';

function TickerGroup({ hidden = false }) {
  return (
    <div className="marquee-group" aria-hidden={hidden || undefined}>
      {[0, 1, 2].map((idx) => (
        <span key={idx} className="marquee-item">
          <span className="marquee-arrow" aria-hidden="true">
            &#10132;
          </span>
          {TICKER_TEXT}
        </span>
      ))}
    </div>
  );
}

export default function MarqueeStrip() {
  return (
    <div className="marquee-strip" aria-label="Promotions">
      <div className="marquee-track">
        <TickerGroup />
        <TickerGroup hidden />
      </div>
    </div>
  );
}
