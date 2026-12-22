export interface TooltipVikas7754EvilMule52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipVikas7754EvilMule52({ text = "LinkedIn", className }: TooltipVikas7754EvilMule52Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-vikas7754-evil-mule-52 " + className : "puzel-uiverse-tooltip-vikas7754-evil-mule-52"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <div className="tooltip">
          <div className="profile">
            <div className="user">
              <div className="img">Ui</div>
              <div className="details">
                <div className="name">User</div>
                <div className="username">@username</div>
              </div>
            </div>
            <div className="about">500+ Connections</div>
          </div>
        </div>
        <div className="text">
          <a className="icon" href="https://freecodez.com/">
            <div className="layer">
              <span />
              {" "}
              <span />
              {" "}
              <span />
              {" "}
              <span />
              {" "}
              <span className="fab fa-linkedin">
                <svg viewBox="0 0 448 512" height="1em">
                  <path d="M100.28 448H7.4V148.9h92.88zM53.79 108.1C24.09 108.1 0 83.5 0 53.8a53.79 53.79 0 0 1 107.58 0c0 29.7-24.1 54.3-53.79 54.3zM447.9 448h-92.68V302.4c0-34.7-.7-79.2-48.29-79.2-48.29 0-55.69 37.7-55.69 76.7V448h-92.78V148.9h89.08v40.8h1.3c12.4-23.5 42.69-48.3 87.88-48.3 94 0 111.28 61.9 111.28 142.3V448z" />
                </svg>
              </span>
            </div>
            <div className="text">{text}</div>
          </a>
        </div>
      </div>
    </div>
  )
}
