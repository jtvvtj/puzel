export interface ButtonShadowmurphyFluffyDragonfly11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonShadowmurphyFluffyDragonfly11({ text = "Button", className }: ButtonShadowmurphyFluffyDragonfly11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-shadowmurphy-fluffy-dragonfly-11 " + className : "puzel-uiverse-button-shadowmurphy-fluffy-dragonfly-11"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <span className="inner-circle" />
        {" "}
        <span className="text">{text}</span>
      </button>
    </div>
  )
}
