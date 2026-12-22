export interface CheckboxPriyanshugupta28BigBear38Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxPriyanshugupta28BigBear38({ text = "Checkbox", className }: CheckboxPriyanshugupta28BigBear38Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-priyanshugupta28-big-bear-38 " + className : "puzel-uiverse-checkbox-priyanshugupta28-big-bear-38"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-wrapper-65">
        <label htmlFor="cbk1-65">
          <input id="cbk1-65" type="checkbox" />
          {" "}
          <span className="cbx">
            <svg viewBox="0 0 12 11" height="11px" width="12px">
              <polyline points="1 6.29411765 4.5 10 11 1" />
            </svg>
          </span>
          {" "}
          <span>{text}</span>
        </label>
      </div>
    </div>
  )
}
