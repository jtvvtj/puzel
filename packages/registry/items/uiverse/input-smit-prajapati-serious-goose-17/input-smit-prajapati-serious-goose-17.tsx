export interface InputSmitPrajapatiSeriousGoose17Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputSmitPrajapatiSeriousGoose17({ text = "Add", className }: InputSmitPrajapatiSeriousGoose17Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-smit-prajapati-serious-goose-17 " + className : "puzel-uiverse-input-smit-prajapati-serious-goose-17"}
      style={{ display: "contents" }}
    >
      <div className="input-container">
        <input type="text" placeholder="Add Item" />
        {" "}
        <button className="button">{text}</button>
      </div>
    </div>
  )
}
