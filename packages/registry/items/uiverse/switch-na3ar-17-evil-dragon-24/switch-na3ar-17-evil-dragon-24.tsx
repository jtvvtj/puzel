export interface SwitchNa3ar17EvilDragon24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchNa3ar17EvilDragon24({ text = "Download", className }: SwitchNa3ar17EvilDragon24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-na3ar-17-evil-dragon-24 " + className : "puzel-uiverse-switch-na3ar-17-evil-dragon-24"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <label className="label">
          <input className="input" type="checkbox" />
          {" "}
          <span className="circle">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="icon"
            >
              <path
                d="M12 19V5m0 14-4-4m4 4 4-4"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                stroke="currentColor"
              />
            </svg>
            <div className="square" />
          </span>
          <p className="title">{text}</p>
          <p className="title">Open</p>
        </label>
      </div>
    </div>
  )
}
