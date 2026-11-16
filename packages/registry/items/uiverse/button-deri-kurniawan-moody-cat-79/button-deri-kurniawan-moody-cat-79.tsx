export interface ButtonDeriKurniawanMoodyCat79Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDeriKurniawanMoodyCat79({ text = "Wavy Button", className }: ButtonDeriKurniawanMoodyCat79Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-deri-kurniawan-moody-cat-79 " + className : "tgh-uiverse-button-deri-kurniawan-moody-cat-79"}
      style={{ display: "contents" }}
    >
      <button className="button"><span className="button-content">{text}</span></button>
    </div>
  )
}
