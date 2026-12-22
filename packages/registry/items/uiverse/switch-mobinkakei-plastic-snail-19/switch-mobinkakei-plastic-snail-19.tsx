export interface SwitchMobinkakeiPlasticSnail19Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchMobinkakeiPlasticSnail19({ text = "Bluetooth", className }: SwitchMobinkakeiPlasticSnail19Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-mobinkakei-plastic-snail-19 " + className : "puzel-uiverse-switch-mobinkakei-plastic-snail-19"}
      style={{ display: "contents" }}
    >
      <div className="switch-holder">
        <div className="switch-label"><i className="fa fa-bluetooth-b" /><span>{text}</span></div>
        <div className="switch-toggle">
          <input type="checkbox" id="bluetooth" />
          {" "}
          <label htmlFor="bluetooth" />
        </div>
      </div>
    </div>
  )
}
