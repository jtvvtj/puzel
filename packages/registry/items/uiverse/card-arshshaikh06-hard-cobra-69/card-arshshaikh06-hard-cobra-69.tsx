export interface CardArshshaikh06HardCobra69Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardArshshaikh06HardCobra69({ text = "53421 saves", className }: CardArshshaikh06HardCobra69Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-arshshaikh06-hard-cobra-69 " + className : "puzel-uiverse-card-arshshaikh06-hard-cobra-69"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="palette">
          <div className="color"><span>264653</span></div>
          <div className="color"><span>2A9D8F</span></div>
          <div className="color"><span>E9C46A</span></div>
          <div className="color"><span>F4A261</span></div>
          <div className="color"><span>E76F51</span></div>
        </div>
        <div id="stats">
          <span>{text}</span>
          {" "}
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18">
            <path d="M4 7.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5S5.5 9.83 5.5 9 4.83 7.5 4 7.5zm10 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm-5 0c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5S9.83 7.5 9 7.5z" />
          </svg>
        </div>
      </div>
    </div>
  )
}
