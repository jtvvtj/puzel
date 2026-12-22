export interface ButtonKirzinSelfishKangaroo64Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKirzinSelfishKangaroo64({ text = "HOVER ME", className }: ButtonKirzinSelfishKangaroo64Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-kirzin-selfish-kangaroo-64 " + className : "puzel-uiverse-button-kirzin-selfish-kangaroo-64"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
