export interface CardJoeWatsonSbfWiseQuail35Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardJoeWatsonSbfWiseQuail35({ text = "Read More...", className }: CardJoeWatsonSbfWiseQuail35Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-joe-watson-sbf-wise-quail-35 " + className : "puzel-uiverse-card-joe-watson-sbf-wise-quail-35"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="header">
          <div className="img-box">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path fill="none" d="M0 0h24v24H0z" />
              <path
                d="M20.083 15.2l1.202.721a.5.5 0 0 1 0 .858l-8.77 5.262a1 1 0 0 1-1.03 0l-8.77-5.262a.5.5 0 0 1 0-.858l1.202-.721L12 20.05l8.083-4.85zm0-4.7l1.202.721a.5.5 0 0 1 0 .858L12 17.65l-9.285-5.571a.5.5 0 0 1 0-.858l1.202-.721L12 15.35l8.083-4.85zm-7.569-9.191l8.771 5.262a.5.5 0 0 1 0 .858L12 13 2.715 7.429a.5.5 0 0 1 0-.858l8.77-5.262a1 1 0 0 1 1.03 0zM12 3.332L5.887 7 12 10.668 18.113 7 12 3.332z"
                fill="rgba(66,193,110,1)"
              />
            </svg>
          </div>
          <span className="title">Features</span>
        </div>
        <div className="content">
          <p>Lorem ipsum dolor sit tali amet, consectus uy adipiscing it amet it...</p>
          <a className="btn-link">{text}</a>
        </div>
      </div>
    </div>
  )
}
