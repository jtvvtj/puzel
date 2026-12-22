export interface ButtonAndibumannWetRobin100Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAndibumannWetRobin100({ text = "Join now", className }: ButtonAndibumannWetRobin100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-andibumann-wet-robin-100 " + className : "puzel-uiverse-button-andibumann-wet-robin-100"}
      style={{ display: "contents" }}
    >
      <div className="container"><button className="join-now-button">{text}</button></div>
    </div>
  )
}
