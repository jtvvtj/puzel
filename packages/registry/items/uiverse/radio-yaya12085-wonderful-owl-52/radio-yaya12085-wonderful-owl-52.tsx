export interface RadioYaya12085WonderfulOwl52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioYaya12085WonderfulOwl52({ text = "Value 1", className }: RadioYaya12085WonderfulOwl52Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-yaya12085-wonderful-owl-52 " + className : "puzel-uiverse-radio-yaya12085-wonderful-owl-52"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input value="value-1" name="value-radio" id="value-1" type="radio" />
        {" "}
        <label htmlFor="value-1">{text}</label>
        {" "}
        <input value="value-2" name="value-radio" id="value-2" type="radio" />
        {" "}
        <label htmlFor="value-2">Value 2</label>
        {" "}
        <input value="value-3" name="value-radio" id="value-3" type="radio" />
        {" "}
        <label htmlFor="value-3">Value 3</label>
      </div>
    </div>
  )
}
