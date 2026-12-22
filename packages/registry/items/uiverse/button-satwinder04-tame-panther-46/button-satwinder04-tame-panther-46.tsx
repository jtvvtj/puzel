export interface ButtonSatwinder04TamePanther46Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSatwinder04TamePanther46({ text = "Click me", className }: ButtonSatwinder04TamePanther46Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-satwinder04-tame-panther-46 " + className : "puzel-uiverse-button-satwinder04-tame-panther-46"}
      style={{ display: "contents" }}
    >
      <button className="complex-animated-button">{text}</button>
    </div>
  )
}
