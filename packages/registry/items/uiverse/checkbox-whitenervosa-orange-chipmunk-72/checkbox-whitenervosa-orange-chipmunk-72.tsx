export interface CheckboxWhitenervosaOrangeChipmunk72Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxWhitenervosaOrangeChipmunk72({ text = "Toggle Me", className }: CheckboxWhitenervosaOrangeChipmunk72Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-whitenervosa-orange-chipmunk-72 " + className : "puzel-uiverse-checkbox-whitenervosa-orange-chipmunk-72"}
      style={{ display: "contents" }}
    >
      <div className="customCheckBoxHolder">
        <input type="checkbox" id="cCB1" className="customCheckBoxInput" />
        {" "}
        <label htmlFor="cCB1" className="customCheckBoxWrapper">
          <div className="customCheckBox"><div className="inner">{text}</div></div>
        </label>
      </div>
    </div>
  )
}
