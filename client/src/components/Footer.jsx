export default function Footer({ onOpenCalendar, onOpenSection, onOpenPolicy, onSocialClick }) {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-links-col">
          <div className="footer-link-group">
            <h3 className="footer-group-title">IMPORTANT LINKS:</h3>
            <ul className="footer-list">
              <li>
                <button type="button" className="footer-link fl-yellow" onClick={onOpenCalendar}>
                  Calendar
                </button>
              </li>
              <li>
                <button type="button" className="footer-link fl-coral" onClick={() => onOpenPolicy('about')}>
                  About us
                </button>
              </li>
              <li>
                <button type="button" className="footer-link fl-blue" onClick={() => onOpenSection('contact')}>
                  Contact us
                </button>
              </li>
              <li>
                <button type="button" className="footer-link fl-purple" onClick={() => onOpenSection('questions')}>
                  FAQs
                </button>
              </li>
            </ul>
          </div>

          <div className="footer-link-group">
            <h3 className="footer-group-title">FINE TEXT:</h3>
            <ul className="footer-list">
              <li>
                <button type="button" className="footer-link fl-yellow" onClick={() => onOpenPolicy('terms')}>
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button type="button" className="footer-link fl-coral" onClick={() => onOpenPolicy('privacy')}>
                  Privacy
                  <br />
                  Policy
                </button>
              </li>
              <li>
                <button type="button" className="footer-link fl-blue" onClick={() => onOpenPolicy('shipping')}>
                  Shipping &amp; Delivery
                  <br />
                  Policy
                </button>
              </li>
              <li>
                <button type="button" className="footer-link fl-purple" onClick={() => onOpenPolicy('refund')}>
                  Refund
                  <br />
                  Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-mascot-col">
          <svg
            viewBox="0 0 180 210"
            className="footer-mascot-svg"
            role="img"
            aria-label="ChhabiKatha chibi mascot pointing up with love"
          >
            <ellipse cx="92" cy="182" rx="42" ry="10" fill="#4A4A4A" />
            <path d="M98 92 C132 104 148 134 132 162 C118 164 102 154 92 145 Z" fill="#EF6056" />
            <text x="58" y="34" fontFamily="'Caveat', cursive" fontSize="22" fill="#8C8C8C" transform="rotate(-14 70 30)">
              with
            </text>
            <path
              d="M112 20 C112 20 104 14 105 9 C106 5.5 110 5 112 8 C114 5 118 5.5 119 9 C120 14 112 20 112 20 Z"
              fill="#E84F4A"
            />
            <path d="M58 98 C45 84 42 64 41 44 C41 37 48 36 50 43 L52 54 L68 84 Z" fill="#C67E69" />
            <path
              d="M62 88 C52 112 52 146 66 156 L66 178 C66 184 79 184 80 176 L83 158 H99 L102 176 C103 184 116 184 116 178 L116 155 C128 144 128 110 116 88 Z"
              fill="#D28974"
            />
            <path
              d="M112 102 C126 108 130 122 116 128"
              fill="none"
              stroke="#D28974"
              strokeWidth="11"
              strokeLinecap="round"
            />
            <path d="M63 135 Q91 142 119 135 L116 154 Q91 164 66 154 Z" fill="#F6DC49" />
            <circle cx="80" cy="112" r="1.8" fill="#2A160F" />
            <circle cx="101" cy="112" r="1.8" fill="#2A160F" />
            <path d="M84 96 L94 106 M94 96 L84 106" stroke="#E54D42" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="89" cy="68" rx="28" ry="26" fill="#D68E79" />
            <path d="M61 62 C62 39 86 32 106 42 C118 48 122 65 115 76 C104 68 90 54 61 62 Z" fill="#7D3E29" />
            <circle cx="77" cy="68" r="2.6" fill="#1F120D" />
            <circle cx="95" cy="68" r="2.6" fill="#1F120D" />
            <ellipse cx="69" cy="74" rx="5" ry="3.2" fill="#F07D82" opacity="0.75" />
            <ellipse cx="102" cy="74" rx="5" ry="3.2" fill="#F07D82" opacity="0.75" />
            <path d="M83 73 Q86 78 90 73" fill="none" stroke="#1F120D" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M44 106 L46 112 L52 114 L46 116 L44 122 L42 116 L36 114 L42 112 Z" fill="#F4D03F" />
            <path d="M51 124 L52 128 L56 129 L52 130 L51 134 L50 130 L46 129 L50 128 Z" fill="#F4D03F" />
            <path d="M135 84 L137 90 L143 92 L137 94 L135 100 L133 94 L127 92 L133 90 Z" fill="#F4D03F" />
          </svg>


          <div className="social-row" aria-label="Social media">
            {['Instagram', 'Snapchat', 'Facebook', 'Twitter'].map((network) => (
              <a
                key={network}
                href={
                  network === 'Instagram'
                    ? 'https://www.instagram.com/chhabikatha/?hl=en'
                    : `#${network.toLowerCase()}`
                }
                target={network === 'Instagram' ? '_blank' : undefined}
                rel={network === 'Instagram' ? 'noopener noreferrer' : undefined}
                className="social-icon"
                aria-label={network}
                onClick={(e) => {
                  if (network !== 'Instagram') {
                    e.preventDefault();
                    onSocialClick(network);
                  }
                }}
              >
                {network === 'Instagram' && (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none"
                    stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
                  </svg>
                )}

                {network === 'Snapchat' && (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M12 2.5c-3.1 0-5.1 2.1-5.1 5.1 0 1 .2 1.8.2 2.2-.4.2-.8.1-1.2 0-.5-.1-.9.2-.9.7 0 .6.6 1 1.3 1.2.4.1.6.3.4.7-.7 1.6-2 2.8-3.6 3.3-.4.1-.6.5-.4.9.2.4.7.6 1.5.7.6.1.9.4 1.1.9.2.5.7.6 1.4.5.9-.2 1.7-.1 2.7.5.6.4 1.2.6 1.6.6s1-.2 1.6-.6c1-.6 1.8-.7 2.7-.5.7.1 1.2 0 1.4-.5.2-.5.5-.8 1.1-.9.8-.1 1.3-.3 1.5-.7.2-.4 0-.8-.4-.9-1.6-.5-2.9-1.7-3.6-3.3-.2-.4 0-.6.4-.7.7-.2 1.3-.6 1.3-1.2 0-.5-.4-.8-.9-.7-.4.1-.8.2-1.2 0 0-.4.2-1.2.2-2.2 0-3-2-5.1-5.1-5.1z" />
                  </svg>
                )}

                {network === 'Facebook' && (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                  </svg>
                )}

                {network === 'Twitter' && (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z" />
                  </svg>
                )}
              </a>
            ))}
          </div>

        </div>
      </div>

      <div className="footer-bottom">
        <a href="mailto:chhabikatha@gmail.com" className="footer-email">
          contact us at chhabikatha@gmail.com
        </a>
      </div>
    </footer>
  );
}
