export interface ButtonDf12345677BlackRat82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonDf12345677BlackRat82({ text = "Add to cart", className }: ButtonDf12345677BlackRat82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-df12345677-black-rat-82 " + className : "puzel-uiverse-button-df12345677-black-rat-82"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <span>{text}</span>
        {" "}
        <svg fill="#fff" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <g strokeWidth="0" id="SVGRepo_bgCarrier" />
          <g strokeLinejoin="round" strokeLinecap="round" id="SVGRepo_tracerCarrier" />
          <g id="SVGRepo_iconCarrier">
            <defs />
            <g id="cart">
              <circle r="1.91" cy="20.59" cx="10.07" className="cls-1" />
              <circle r="1.91" cy="20.59" cx="18.66" className="cls-1" />
              <path
                d="M.52,1.5H3.18a2.87,2.87,0,0,1,2.74,2L9.11,13.91H8.64A2.39,2.39,0,0,0,6.25,16.3h0a2.39,2.39,0,0,0,2.39,2.38h10"
                className="cls-1"
              />
              <polyline
                points="7.21 5.32 22.48 5.32 22.48 7.23 20.57 13.91 9.11 13.91"
                className="cls-1"
              />
            </g>
          </g>
        </svg>
      </button>
    </div>
  )
}
