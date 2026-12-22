export interface TooltipPipo13UglySwan20Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipPipo13UglySwan20({ text = "Tooltip", className }: TooltipPipo13UglySwan20Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-pipo-13-ugly-swan-20 " + className : "puzel-uiverse-tooltip-pipo-13-ugly-swan-20"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            width="80"
            zoomAndPan="magnify"
            viewBox="0 0 60 44.999999"
            height="60"
            preserveAspectRatio="xMidYMid meet"
            version="1.0"
          >
            <defs>
              <clipPath id="e2947948d6">
                <path
                  d="M 2.25 6.75 L 57.75 6.75 C 58.992188 6.75 60 7.757812 60 9 L 60 42.75 C 60 43.992188 58.992188 45 57.75 45 L 2.25 45 C 1.007812 45 0 43.992188 0 42.75 L 0 9 C 0 7.757812 1.007812 6.75 2.25 6.75 Z M 2.25 6.75"
                  clipRule="nonzero"
                />
              </clipPath>
            </defs>
            <g clipPath="url(#e2947948d6)">
              <path
                fill="#ff914d"
                d="M 0 6.75 L 60.0625 6.75 L 60.0625 45 L 0 45 Z M 0 6.75"
                fillOpacity="1"
                fillRule="nonzero"
              />
              <text x="15" y="30" fill="white" style={{ fontSize: "12px" }}>hello</text>
            </g>
            <path
              fill="#ff914d"
              d="M 38.988281 12.292969 C 38.988281 11.898438 38.820312 11.449219 38.496094 10.988281 L 31.664062 0.996094 C 31.226562 0.351562 30.625 0 29.992188 0 C 29.363281 0 28.757812 0.351562 28.324219 0.996094 L 21.488281 10.972656 C 21.167969 11.4375 21.011719 11.898438 21.011719 12.292969 C 21.011719 13.035156 21.613281 13.5 22.613281 13.5 L 37.386719 13.5 C 38.386719 13.5 38.988281 13.035156 38.988281 12.292969 Z M 38.988281 12.292969"
              fillOpacity="1"
              fillRule="nonzero"
            />
          </svg>
        </span>
        {" "}
        <span className="text">{text}</span>
      </div>
    </div>
  )
}
