import type { CSSProperties } from "react"

export interface ButtonMetablue2000HardFly61Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMetablue2000HardFly61({ text = "J", className }: ButtonMetablue2000HardFly61Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-metablue2000-hard-fly-61 " + className : "puzel-uiverse-button-metablue2000-hard-fly-61"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="msg">
          <p>
            <span style={{ "--i": "0" } as CSSProperties}>{text}</span>
            {" "}
            <span style={{ "--i": "1" } as CSSProperties}>o</span>
            {" "}
            <span style={{ "--i": "2" } as CSSProperties}>i</span>
            {" "}
            <span style={{ "--i": "3" } as CSSProperties}>n</span>
            {" "}
            <span />
            {" "}
            <span style={{ "--i": "4" } as CSSProperties}>T</span>
            {" "}
            <span style={{ "--i": "5" } as CSSProperties}>o</span>
            {" "}
            <span style={{ "--i": "6" } as CSSProperties}>d</span>
            {" "}
            <span style={{ "--i": "7" } as CSSProperties}>a</span>
            {" "}
            <span style={{ "--i": "8" } as CSSProperties}>y</span>
          </p>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 25 25" className="arrow">
            <g strokeWidth="0" id="SVGRepo_bgCarrier" />
            <g strokeLinejoin="round" strokeLinecap="round" id="SVGRepo_tracerCarrier" />
            <g id="SVGRepo_iconCarrier">
              <path strokeWidth="1.2" stroke="#ffffff" d="M13 7L18.5 12.5L13 18M18.5 12.5H6" />
            </g>
          </svg>
        </div>
      </button>
    </div>
  )
}
