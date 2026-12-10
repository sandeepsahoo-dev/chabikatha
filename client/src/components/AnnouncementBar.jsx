export default function AnnouncementBar() {
  return (
    <div className="announcement-bar" role="banner">
      <div className="announcement-inner">
        <svg className="heart-arrow-icon" viewBox="0 0 28 24" aria-hidden="true">
          <path
            d="M2 20 L10 13 M20 6 L26 2 M22 2 L26 2 L25 6"
            stroke="#C94B5B"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 19.5 C14 19.5 6.5 14.5 6.5 9.2 C6.5 6.7 8.5 5 10.7 5 C12.2 5 13.4 5.9 14 7.1 C14.6 5.9 15.8 5 17.3 5 C19.5 5 21.5 6.7 21.5 9.2 C21.5 14.5 14 19.5 14 19.5 Z"
            fill="#F06A98"
            stroke="#C94B5B"
            strokeWidth="1.2"
          />
        </svg>
        <span>
          2027 IS GOING TO BE <em>YOUR</em> YEAR. I PROMISE.
        </span>
      </div>
    </div>
  );
}
