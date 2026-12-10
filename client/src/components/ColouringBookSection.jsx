import { useState } from 'react';
import { API_BASE } from '../apiBase.js';

export default function ColouringBookSection({ onSuccess }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [notifyOnLaunch, setNotifyOnLaunch] = useState(true);
  const [preference, setPreference] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !preference) {
      setFeedback('Please fill your name, email, and colouring book preference!');
      return;
    }

    setSubmitting(true);
    setFeedback('');
    try {
      const res = await fetch(`${API_BASE}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          notifyOnLaunch,
          preference
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save waitlist entry.');
      }
      setFeedback(data.message);
      setName('');
      setEmail('');
      setPreference('');
      setNotifyOnLaunch(true);
      onSuccess('Waitlist preference saved!');
    } catch (err) {
      setFeedback(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="colouring-section" id="colouring-book">
      <h2 className="section-heading">Waiting for the colouring book?</h2>

      <div className="doodle-trio">
        <article className="doodle-card">
          <div className="doodle-svg-wrap">
            <svg viewBox="0 0 210 100" className="doodle-sketch" aria-hidden="true">
              <path d="M35 88 C32 62 36 32 54 27 C72 22 76 42 74 58" fill="#1E1E1E" />
              <circle cx="58" cy="48" r="17" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.8" />
              <path d="M40 44 C42 26 68 23 73 41 C65 34 50 36 40 44 Z" fill="#1E1E1E" />
              <path d="M51 46 Q54 43 57 46" fill="none" stroke="#1E1E1E" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M63 46 Q66 43 69 46" fill="none" stroke="#1E1E1E" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M54 57 C58 53 66 56 64 64 C62 72 52 72 50 64 Z" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.5" />
              <path d="M44 74 C44 88 74 88 74 74" fill="none" stroke="#1E1E1E" strokeWidth="2.8" strokeLinecap="round" />
              <text x="92" y="42" fontFamily="'Fredoka', sans-serif" fontSize="25" fontWeight="700" fill="#1E1E1E" letterSpacing="1">
                FREE
              </text>
              <text x="96" y="74" fontFamily="'Fredoka', sans-serif" fontSize="25" fontWeight="700" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.2" letterSpacing="1">
                FREE
              </text>
              <path d="M170 28 L184 22 M176 46 L190 46 M172 64 L186 70" stroke="#1E1E1E" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <p className="doodle-caption">
            The colouring book that you see on our stories is a free product for the first 200 calendar orders!
          </p>
        </article>

        <article className="doodle-card">
          <div className="doodle-svg-wrap">
            <svg viewBox="0 0 200 100" className="doodle-sketch" aria-hidden="true">
              <g transform="rotate(28 52 54)">
                <rect x="44" y="18" width="16" height="58" rx="2" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.8" />
                <path d="M44 26 H60" stroke="#1E1E1E" strokeWidth="2.5" />
                <line x1="50" y1="26" x2="50" y2="76" stroke="#1E1E1E" strokeWidth="1.8" />
                <line x1="54" y1="26" x2="54" y2="76" stroke="#1E1E1E" strokeWidth="1.8" />
                <polygon points="44,76 60,76 52,92" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.8" strokeLinejoin="round" />
                <polygon points="49.5,86 54.5,86 52,92" fill="#1E1E1E" />
              </g>
              <text x="86" y="36" fontFamily="'Caveat', cursive" fontSize="27" fontWeight="700" fill="#1E1E1E">Work</text>
              <text x="95" y="56" fontFamily="'Caveat', cursive" fontSize="22" fontWeight="700" fill="#1E1E1E">in</text>
              <text x="82" y="80" fontFamily="'Caveat', cursive" fontSize="26" fontWeight="700" fill="#1E1E1E">Progress</text>
            </svg>
          </div>
          <p className="doodle-caption">
            If you missed getting it for free, we are also launching it as a standalone product.
          </p>
        </article>

        <article className="doodle-card">
          <div className="doodle-svg-wrap">
            <svg viewBox="0 0 210 100" className="doodle-sketch" aria-hidden="true">
              <path d="M22 86 V54 L42 62 V54 L62 62 V54 L78 62 V86 Z" fill="#1E1E1E" stroke="#1E1E1E" strokeWidth="2" strokeLinejoin="round" />
              <rect x="64" y="34" width="8" height="24" fill="#1E1E1E" />
              <circle cx="38" cy="76" r="2.2" fill="#FFFFFF" />
              <circle cx="50" cy="76" r="2.2" fill="#FFFFFF" />
              <circle cx="62" cy="76" r="2.2" fill="#FFFFFF" />
              <path d="M35 30 C28 30 25 22 32 18 C34 11 45 10 49 16 C56 12 65 18 62 25 C67 28 63 35 56 33 Z" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.4" strokeLinejoin="round" />
              <g transform="translate(115 28)">
                <circle cx="0" cy="0" r="11" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.4" strokeDasharray="5 3.5" />
                <circle cx="0" cy="0" r="8" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2.2" />
                <circle cx="0" cy="0" r="3" fill="#FFFFFF" stroke="#1E1E1E" strokeWidth="2" />
              </g>
              <text x="95" y="57" fontFamily="'Caveat', cursive" fontSize="23" fontWeight="700" fill="#1E1E1E">in-</text>
              <text x="95" y="79" fontFamily="'Caveat', cursive" fontSize="25" fontWeight="700" fill="#1E1E1E">production</text>
            </svg>
          </div>
          <p className="doodle-caption">
            Watch out updates on our stories and our Instagram. We shall announce the live date on IG.
          </p>
        </article>
      </div>

      <div className="blob-form-stage">
        <svg className="brown-blob-bg" viewBox="0 0 920 460" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M196,62 C258,42 325,95 415,82 C515,67 615,12 722,38 C815,61 888,165 894,255 C900,348 848,434 732,440 C602,446 472,428 356,434 C244,440 120,446 58,382 C-4,318 8,225 56,162 C104,99 132,82 196,62 Z"
            fill="#1B4D89"
          />
        </svg>

        <div className="blob-content-grid">
          <div className="blob-left-note">
            <svg viewBox="0 0 210 155" className="wed-love-svg" role="img" aria-label="We'd love to know">
              <path
                d="M35 84 C35 84 22 74 23 64 C24 57 31 55 35 61 C39 55 46 57 47 64 C48 74 35 84 35 84 Z"
                fill="none"
                stroke="#F8F2EC"
                strokeWidth="2"
              />
              <path
                d="M136 28 L138 35 L145 37 L138 39 L136 46 L134 39 L127 37 L134 35 Z"
                fill="none"
                stroke="#F8F2EC"
                strokeWidth="1.6"
              />
              <text x="64" y="54" fontFamily="'Caveat', cursive" fontSize="30" fill="#F8F2EC" transform="rotate(-6 75 54)">We&apos;d</text>
              <text x="62" y="82" fontFamily="'Caveat', cursive" fontSize="29" fill="#F8F2EC" transform="rotate(-4 75 82)">love to</text>
              <text x="64" y="108" fontFamily="'Caveat', cursive" fontSize="29" fill="#F8F2EC" transform="rotate(-3 75 108)">know</text>
              <path d="M96 118 Q94 142 135 135" fill="none" stroke="#F8F2EC" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M126 128 L137 135 L127 143" fill="none" stroke="#F8F2EC" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <form className="waitlist-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="wlName" className="yellow-underline-label">* Your Name</label>
              <input
                type="text"
                id="wlName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="wlEmail" className="yellow-underline-label">* Email</label>
              <input
                type="email"
                id="wlEmail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={notifyOnLaunch}
                onChange={(e) => setNotifyOnLaunch(e.target.checked)}
              />
              <span>Notify me when the colouring book is launched</span>
            </label>

            <div className="form-group">
              <p className="yellow-underline-label">* What is your preference wrt the colouring book?</p>
              <div className="radio-grid">
                <label className="radio-option">
                  <input
                    type="radio"
                    name="preference"
                    value="15-smol"
                    checked={preference === '15-smol'}
                    onChange={(e) => setPreference(e.target.value)}
                  />
                  <span>15 illustration smol book for less than INR 500</span>
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="preference"
                    value="30-40-full"
                    checked={preference === '30-40-full'}
                    onChange={(e) => setPreference(e.target.value)}
                  />
                  <span>30-40 illustrations book for less than INR 900</span>
                </label>
              </div>
            </div>

            <button type="submit" className="lime-submit-btn" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit'}
            </button>
            <p className="form-feedback" role="status" aria-live="polite">
              {feedback}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
