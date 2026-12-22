export interface ButtonEscannordSmoothBat37Props {
  /** Clase CSS */
  className?: string
}

export function ButtonEscannordSmoothBat37({ className }: ButtonEscannordSmoothBat37Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-escannord-smooth-bat-37 " + className : "puzel-uiverse-button-escannord-smooth-bat-37"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="lid">
          <span className="side top" />
          {" "}
          <span className="side front" />
          {" "}
          <span className="side back" />
          {" "}
          <span className="side left" />
          {" "}
          <span className="side right" />
        </div>
        <div className="panels">
          <div className="panel-1">
            <div className="panel-2">
              <div className="btn-trigger">
                <span className="btn-trigger-1" />
                {" "}
                <span className="btn-trigger-2" />
              </div>
            </div>
          </div>
        </div>
      </button>
    </div>
  )
}
