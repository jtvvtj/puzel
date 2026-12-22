export interface CheckboxTimbar09PopularBulldog40Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxTimbar09PopularBulldog40({ text = "Check box.", className }: CheckboxTimbar09PopularBulldog40Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-timbar09-popular-bulldog-40 " + className : "puzel-uiverse-checkbox-timbar09-popular-bulldog-40"}
      style={{ display: "contents" }}
    >
      <label className="checkbox__label" htmlFor="checkbox">
        <span className="checkbox__container">
          <input className="checkbox" id="checkbox" type="checkbox" />
          {" "}
          <span className="checkbox__label--text">{text}</span>
        </span>
      </label>
    </div>
  )
}
