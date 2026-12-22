export interface ButtonTsianganaCurlyRat7Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonTsianganaCurlyRat7({ text = "Download", className }: ButtonTsianganaCurlyRat7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-tsiangana-curly-rat-7 " + className : "puzel-uiverse-button-tsiangana-curly-rat-7"}
      style={{ display: "contents" }}
    >
      <button className="botao">
        <svg
          width="24px"
          height="24px"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="mysvg"
        >
          <g id="SVGRepo_bgCarrier" strokeWidth="0" />
          <g id="SVGRepo_tracerCarrier" strokeLinecap="round" strokeLinejoin="round" />
          <g id="SVGRepo_iconCarrier">
            <g id="Interface / Download">
              <path
                id="Vector"
                d="M6 21H18M12 3V17M12 17L17 12M12 17L7 12"
                stroke="#f1f1f1"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </svg>
        {" "}
        <span className="texto">{text}</span>
      </button>
    </div>
  )
}
