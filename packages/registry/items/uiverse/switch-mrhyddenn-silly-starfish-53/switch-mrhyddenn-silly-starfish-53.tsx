export interface SwitchMrhyddennSillyStarfish53Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchMrhyddennSillyStarfish53({ text = "0", className }: SwitchMrhyddennSillyStarfish53Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-mrhyddenn-silly-starfish-53 " + className : "puzel-uiverse-switch-mrhyddenn-silly-starfish-53"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <div className="round">
          <input name="onoff" id="onoff" type="checkbox" />
          <div className="back">
            <label htmlFor="onoff" className="but">
              <span className="on">{text}</span>
              <span className="off">I</span>
            </label>
          </div>
        </div>
      </label>
    </div>
  )
}
