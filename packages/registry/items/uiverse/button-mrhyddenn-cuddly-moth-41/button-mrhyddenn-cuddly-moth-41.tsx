export interface ButtonMrhyddennCuddlyMoth41Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMrhyddennCuddlyMoth41({ text = "Hover me", className }: ButtonMrhyddennCuddlyMoth41Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mrhyddenn-cuddly-moth-41 " + className : "puzel-uiverse-button-mrhyddenn-cuddly-moth-41"}
      style={{ display: "contents" }}
    >
      <button><a>{text}</a></button>
    </div>
  )
}
