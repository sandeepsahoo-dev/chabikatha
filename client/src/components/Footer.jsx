export default function Footer({ onOpenCalendar, onOpenSection, onOpenPolicy, onSocialClick }) {
  return (
    <footer className="site-footer">
      <div className="footer-grid" style={{ gridTemplateColumns: '1fr' }}>
        {/* Commented out for later: IMPORTANT LINKS & FINE TEXT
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
        */}

        <div className="footer-mascot-col">
          <img
            src="/assets/footer-girl-pizza.jpg"
            alt="ChhabiKatha mascot eating pizza"
            className="footer-mascot-svg"
            style={{ borderRadius: '14px', width: '190px' }}
          />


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
