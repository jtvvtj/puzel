export interface SwitchBodyhcRedLionfish43Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchBodyhcRedLionfish43({ text = "Unchecked:", className }: SwitchBodyhcRedLionfish43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-bodyhc-red-lionfish-43 " + className : "puzel-uiverse-switch-bodyhc-red-lionfish-43"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-wrapper-35">
        <input value="private" name="switch" id="switch" type="checkbox" className="switch" />
        {" "}
        <label htmlFor="switch">
          <span className="switch-x-text">This is</span>
          {" "}
          <span className="switch-x-toggletext">
            <span className="switch-x-unchecked">
              <span className="switch-x-hiddenlabel">{text}</span>
              Off
            </span>
            {" "}
            <span className="switch-x-checked">
              <span className="switch-x-hiddenlabel">Checked:</span>
              On
            </span>
          </span>
        </label>
      </div>
    </div>
  )
}
