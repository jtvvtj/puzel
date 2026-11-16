export interface ButtonStealthwormSpottyHorse48Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonStealthwormSpottyHorse48({ text = "SPACE", className }: ButtonStealthwormSpottyHorse48Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-stealthworm-spotty-horse-48 " + className : "tgh-uiverse-button-stealthworm-spotty-horse-48"}
      style={{ display: "contents" }}
    >
      <button className="btn" type="button">
        <strong>{text}</strong>
        <div id="container-stars"><div id="stars" /></div>
        <div id="glow"><div className="circle" /><div className="circle" /></div>
      </button>
    </div>
  )
}
