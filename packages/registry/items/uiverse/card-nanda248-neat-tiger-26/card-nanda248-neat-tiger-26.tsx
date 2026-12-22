export interface CardNanda248NeatTiger26Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardNanda248NeatTiger26({ text = "A", className }: CardNanda248NeatTiger26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-nanda248-neat-tiger-26 " + className : "puzel-uiverse-card-nanda248-neat-tiger-26"}
      style={{ display: "contents" }}
    >
      <div className="main">
        <div className="card">
          <div className="i1">
            <span className="corner-text">{text}</span>
            {" "}
            <svg viewBox="0 0 122.88 107.39">
              <defs />
              <title>red-heart</title>
              <path
                d="M60.83,17.18c8-8.35,13.62-15.57,26-17C110-2.46,131.27,21.26,119.57,44.61c-3.33,6.65-10.11,14.56-17.61,22.32-8.23,8.52-17.34,16.87-23.72,23.2l-17.4,17.26L46.46,93.55C29.16,76.89,1,55.92,0,29.94-.63,11.74,13.73.08,30.25.29c14.76.2,21,7.54,30.58,16.89Z"
                className="heart-icon"
              />
            </svg>
          </div>
          <div className="center-shape">
            <svg viewBox="0 0 122.88 107.39">
              <defs />
              <title>red-heart</title>
              <path
                d="M60.83,17.18c8-8.35,13.62-15.57,26-17C110-2.46,131.27,21.26,119.57,44.61c-3.33,6.65-10.11,14.56-17.61,22.32-8.23,8.52-17.34,16.87-23.72,23.2l-17.4,17.26L46.46,93.55C29.16,76.89,1,55.92,0,29.94-.63,11.74,13.73.08,30.25.29c14.76.2,21,7.54,30.58,16.89Z"
                className="heart-icon"
              />
            </svg>
          </div>
          <div className="i2">
            <span className="corner-text">A</span>
            {" "}
            <svg viewBox="0 0 122.88 107.39">
              <defs />
              <title>red-heart</title>
              <path
                d="M60.83,17.18c8-8.35,13.62-15.57,26-17C110-2.46,131.27,21.26,119.57,44.61c-3.33,6.65-10.11,14.56-17.61,22.32-8.23,8.52-17.34,16.87-23.72,23.2l-17.4,17.26L46.46,93.55C29.16,76.89,1,55.92,0,29.94-.63,11.74,13.73.08,30.25.29c14.76.2,21,7.54,30.58,16.89Z"
                className="heart-icon"
              />
            </svg>
          </div>
        </div>
        <div className="bg-card-1" />
        <div className="bg-card-2" />
      </div>
    </div>
  )
}
