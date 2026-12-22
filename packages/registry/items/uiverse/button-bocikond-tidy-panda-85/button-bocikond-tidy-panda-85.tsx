export interface ButtonBocikondTidyPanda85Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonBocikondTidyPanda85({ text = "Tooltip", className }: ButtonBocikondTidyPanda85Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-bocikond-tidy-panda-85 " + className : "puzel-uiverse-button-bocikond-tidy-panda-85"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <span className="button-text">Button</span>
        {" "}
        <span className="tooltip">{text}</span>
      </button>
    </div>
  )
}
