export interface InputG4b413lMeanStingray9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputG4b413lMeanStingray9({ text = "Name", className }: InputG4b413lMeanStingray9Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-g4b413l-mean-stingray-9 " + className : "puzel-uiverse-input-g4b413l-mean-stingray-9"}
      style={{ display: "contents" }}
    >
      <div className="group">
        <input required type="text" className="input" />
        {" "}
        <span className="highlight" />
        {" "}
        <span className="bar" />
        {" "}
        <label>{text}</label>
      </div>
    </div>
  )
}
