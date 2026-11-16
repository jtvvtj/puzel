export interface CheckboxPraashoo7CuddlyBat26Props {
  /** Clase CSS */
  className?: string
}

export function CheckboxPraashoo7CuddlyBat26({ className }: CheckboxPraashoo7CuddlyBat26Props) {
  return (
    <div
      className={className ? "tgh-uiverse-checkbox-praashoo7-cuddly-bat-26 " + className : "tgh-uiverse-checkbox-praashoo7-cuddly-bat-26"}
      style={{ display: "contents" }}
    >
      <label className="theme-switch" htmlFor="checkbox" id="themeswitch">
        <input type="checkbox" id="checkbox" />
        <div className="slider round" />
        <span className="name" />
        <div className="back" />
      </label>
    </div>
  )
}
