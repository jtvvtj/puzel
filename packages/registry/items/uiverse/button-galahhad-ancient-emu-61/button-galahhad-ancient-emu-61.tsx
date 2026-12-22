export interface ButtonGalahhadAncientEmu61Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonGalahhadAncientEmu61({ text = "Button", className }: ButtonGalahhadAncientEmu61Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-galahhad-ancient-emu-61 " + className : "puzel-uiverse-button-galahhad-ancient-emu-61"}
      style={{ display: "contents" }}
    >
      <button className="ui-btn"><span>{text}</span></button>
    </div>
  )
}
