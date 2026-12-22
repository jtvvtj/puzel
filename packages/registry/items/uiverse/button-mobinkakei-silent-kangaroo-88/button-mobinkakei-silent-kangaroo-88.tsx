export interface ButtonMobinkakeiSilentKangaroo88Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMobinkakeiSilentKangaroo88({ text = "Shine", className }: ButtonMobinkakeiSilentKangaroo88Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mobinkakei-silent-kangaroo-88 " + className : "puzel-uiverse-button-mobinkakei-silent-kangaroo-88"}
      style={{ display: "contents" }}
    >
      <button className="btn-shine"><span>{text}</span></button>
    </div>
  )
}
