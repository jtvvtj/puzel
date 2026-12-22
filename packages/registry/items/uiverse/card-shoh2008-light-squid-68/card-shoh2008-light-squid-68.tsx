export interface CardShoh2008LightSquid68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardShoh2008LightSquid68({ text = "Title of Card", className }: CardShoh2008LightSquid68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-shoh2008-light-squid-68 " + className : "puzel-uiverse-card-shoh2008-light-squid-68"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <article className="card">
          <a className="card__link" href="#">
            <div className="card__icon">
              <svg viewBox="0 0 1129 994">
                <g strokeWidth="41" stroke="#999" fillRule="nonzero" fill="none">
                  <path d="M564.5 212.437L95.67 873.5h937.66L564.5 212.437z" />
                  <path d="M564.5 407.47L163.638 973.5h801.724L564.5 407.47z" />
                  <path d="M564.5 35.409L39.699 774.5H1089.3L564.5 35.409z" />
                </g>
              </svg>
            </div>
            <div className="card__media">
              <svg viewBox="0 0 1129 994">
                <g strokeWidth="41" stroke="#F5F5F5" fillRule="nonzero" fill="none">
                  <path d="M564.5 212.437L95.67 873.5h937.66L564.5 212.437z" />
                  <path d="M564.5 407.47L163.638 973.5h801.724L564.5 407.47z" />
                  <path d="M564.5 35.409L39.699 774.5H1089.3L564.5 35.409z" />
                </g>
              </svg>
            </div>
            <div className="card__header">
              <p className="card__header-title">{text}</p>
              <p className="card__header-meta">Subtitle</p>
              <div className="card__header-icon">
                <svg viewBox="0 0 28 25">
                  <path
                    d="M13.145 2.13l1.94-1.867 12.178 12-12.178 12-1.94-1.867 8.931-8.8H.737V10.93h21.339z"
                    fill="#fff"
                  />
                </svg>
              </div>
            </div>
          </a>
        </article>
      </div>
    </div>
  )
}
