export interface ButtonWatchakorn18kChillyCow66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonWatchakorn18kChillyCow66({ text = "Button", className }: ButtonWatchakorn18kChillyCow66Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-watchakorn-18k-chilly-cow-66 " + className : "tgh-uiverse-button-watchakorn-18k-chilly-cow-66"}
      style={{ display: "contents" }}
    >
      <button className="btn-space space">{text}</button>
    </div>
  )
}
