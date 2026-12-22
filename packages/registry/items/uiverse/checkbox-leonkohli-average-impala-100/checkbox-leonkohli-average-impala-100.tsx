export interface CheckboxLeonkohliAverageImpala100Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxLeonkohliAverageImpala100({ className }: CheckboxLeonkohliAverageImpala100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-leonkohli-average-impala-100 " + className : "puzel-uiverse-checkbox-leonkohli-average-impala-100"}
      style={{ display: "contents" }}
    >
      <div className="bookmark-checkbox">
        <input type="checkbox" id="bookmark-toggle" className="bookmark-checkbox__input" />
        {" "}
        <label htmlFor="bookmark-toggle" className="bookmark-checkbox__label">
          <svg className="bookmark-checkbox__icon" viewBox="0 0 24 24">
            <path
              className="bookmark-checkbox__icon-back"
              d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
            />
            <path className="bookmark-checkbox__icon-check" d="M8 11l3 3 5-5" />
          </svg>
        </label>
      </div>
    </div>
  )
}
