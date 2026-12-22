export interface ButtonQuezaquoGreatLadybug7Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonQuezaquoGreatLadybug7({ text = "EXPLORE..", className }: ButtonQuezaquoGreatLadybug7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-quezaquo-great-ladybug-7 " + className : "puzel-uiverse-button-quezaquo-great-ladybug-7"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <button className="btn">
          <div className="btn-text default">{text}</div>
          <div className="btn-text active">LAUNCH..</div>
          <div className="spaceship1">
            <svg viewBox="0 0 24 24" height="22" width="22" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M2.88 18.054a35.897 35.897 0 0 1 8.531-16.32a.8.8 0 0 1 1.178 0c.166.18.304.332.413.455a35.897 35.897 0 0 1 8.118 15.865c-2.141.451-4.34.747-6.584.874l-2.089 4.178a.5.5 0 0 1-.894 0l-2.089-4.178a44.019 44.019 0 0 1-6.584-.874zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div className="spaceship2">
            <svg viewBox="0 0 24 24" height="18" width="18" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M2.88 18.054a35.897 35.897 0 0 1 8.531-16.32a.8.8 0 0 1 1.178 0c.166.18.304.332.413.455a35.897 35.897 0 0 1 8.118 15.865c-2.141.451-4.34.747-6.584.874l-2.089 4.178a.5.5 0 0 1-.894 0l-2.089-4.178a44.019 44.019 0 0 1-6.584-.874zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z"
                fill="currentColor"
              />
            </svg>
          </div>
        </button>
        <div className="spaceship3">
          <svg viewBox="0 0 24 24" height="40" width="40" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M2.88 18.054a35.897 35.897 0 0 1 8.531-16.32a.8.8 0 0 1 1.178 0c.166.18.304.332.413.455a35.897 35.897 0 0 1 8.118 15.865c-2.141.451-4.34.747-6.584.874l-2.089 4.178a.5.5 0 0 1-.894 0l-2.089-4.178a44.019 44.019 0 0 1-6.584-.874zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z"
              fill="currentColor"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
