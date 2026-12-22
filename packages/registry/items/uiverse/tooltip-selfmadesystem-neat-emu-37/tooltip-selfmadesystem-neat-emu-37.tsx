export interface TooltipSelfmadesystemNeatEmu37Props {
  /** Clase CSS */
  className?: string
}

export function TooltipSelfmadesystemNeatEmu37({ className }: TooltipSelfmadesystemNeatEmu37Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-selfmadesystem-neat-emu-37 " + className : "puzel-uiverse-tooltip-selfmadesystem-neat-emu-37"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">
          <span>
            <svg className="tooltip-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <defs>
                <linearGradient y2="1" x2="0" id="gradient">
                  <stop stopColor="#96a1e8" offset="0%" />
                  <stop stopColor="#5061be" offset="100%" />
                </linearGradient>
              </defs>
              <path
                d="M12,17.27L18.18,21L16.54,13.97L22,9.24L14.81,8.62L12,2L9.19,8.62L2,9.24L7.45,13.97L5.82,21L12,17.27Z"
                fill="url(#gradient)"
              />
            </svg>
          </span>
          {" "}
          <span className="tooltip-lines">
            <span className="tooltip-line-1" />
            {" "}
            <span className="tooltip-line-2" />
          </span>
        </span>
        {" "}
        <span className="text">
          <span className="tooltip-lines">
            <span className="tooltip-line-1" />
            {" "}
            <span className="tooltip-line-2" />
          </span>
        </span>
      </div>
    </div>
  )
}
