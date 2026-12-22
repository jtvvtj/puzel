export interface RadioShlomo20ToughParrot85Props {
  /** Clase CSS */
  className?: string
}

export function RadioShlomo20ToughParrot85({ className }: RadioShlomo20ToughParrot85Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-shlomo20-tough-parrot-85 " + className : "puzel-uiverse-radio-shlomo20-tough-parrot-85"}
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
