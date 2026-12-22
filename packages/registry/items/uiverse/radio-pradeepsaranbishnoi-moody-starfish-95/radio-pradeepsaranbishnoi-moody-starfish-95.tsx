export interface RadioPradeepsaranbishnoiMoodyStarfish95Props {
  /** Clase CSS */
  className?: string
}

export function RadioPradeepsaranbishnoiMoodyStarfish95({ className }: RadioPradeepsaranbishnoiMoodyStarfish95Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-pradeepsaranbishnoi-moody-starfish-95 " + className : "puzel-uiverse-radio-pradeepsaranbishnoi-moody-starfish-95"}
      style={{ display: "contents" }}
    >
      <div className="radio">
        <input defaultChecked value="male" name="gender" id="male" type="radio" {...{ label: "Yes" }} />
        {" "}
        <input value="female" name="gender" id="female" type="radio" {...{ label: "No" }} />
        {" "}
        <input value="other" name="gender" id="other" type="radio" {...{ label: "Keep Smile 😊" }} />
      </div>
    </div>
  )
}
