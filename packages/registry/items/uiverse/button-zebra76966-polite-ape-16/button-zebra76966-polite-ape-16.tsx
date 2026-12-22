export interface ButtonZebra76966PoliteApe16Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonZebra76966PoliteApe16({ text = "Join now", className }: ButtonZebra76966PoliteApe16Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-zebra76966-polite-ape-16 " + className : "puzel-uiverse-button-zebra76966-polite-ape-16"}
      style={{ display: "contents" }}
    >
      <button className="rainbow-btn">
        <div className="content">
          <svg
            viewBox="0 0 16 16"
            className="bi bi-lightning-charge-fill"
            fill="currentColor"
            height="25"
            width="25"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M11.251.068a.5.5 0 0 1 .227.58L9.677 6.5H13a.5.5 0 0 1 .364.843l-8 8.5a.5.5 0 0 1-.842-.49L6.323 9.5H3a.5.5 0 0 1-.364-.843l8-8.5a.5.5 0 0 1 .615-.09z" />
          </svg>
          {" "}
          {text}
        </div>
      </button>
    </div>
  )
}
