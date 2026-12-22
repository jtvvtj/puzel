export interface ButtonCodeciteAngryBullfrog58Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonCodeciteAngryBullfrog58({ text = "Get started", className }: ButtonCodeciteAngryBullfrog58Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-codecite-angry-bullfrog-58 " + className : "puzel-uiverse-button-codecite-angry-bullfrog-58"}
      style={{ display: "contents" }}
    >
      <button className="btn"><span>{text}</span></button>
    </div>
  )
}
