export default function LimeFreebiesSection({ onTakeMeToCalendar }) {
  return (
    <section className="lime-section" id="calendar-spotlight">
      <div className="lime-wave-top">
        <svg viewBox="0 0 1440 85" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,45 C70,65 130,35 200,52 C270,68 330,72 390,48 C445,25 490,8 535,36 C585,68 655,44 735,44 C825,44 885,78 965,52 C1040,28 1105,65 1175,40 C1230,20 1275,14 1325,44 C1365,68 1405,46 1440,52 L1440,85 L0,85 Z"
            fill="#FFD94A"
          />
        </svg>
      </div>

      <div className="lime-container">
        <div className="lime-copy-col">
          <h2 className="lime-heading">
            The 2027 Calendar +<br />
            this year&apos;s freebies
          </h2>
          <p className="lime-text">
            I may say this every year but this year&apos;s conviction is different. I have a feeling that all the good
            karma that we have gathered in our life is going to come back ten folds in 2027 for us.
          </p>
          <p className="lime-text">
            This year&apos;s freebie is the new
            <br />
            <strong className="underlined-bold">Neha Doodles&apos; Colouring Book.</strong>
            <br />
            The first 200 orders placed get the freebie.
          </p>
          <p className="lime-italic-note">(Will be available to order separately super soon)</p>

          <button className="purple-cta-btn" type="button" onClick={onTakeMeToCalendar}>
            Take Me To The Calendar
          </button>
        </div>

        <div className="lime-photo-col">
          <div className="polaroid-card">
            <span className="polaroid-tape" aria-hidden="true" />
            <img
              src="/assets/calendar-polaroid.png"
              alt="2027 Neha Doodles desk calendar sitting on a wooden desk next to a speaker and colorful art"
              className="polaroid-img"
            />
            <div className="polaroid-hearts" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" className="gem-heart-pink">
                <path
                  d="M12 21s-7-4.5-9-9.5C1.4 7.5 4.2 4 7.8 4c2 0 3.5 1.1 4.2 2.4C12.7 5.1 14.2 4 16.2 4 19.8 4 22.6 7.5 21 11.5 19 16.5 12 21 12 21z"
                  fill="#E84E93"
                  stroke="#9B1B56"
                  strokeWidth="1.2"
                />
                <path d="M7 7.5 Q9 6 10.5 7.5" fill="none" stroke="#FFC2DF" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <svg viewBox="0 0 24 24" width="18" height="18" className="gem-heart-blue">
                <path
                  d="M12 21s-7-4.5-9-9.5C1.4 7.5 4.2 4 7.8 4c2 0 3.5 1.1 4.2 2.4C12.7 5.1 14.2 4 16.2 4 19.8 4 22.6 7.5 21 11.5 19 16.5 12 21 12 21z"
                  fill="#3B82F6"
                  stroke="#1E40AF"
                  strokeWidth="1.2"
                />
                <path d="M7 7.5 Q9 6 10.5 7.5" fill="none" stroke="#BFDBFE" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
