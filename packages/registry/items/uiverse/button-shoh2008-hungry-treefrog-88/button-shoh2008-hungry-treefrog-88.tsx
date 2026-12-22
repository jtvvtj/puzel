export interface ButtonShoh2008HungryTreefrog88Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonShoh2008HungryTreefrog88({ text = "Button", className }: ButtonShoh2008HungryTreefrog88Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-shoh2008-hungry-treefrog-88 " + className : "puzel-uiverse-button-shoh2008-hungry-treefrog-88"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
