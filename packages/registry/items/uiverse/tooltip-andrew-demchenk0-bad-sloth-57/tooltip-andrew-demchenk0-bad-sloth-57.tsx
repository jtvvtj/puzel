export interface TooltipAndrewDemchenk0BadSloth57Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipAndrewDemchenk0BadSloth57({ text = "Show Tooltip", className }: TooltipAndrewDemchenk0BadSloth57Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-andrew-demchenk0-bad-sloth-57 " + className : "puzel-uiverse-tooltip-andrew-demchenk0-bad-sloth-57"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <input type="checkbox" id="showCheckbox" className="toggle-checkbox" />
        {" "}
        <label htmlFor="showCheckbox" className="toggle-label">{text}</label>
        <div id="popup" className="popup">
          <label htmlFor="showCheckbox" className="close-label" />
          <p>I am looking for a job. Trainee/junior React dev.<br />📍Ukraine.</p>
        </div>
      </div>
    </div>
  )
}
