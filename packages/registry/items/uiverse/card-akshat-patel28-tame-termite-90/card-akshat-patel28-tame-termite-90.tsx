export interface CardAkshatPatel28TameTermite90Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAkshatPatel28TameTermite90({ text = "Lorem, ipsum dolor sit amet consectetur adipisicing elit. Blanditiis, deleniti officia. Aliquam repellendus illum pariatur nesciunt dolor et natus consectetur repudiandae suscipit autem distinctio commodi vel sed, id inventore modi.", className }: CardAkshatPatel28TameTermite90Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-akshat-patel28-tame-termite-90 " + className : "puzel-uiverse-card-akshat-patel28-tame-termite-90"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <p className="card-title">Card Title</p>
        <p className="card-des">{text}</p>
        <p className="card-text">
          <span>View More</span>
          {" "}
          <svg
            className="arrow-icon"
            stroke="currentColor"
            fill="currentColor"
            strokeWidth="0"
            viewBox="0 0 16 16"
            height="1em"
            width="1em"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              d="M4 8a.5.5 0 0 1 .5-.5h5.793L8.146 5.354a.5.5 0 1 1 .708-.708l3 3a.5.5 0 0 1 0 .708l-3 3a.5.5 0 0 1-.708-.708L10.293 8.5H4.5A.5.5 0 0 1 4 8z"
            />
          </svg>
        </p>
      </div>
    </div>
  )
}
