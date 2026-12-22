export interface CardParassalunkeTastyTiger60Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardParassalunkeTastyTiger60({ text = "Music Singer", className }: CardParassalunkeTastyTiger60Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-parassalunke-tasty-tiger-60 " + className : "puzel-uiverse-card-parassalunke-tasty-tiger-60"}
      style={{ display: "contents" }}
    >
      <div className="music-card">
        <div className="card-header">
          <div className="track-info">
            <svg
              className="track-icon"
              fill="none"
              height="24"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
            <div className="track-details">
              <span className="track-title">Music Name</span>
              <p className="track-artist">{text}</p>
            </div>
          </div>
          <div className="card-icons">
            <svg
              className="icon-heart"
              fill="none"
              height="24"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
            {" "}
            <svg
              className="icon-star"
              fill="none"
              height="24"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>
        </div>
        <div className="progress-container"><div className="progress-bar" /></div>
        <div className="progress-time"><span>00:03</span><span>3:35</span></div>
      </div>
    </div>
  )
}
