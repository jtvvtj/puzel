export interface SwitchNjesenbergerBraveFirefox90Props {
  /** Clase CSS */
  className?: string
}

export function SwitchNjesenbergerBraveFirefox90({ className }: SwitchNjesenbergerBraveFirefox90Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-njesenberger-brave-firefox-90 " + className : "puzel-uiverse-switch-njesenberger-brave-firefox-90"}
      style={{ display: "contents" }}
    >
      <div className="toggle-container">
        <input className="toggle-input" type="checkbox" />
        <div className="toggle-handle-wrapper">
          <div className="toggle-handle">
            <div className="toggle-handle-knob" />
            <div className="toggle-handle-bar-wrapper"><div className="toggle-handle-bar" /></div>
          </div>
        </div>
        <div className="toggle-base"><div className="toggle-base-inside" /></div>
      </div>
    </div>
  )
}
