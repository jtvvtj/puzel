export interface TooltipVinodjangid07MightyElephant52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipVinodjangid07MightyElephant52({ text = "Follow", className }: TooltipVinodjangid07MightyElephant52Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-vinodjangid07-mighty-elephant-52 " + className : "puzel-uiverse-tooltip-vinodjangid07-mighty-elephant-52"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">45k</span>
        {" "}
        <span className="text">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 95 114" className="svgIcon">
            <rect fill="black" rx="28.5" height="57" width="57" x="19" />
            <path
              fill="black"
              d="M0 109.5C0 83.2665 21.2665 62 47.5 62V62C73.7335 62 95 83.2665 95 109.5V114H0V109.5Z"
            />
          </svg>
          {" "}
          {text}
        </span>
      </div>
    </div>
  )
}
