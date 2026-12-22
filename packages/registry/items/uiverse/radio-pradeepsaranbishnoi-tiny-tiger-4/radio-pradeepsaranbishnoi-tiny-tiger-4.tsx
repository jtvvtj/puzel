export interface RadioPradeepsaranbishnoiTinyTiger4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioPradeepsaranbishnoiTinyTiger4({ text = "Bubble 1", className }: RadioPradeepsaranbishnoiTinyTiger4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-pradeepsaranbishnoi-tiny-tiger-4 " + className : "puzel-uiverse-radio-pradeepsaranbishnoi-tiny-tiger-4"}
      style={{ display: "contents" }}
    >
      <div>
        <div className="Radio">
          <input defaultChecked value="radio1" type="radio" name="radio" id="Radio1" />
          {" "}
          <label htmlFor="Radio1">{text}</label>
        </div>
        <div className="Radio">
          <input value="radio2" type="radio" name="radio" id="Radio2" />
          {" "}
          <label htmlFor="Radio2">Bubble 2</label>
        </div>
      </div>
    </div>
  )
}
