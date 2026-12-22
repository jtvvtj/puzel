export interface ButtonJeromeW90NervousDragon80Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonJeromeW90NervousDragon80({ text = "A", className }: ButtonJeromeW90NervousDragon80Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-jerome-w-90-nervous-dragon-80 " + className : "puzel-uiverse-button-jerome-w-90-nervous-dragon-80"}
      style={{ display: "contents" }}
    >
      <div className="box">
        <div className="container">
          <button className="button"><span>{text}</span></button>
          {" "}
          <button className="button"><span>B</span></button>
          {" "}
          <button className="button"><span>C</span></button>
          {" "}
          <button className="button"><span>D</span></button>
        </div>
      </div>
    </div>
  )
}
