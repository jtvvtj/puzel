export interface RadioVkUiuxSourStingray86Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioVkUiuxSourStingray86({ text = "Clouds", className }: RadioVkUiuxSourStingray86Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-vk-uiux-sour-stingray-86 " + className : "puzel-uiverse-radio-vk-uiux-sour-stingray-86"}
      style={{ display: "contents" }}
    >
      <div className="radio-input-wrapper">
        <label className="label">
          <input value="value-2" name="value-radio" id="value-2" className="radio-input" type="radio" />
          <div className="radio-design" />
          <div className="label-text">{text}</div>
        </label>
        {" "}
        <label className="label">
          <input value="value-3" name="value-radio" id="value-3" className="radio-input" type="radio" />
          <div className="radio-design" />
          <div className="label-text">Earth</div>
        </label>
        {" "}
        <label className="label">
          <input value="value-4" name="value-radio" id="value-4" className="radio-input" type="radio" />
          <div className="radio-design" />
          <div className="label-text">Water</div>
        </label>
      </div>
    </div>
  )
}
