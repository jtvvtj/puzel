export interface InputBodyhcAfraidEel42Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputBodyhcAfraidEel42({ text = "Go", className }: InputBodyhcAfraidEel42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-bodyhc-afraid-eel-42 " + className : "puzel-uiverse-input-bodyhc-afraid-eel-42"}
      style={{ display: "contents" }}
    >
      <div className="search">
        <input placeholder="Search..." type="text" />
        {" "}
        <button type="submit">{text}</button>
      </div>
    </div>
  )
}
