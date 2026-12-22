export interface ButtonSabbircoder07PinkTurtle4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSabbircoder07PinkTurtle4({ text = "Next Step", className }: ButtonSabbircoder07PinkTurtle4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-sabbircoder07-pink-turtle-4 " + className : "puzel-uiverse-button-sabbircoder07-pink-turtle-4"}
      style={{ display: "contents" }}
    >
      <button><span className="main-text">{text}<span><span>→</span></span></span></button>
    </div>
  )
}
