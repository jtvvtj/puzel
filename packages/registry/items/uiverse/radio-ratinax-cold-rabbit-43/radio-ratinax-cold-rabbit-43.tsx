export interface RadioRatinaxColdRabbit43Props {
  /** Clase CSS */
  className?: string
}

export function RadioRatinaxColdRabbit43({ className }: RadioRatinaxColdRabbit43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-ratinax-cold-rabbit-43 " + className : "puzel-uiverse-radio-ratinax-cold-rabbit-43"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input value="value-1" name="value-radio" id="value-1" type="radio" className="star s1" />
        {" "}
        <input value="value-2" name="value-radio" id="value-2" type="radio" className="star s2" />
        {" "}
        <input value="value-3" name="value-radio" id="value-3" type="radio" className="star s3" />
        {" "}
        <input value="value-4" name="value-radio" id="value-4" type="radio" className="star s4" />
        {" "}
        <input value="value-5" name="value-radio" id="value-5" type="radio" className="star s5" />
      </div>
    </div>
  )
}
