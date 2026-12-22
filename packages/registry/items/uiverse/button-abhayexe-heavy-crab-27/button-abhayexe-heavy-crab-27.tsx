export interface ButtonAbhayexeHeavyCrab27Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAbhayexeHeavyCrab27({ text = "Join Today", className }: ButtonAbhayexeHeavyCrab27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-abhayexe-heavy-crab-27 " + className : "puzel-uiverse-button-abhayexe-heavy-crab-27"}
      style={{ display: "contents" }}
    >
      <button className="join-button">
        {text}
        {" "}
        <span className="arrow">
          <svg fill="#000000" xmlSpace="preserve" viewBox="0 0 32.00 32.00" id="Layer_1" version="1.1">
            <g strokeWidth="0" id="SVGRepo_bgCarrier" />
            <g strokeLinejoin="round" strokeLinecap="round" id="SVGRepo_tracerCarrier" />
            <g id="SVGRepo_iconCarrier">
              <line
                y2="16"
                x2="4"
                y1="16"
                x1="26"
                strokeMiterlimit="10"
                strokeWidth="2.848"
                stroke="#f3bff3"
                fill="none"
              />
              <polyline
                points="18,7.5 26.5,16 18,24.5"
                strokeMiterlimit="10"
                strokeWidth="2.848"
                stroke="#f3bff3"
                fill="none"
              />
            </g>
          </svg>
        </span>
      </button>
    </div>
  )
}
