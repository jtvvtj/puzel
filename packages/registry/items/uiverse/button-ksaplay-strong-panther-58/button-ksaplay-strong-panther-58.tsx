export interface ButtonKsaplayStrongPanther58Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKsaplayStrongPanther58({ text = "Play", className }: ButtonKsaplayStrongPanther58Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-ksaplay-strong-panther-58 " + className : "puzel-uiverse-button-ksaplay-strong-panther-58"}
      style={{ display: "contents" }}
    >
      <button className="btn"><span className="text">{text}</span></button>
    </div>
  )
}
