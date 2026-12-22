export interface CheckboxLeonkohliWisePuma87Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxLeonkohliWisePuma87({ text = "Check me!", className }: CheckboxLeonkohliWisePuma87Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-leonkohli-wise-puma-87 " + className : "puzel-uiverse-checkbox-leonkohli-wise-puma-87"}
      style={{ display: "contents" }}
    >
      <div className="uv-checkbox-wrapper">
        <input type="checkbox" id="uv-checkbox" className="uv-checkbox" />
        {" "}
        <label htmlFor="uv-checkbox" className="uv-checkbox-label">
          <div className="uv-checkbox-icon">
            <svg viewBox="0 0 24 24" className="uv-checkmark">
              <path d="M4.1,12.7 9,17.6 20.3,6.3" fill="none" />
            </svg>
          </div>
          <span className="uv-checkbox-text">{text}</span>
        </label>
      </div>
    </div>
  )
}
