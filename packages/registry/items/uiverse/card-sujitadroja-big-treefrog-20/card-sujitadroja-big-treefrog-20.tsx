export interface CardSujitadrojaBigTreefrog20Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSujitadrojaBigTreefrog20({ text = "RED FLAG", className }: CardSujitadrojaBigTreefrog20Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-sujitadroja-big-treefrog-20 " + className : "puzel-uiverse-card-sujitadroja-big-treefrog-20"}
      style={{ display: "contents" }}
    >
      <div className="card columns">
        <div className="button-container">
          <button className="btn red-flag">{text}</button>
          <p className="offer">JOB OFFER</p>
        </div>
        <p className="secondary-heading">"As a UX designer,you will design the entire UI."</p>
        <p className="card-description">
          Verify alignment of job description with proposed position.
          <br />
        </p>
      </div>
    </div>
  )
}
