export interface CheckboxBodyhcAfraidOctopus70Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxBodyhcAfraidOctopus70({ text = "Sketch", className }: CheckboxBodyhcAfraidOctopus70Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-bodyhc-afraid-octopus-70 " + className : "puzel-uiverse-checkbox-bodyhc-afraid-octopus-70"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-wrapper-16">
        <label className="checkbox-wrapper">
          <input className="checkbox-input" type="checkbox" />
          {" "}
          <span className="checkbox-tile">
            <span className="checkbox-icon">
              <svg
                viewBox="0 0 256 256"
                fill="currentColor"
                height="192"
                width="192"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect fill="none" height="256" width="256" />
                <polygon
                  strokeWidth="12"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  points="72 40 184 40 240 104 128 224 16 104 72 40"
                />
                <polygon
                  strokeWidth="12"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  points="177.091 104 128 224 78.909 104 128 40 177.091 104"
                />
                <line
                  strokeWidth="12"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  y2="104"
                  x2="240"
                  y1="104"
                  x1="16"
                />
              </svg>
            </span>
            {" "}
            <span className="checkbox-label">{text}</span>
          </span>
        </label>
      </div>
    </div>
  )
}
