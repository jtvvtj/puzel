export interface ButtonBoryanakrastevaSplendidGoose38Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonBoryanakrastevaSplendidGoose38({ text = "See more", className }: ButtonBoryanakrastevaSplendidGoose38Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-boryanakrasteva-splendid-goose-38 " + className : "puzel-uiverse-button-boryanakrasteva-splendid-goose-38"}
      style={{ display: "contents" }}
    >
      <button className="btn">
        {text}
        {" "}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          height="15px"
          width="15px"
          className="icon"
        >
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeMiterlimit="10"
            strokeWidth="1.5"
            stroke="#292D32"
            d="M8.91016 19.9201L15.4302 13.4001C16.2002 12.6301 16.2002 11.3701 15.4302 10.6001L8.91016 4.08008"
          />
        </svg>
      </button>
    </div>
  )
}
