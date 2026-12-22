export interface CardNa3ar17BitterMoth75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardNa3ar17BitterMoth75({ text = "03.04.2024 - 04.04.2024", className }: CardNa3ar17BitterMoth75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-na3ar-17-bitter-moth-75 " + className : "puzel-uiverse-card-na3ar-17-bitter-moth-75"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="no-image">
          <svg
            className="icon"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.1"
              d="m3 16 5-7 6 6.5m6.5 2.5L16 13l-4.286 6M14 10h.01M4 19h16a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Z"
            />
          </svg>
        </div>
        <div className="content"><p className="name">UIVERSE</p><p className="time">{text}</p></div>
      </div>
    </div>
  )
}
