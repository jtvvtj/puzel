export interface CardMadflowsGreatChipmunk4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardMadflowsGreatChipmunk4({ text = "web-dev", className }: CardMadflowsGreatChipmunk4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-madflows-great-chipmunk-4 " + className : "puzel-uiverse-card-madflows-great-chipmunk-4"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <header className="card-header">
          <p>May 3rd 2023</p>
          <span className="title">A Tale of Two Divs</span>
        </header>
        <div className="card-author">
          <a className="author-avatar" href="#"><span /></a>
          {" "}
          <svg className="half-circle" viewBox="0 0 106 57">
            <path d="M102 4c0 27.1-21.9 49-49 49S4 31.1 4 4" />
          </svg>
          <div className="author-name">
            <div className="author-name-prefix">Author</div>
            Folarin Lawal
          </div>
        </div>
        <div className="tags"><a href="#">html</a> <a href="#">css</a> <a href="#">{text}</a></div>
      </div>
    </div>
  )
}
