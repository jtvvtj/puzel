export interface CardSamalander0SweetEel98Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSamalander0SweetEel98({ text = "Lightning.", className }: CardSamalander0SweetEel98Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-samalander0-sweet-eel-98 " + className : "puzel-uiverse-card-samalander0-sweet-eel-98"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card-content">
          <div className="card-top"><span className="card-title">01.</span><p>{text}</p></div>
          <div className="card-bottom">
            <p>Hover Me?</p>
            <svg width="32" viewBox="0 -960 960 960" height="32" xmlns="http://www.w3.org/2000/svg">
              <path d="M226-160q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Zm254 0q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Zm254 0q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19ZM226-414q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Zm254 0q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Zm254 0q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19ZM226-668q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Zm254 0q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Zm254 0q-28 0-47-19t-19-47q0-28 19-47t47-19q28 0 47 19t19 47q0 28-19 47t-47 19Z" />
            </svg>
          </div>
        </div>
        <div className="card-image">
          <svg width="48" viewBox="0 -960 960 960" height="48" xmlns="http://www.w3.org/2000/svg">
            <path d="m393-165 279-335H492l36-286-253 366h154l-36 255Zm-73 85 40-280H160l360-520h80l-40 320h240L400-80h-80Zm153-395Z" />
          </svg>
        </div>
      </div>
    </div>
  )
}
