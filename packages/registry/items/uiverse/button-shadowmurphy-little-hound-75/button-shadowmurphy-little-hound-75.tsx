export interface ButtonShadowmurphyLittleHound75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonShadowmurphyLittleHound75({ text = "Button", className }: ButtonShadowmurphyLittleHound75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-shadowmurphy-little-hound-75 " + className : "puzel-uiverse-button-shadowmurphy-little-hound-75"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
