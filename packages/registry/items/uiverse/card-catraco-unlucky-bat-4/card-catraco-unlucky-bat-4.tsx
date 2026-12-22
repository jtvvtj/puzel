export interface CardCatracoUnluckyBat4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardCatracoUnluckyBat4({ text = "Action", className }: CardCatracoUnluckyBat4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-catraco-unlucky-bat-4 " + className : "puzel-uiverse-card-catraco-unlucky-bat-4"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <span />
        {" "}
        <span />
        {" "}
        <span />
        {" "}
        <span />
        <div>
          <svg className="check" xmlns="http://www.w3.org/2000/svg" height="1em" viewBox="0 0 512 512">
            <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM369 209L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z" />
          </svg>
          {" "}
          <strong>Card Title</strong>
          <p>Using Lorem ipsum to focus attention on graphic elements in a webpage design proposal ·</p>
          <hr />
          <button>
            {text}
            {" "}
            <svg
              className="arrow"
              xmlns="http://www.w3.org/2000/svg"
              height="1em"
              viewBox="0 0 512 512"
            >
              <path d="M470.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L402.7 256 265.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160zm-352 160l160-160c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L210.7 256 73.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
