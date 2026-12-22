export interface ButtonSiddhantengineerCalmShrimp74Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSiddhantengineerCalmShrimp74({ text = "Send Message", className }: ButtonSiddhantengineerCalmShrimp74Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-siddhantengineer-calm-shrimp-74 " + className : "puzel-uiverse-button-siddhantengineer-calm-shrimp-74"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <i>
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <defs />
            <title />
            <path
              className="a"
              d="M2.758,15.629a1.664,1.664,0,0,1-.882-3.075L20.359,1A1.663,1.663,0,0,1,22.875,2.72L19.281,21.893a1.664,1.664,0,0,1-2.966.691L11.1,15.629Z"
            />
            <path className="a" d="M11.1,15.629H8.6V20.8a1.663,1.663,0,0,0,2.6,1.374l3.178-2.166Z" />
            <line className="a" x1="11.098" x2="22.178" y1="15.629" y2="1.039" />
          </svg>
          {" "}
          {text}
        </i>
      </button>
    </div>
  )
}
