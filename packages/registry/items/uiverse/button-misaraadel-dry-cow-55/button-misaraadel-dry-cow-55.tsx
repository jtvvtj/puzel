export interface ButtonMisaraadelDryCow55Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMisaraadelDryCow55({ text = "hover me", className }: ButtonMisaraadelDryCow55Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-misaraadel-dry-cow-55 " + className : "puzel-uiverse-button-misaraadel-dry-cow-55"}
      style={{ display: "contents" }}
    >
      <button className="btn-shape"><span className="title">{text}</span></button>
    </div>
  )
}
