export interface ButtonEddybelBraveHorse21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonEddybelBraveHorse21({ text = "Click me", className }: ButtonEddybelBraveHorse21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-eddybel-brave-horse-21 " + className : "puzel-uiverse-button-eddybel-brave-horse-21"}
      style={{ display: "contents" }}
    >
      <button className="button__click"><div className="button__click__background" />{text}</button>
    </div>
  )
}
