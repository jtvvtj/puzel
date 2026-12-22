export interface RadioAndretellaoNastyHorse50Props {
  /** Clase CSS */
  className?: string
}

export function RadioAndretellaoNastyHorse50({ className }: RadioAndretellaoNastyHorse50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-andretellao-nasty-horse-50 " + className : "puzel-uiverse-radio-andretellao-nasty-horse-50"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input value="value-1" name="value-radio" id="value-1" type="radio" />
        {" "}
        <input value="value-2" name="value-radio" id="value-2" type="radio" />
        {" "}
        <input value="value-3" name="value-radio" id="value-3" type="radio" />
      </div>
    </div>
  )
}
