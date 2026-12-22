export interface InputPriyanshugupta28BitterBulldog63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputPriyanshugupta28BitterBulldog63({ text = "Name:", className }: InputPriyanshugupta28BitterBulldog63Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-priyanshugupta28-bitter-bulldog-63 " + className : "puzel-uiverse-input-priyanshugupta28-bitter-bulldog-63"}
      style={{ display: "contents" }}
    >
      <div className="input-container">
        <label htmlFor="name" className="name">{text}</label>
        {" "}
        <input placeholder="Enter your name" type="text" className="input" />
        <div className="underline" />
      </div>
    </div>
  )
}
