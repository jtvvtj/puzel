export interface RadioWatchakorn18kSlimyEel61Props {
  /** Clase CSS */
  className?: string
}

export function RadioWatchakorn18kSlimyEel61({ className }: RadioWatchakorn18kSlimyEel61Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-watchakorn-18k-slimy-eel-61 " + className : "puzel-uiverse-radio-watchakorn-18k-slimy-eel-61"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input value="value-1" name="value-radio" id="value-1" type="radio" />
        {" "}
        <label htmlFor="value-1" />
        {" "}
        <input value="value-2" name="value-radio" id="value-2" type="radio" />
        {" "}
        <label htmlFor="value-2" />
        {" "}
        <input value="value-3" name="value-radio" id="value-3" type="radio" />
        {" "}
        <label htmlFor="value-3" />
      </div>
    </div>
  )
}
