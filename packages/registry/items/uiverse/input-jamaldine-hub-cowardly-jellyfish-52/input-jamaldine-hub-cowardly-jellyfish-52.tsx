export interface InputJamaldineHubCowardlyJellyfish52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputJamaldineHubCowardlyJellyfish52({ text = "Content", className }: InputJamaldineHubCowardlyJellyfish52Props) {
  return (
    <div
      className={className ? "tgh-uiverse-input-jamaldine-hub-cowardly-jellyfish-52 " + className : "tgh-uiverse-input-jamaldine-hub-cowardly-jellyfish-52"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <input required className="inp" />
        {" "}
        <span className="content">{text}</span>
      </div>
    </div>
  )
}
