const NAV_ITEMS = [
  { id: 'home', label: 'HOME' },
  { id: 'dukaan', label: 'DUKAAN' },
  { id: 'questions', label: 'QUESTIONS' },
  { id: 'contact', label: 'CONTACT' },
  { id: 'secret-club', label: 'SECRET CLUB' }
];

export default function Header({
  activeNav,
  cartCount,
  onSelectNav,
  onOpenAccount,
  onOpenCart,
  onSunClick
}) {
  return (
    <header className="site-header">
      <div className="header-container">
        <div className="header-top-row">
          <button
            type="button"
            className="icon-btn account-btn"
            onClick={onOpenAccount}
            aria-label="Account and order status"
            title="Account"
          >
            <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="#FFD93D" />
              <circle cx="16" cy="12" r="4.2" fill="#1B4D89" />
              <path
                d="M8.5 25 C9.5 20.5 12.4 18.8 16 18.8 C19.6 18.8 22.5 20.5 23.5 25"
                fill="#1B4D89"
              />
            </svg>
          </button>

          <a
            href="#home"
            className="brand-logo"
            aria-label="ChhabiKatha Home"
            onClick={(e) => {
              e.preventDefault();
              onSelectNav('home');
            }}
          >
            <svg viewBox="0 0 430 110" className="brand-logo-svg" role="img" aria-label="ChhabiKatha">
              <defs>
                <filter id="logoShadow" x="-10%" y="-10%" width="125%" height="130%">
                  <feDropShadow dx="2" dy="4" stdDeviation="0" floodColor="#0A1D37" floodOpacity="0.95" />
                </filter>
              </defs>
              <g
                filter="url(#logoShadow)"
                fontFamily="'Fredoka', sans-serif"
                fontWeight="700"
                stroke="#1E120A"
                strokeWidth="2.6"
                paintOrder="stroke fill"
                strokeLinejoin="round"
              >
                <text x="24" y="81" fontSize="58" fill="#F25F5C" transform="rotate(-13 38 64)">C</text>
                <text x="64" y="71" fontSize="54" fill="#FF7F50" transform="rotate(-8 78 56)">h</text>
                <text x="100" y="64" fontSize="54" fill="#46B8E9" transform="rotate(-4 114 50)">h</text>
                <text x="136" y="60" fontSize="50" fill="#48C774" transform="rotate(-2 150 48)">a</text>
                <text x="169" y="59" fontSize="54" fill="#FF6B9D" transform="rotate(0 183 46)">b</text>
                <text x="204" y="59" fontSize="52" fill="#F6D13A" transform="rotate(2 212 46)">i</text>
                <text x="225" y="61" fontSize="58" fill="#EE5A52" transform="rotate(3 242 46)">K</text>
                <text x="266" y="63" fontSize="50" fill="#47B5E8" transform="rotate(5 280 50)">a</text>
                <text x="301" y="66" fontSize="54" fill="#B5D93B" transform="rotate(7 312 52)">t</text>
                <text x="330" y="72" fontSize="54" fill="#C77DFF" transform="rotate(10 344 56)">h</text>
                <text x="367" y="81" fontSize="50" fill="#F4667B" transform="rotate(13 381 66)">a</text>
              </g>
              <g fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.88">
                <path d="M32 54 C35 48 39 45 43 44" />
                <path d="M72 43 C73 39 74 35 76 32" />
                <path d="M108 35 C109 31 110 27 111 24" />
                <path d="M144 40 C148 37 152 37 155 38" />
                <path d="M177 32 C178 28 179 25 180 22" />
                <path d="M210 26 L211 23" />
                <path d="M233 34 C233 30 234 26 235 23" />
                <path d="M274 44 C278 41 282 41 285 42" />
                <path d="M308 38 C309 34 310 30 311 27" />
                <path d="M339 43 C340 39 341 35 343 32" />
                <path d="M376 58 C380 56 384 56 387 57" />
              </g>
            </svg>
          </a>

          <button
            type="button"
            className="icon-btn bag-btn"
            onClick={onOpenCart}
            aria-label="Shopping Bag"
            title="Your Bag"
          >
            <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
              <path
                d="M11 11 V8.5 C11 5.7 13.2 3.5 16 3.5 C18.8 3.5 21 5.7 21 8.5 V11"
                fill="none"
                stroke="#FFD93D"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d="M6.5 10.5 H25.5 L27 27.5 H5 L6.5 10.5 Z"
                fill="#FFD93D"
                stroke="#FFD93D"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="14" r="1.2" fill="#1B4D89" />
              <circle cx="20" cy="14" r="1.2" fill="#1B4D89" />
            </svg>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
        </div>

        <nav className="main-nav" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeNav === item.id ? 'active' : ''}`}
              onClick={() => onSelectNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="header-wave-wrapper">
        <div
          className="sun-sticker"
          onClick={onSunClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onSunClick()}
          title="Have a sunny 2027!"
        >
          <svg viewBox="0 0 110 110" width="84" height="84" aria-hidden="true">
            <path
              d="M55 4 L63 14 L75 8 L79 20 L92 18 L91 31 L103 34 L98 46 L108 55 L98 64 L103 76 L91 79 L92 92 L79 90 L75 102 L63 96 L55 106 L47 96 L35 102 L31 90 L18 92 L19 79 L7 76 L12 64 L2 55 L12 46 L7 34 L19 31 L18 18 L31 20 L35 8 L47 14 Z"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path
              d="M55 7 L62.5 16.5 L74 11 L77.8 22.2 L90 20.5 L89.2 32.6 L100.5 35.8 L95.8 47 L105 55 L95.8 63 L100.5 74.2 L89.2 77.4 L90 89.5 L77.8 87.8 L74 99 L62.5 93.5 L55 103 L47.5 93.5 L36 99 L32.2 87.8 L20 89.5 L20.8 77.4 L9.5 74.2 L14.2 63 L5 55 L14.2 47 L9.5 35.8 L20.8 32.6 L20 20.5 L32.2 22.2 L36 11 L47.5 16.5 Z"
              fill="#F9C942"
              stroke="#2D2016"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="55" cy="55" r="29" fill="#F9C942" stroke="#2D2016" strokeWidth="2.2" />
            <ellipse cx="45" cy="48" rx="2.6" ry="5.5" fill="#2D2016" />
            <ellipse cx="65" cy="48" rx="2.6" ry="5.5" fill="#2D2016" />
            <path d="M40 61 Q55 74 70 61" fill="none" stroke="#2D2016" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M38 60 Q40 62 42 59" fill="none" stroke="#2D2016" strokeWidth="2" strokeLinecap="round" />
            <path d="M68 59 Q70 62 72 60" fill="none" stroke="#2D2016" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <svg className="wave-svg" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,78 C55,58 105,105 165,104 C230,103 265,64 330,68 C385,72 410,18 455,18 C500,18 525,84 585,78 C645,72 680,46 740,52 C805,58 845,98 905,74 C965,50 1005,28 1055,58 C1105,88 1135,28 1190,22 C1245,16 1275,92 1335,100 C1380,106 1412,86 1440,80 L1440,120 L0,120 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
    </header>
  );
}
