export interface ButtonLiDehengDangerousBulldog28Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonLiDehengDangerousBulldog28({ text = "Jessica Sanders", className }: ButtonLiDehengDangerousBulldog28Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-li-deheng-dangerous-bulldog-28 " + className : "puzel-uiverse-button-li-deheng-dangerous-bulldog-28"}
      style={{ display: "contents" }}
    >
      <button id="btn-message" className="button-message">
        <div className="content-avatar">
          <div className="status-user" />
          <div className="avatar">
            <svg className="user-img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path d="M12,12.5c-3.04,0-5.5,1.73-5.5,3.5s2.46,3.5,5.5,3.5,5.5-1.73,5.5-3.5-2.46-3.5-5.5-3.5Zm0-.5c1.66,0,3-1.34,3-3s-1.34-3-3-3-3,1.34-3,3,1.34,3,3,3Z" />
            </svg>
          </div>
        </div>
        <div className="notice-content">
          <div className="username">{text}</div>
          <div className="lable-message">Message<span className="number-message">3</span></div>
          <div className="user-id">@jessisanders</div>
        </div>
      </button>
    </div>
  )
}
