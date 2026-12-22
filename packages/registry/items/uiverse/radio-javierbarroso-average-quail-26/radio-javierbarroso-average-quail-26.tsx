export interface RadioJavierbarrosoAverageQuail26Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioJavierbarrosoAverageQuail26({ text = "Normal", className }: RadioJavierbarrosoAverageQuail26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-javierbarroso-average-quail-26 " + className : "puzel-uiverse-radio-javierbarroso-average-quail-26"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <label>
          <input name="list" type="radio" />
          {" "}
          <span><p className="a">Yes</p><p className="b">No</p></span>
          {" "}Easy
        </label>
        {" "}
        <label>
          <input defaultChecked name="list" type="radio" />
          {" "}
          <span><p className="a">Yes</p><p className="b">No</p></span>
          {" "}
          {text}
        </label>
        {" "}
        <label>
          <input name="list" type="radio" />
          {" "}
          <span><p className="a">Yes</p><p className="b">No</p></span>
          {" "}Hard
        </label>
      </div>
    </div>
  )
}
