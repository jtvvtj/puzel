export interface CardSabbircoder07SelfishTreefrog55Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSabbircoder07SelfishTreefrog55({ text = "A D V I S E # 140", className }: CardSabbircoder07SelfishTreefrog55Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-sabbircoder07-selfish-treefrog-55 " + className : "puzel-uiverse-card-sabbircoder07-selfish-treefrog-55"}
      style={{ display: "contents" }}
    >
      <div className="advice-container">
        <p className="paragraph">{text}</p>
        <div className="advice-details">
          “If your hair is thinning, try dying your hair a similar tone to your scalp.”
        </div>
        <div className="pattern-divider">
          <svg width="295" height="16" xmlns="http://www.w3.org/2000/svg">
            <g fill="none" fillRule="evenodd">
              <path fill="#4F5D74" d="M0 8h122v1H0zM173 8h122v1H173z" />
              <g transform="translate(138)" fill="#CEE3E9">
                <rect width="6" height="16" rx="3" />
                <rect x="14" width="6" height="16" rx="3" />
              </g>
            </g>
          </svg>
        </div>
        <button>
          <svg className="icon-dice" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M20 0H4a4.005 4.005 0 0 0-4 4v16a4.005 4.005 0 0 0 4 4h16a4.005 4.005 0 0 0 4-4V4a4.005 4.005 0 0 0-4-4ZM7.5 18a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm0-9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm4.5 4.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm4.5 4.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm0-9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"
              fill="#202733"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
