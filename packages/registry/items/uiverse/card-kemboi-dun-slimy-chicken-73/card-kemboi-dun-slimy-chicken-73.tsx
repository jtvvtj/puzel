export interface CardKemboiDunSlimyChicken73Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardKemboiDunSlimyChicken73({ text = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.", className }: CardKemboiDunSlimyChicken73Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-kemboi-dun-slimy-chicken-73 " + className : "puzel-uiverse-card-kemboi-dun-slimy-chicken-73"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card-icon">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            className="bi bi-collection"
            viewBox="0 0 16 16"
          >
            <path d="M2.5 3.5a.5.5 0 0 1 0-1h11a.5.5 0 0 1 0 1h-11zm2-2a.5.5 0 0 1 0-1h7a.5.5 0 0 1 0 1h-7zM0 13a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 16 13V6a1.5 1.5 0 0 0-1.5-1.5h-13A1.5 1.5 0 0 0 0 6v7zm1.5.5A.5.5 0 0 1 1 13V6a.5.5 0 0 1 .5-.5h13a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-13z" />
          </svg>
        </div>
        <span className="card-body">{text}</span>
      </div>
    </div>
  )
}
