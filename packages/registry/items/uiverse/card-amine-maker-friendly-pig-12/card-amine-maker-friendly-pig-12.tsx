export interface CardAmineMakerFriendlyPig12Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAmineMakerFriendlyPig12({ text = "• Dashboards", className }: CardAmineMakerFriendlyPig12Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-amine-maker-friendly-pig-12 " + className : "puzel-uiverse-card-amine-maker-friendly-pig-12"}
      style={{ display: "contents" }}
    >
      <article className="article-wrapper">
        <div className="rounded-lg container-project" />
        <div className="project-info">
          <div className="flex-pr">
            <div className="project-title text-nowrap">Project</div>
            <div className="project-hover">
              <svg
                style={{ color: "black" }}
                xmlns="http://www.w3.org/2000/svg"
                width="2em"
                height="2em"
                color="black"
                strokeLinejoin="round"
                strokeLinecap="round"
                viewBox="0 0 24 24"
                strokeWidth="2"
                fill="none"
                stroke="currentColor"
              >
                <line y2="12" x2="19" y1="12" x1="5" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </div>
          </div>
          <div className="types">
            <span
              style={{ backgroundColor: "rgba(165, 96, 247, 0.43)", color: "rgb(85, 27, 177)" }}
              className="project-type"
            >
              • Analytics
            </span>
            {" "}
            <span className="project-type">{text}</span>
          </div>
        </div>
      </article>
    </div>
  )
}
