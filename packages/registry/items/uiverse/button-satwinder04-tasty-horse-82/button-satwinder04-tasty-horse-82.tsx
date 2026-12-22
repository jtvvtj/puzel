export interface ButtonSatwinder04TastyHorse82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSatwinder04TastyHorse82({ text = "hover me", className }: ButtonSatwinder04TastyHorse82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-satwinder04-tasty-horse-82 " + className : "puzel-uiverse-button-satwinder04-tasty-horse-82"}
      style={{ display: "contents" }}
    >
      <button className="animated-button">{text}</button>
    </div>
  )
}
