export interface SwitchShoh2008GentleFirefox59Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchShoh2008GentleFirefox59({ text = "To-do", className }: SwitchShoh2008GentleFirefox59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-shoh2008-gentle-firefox-59 " + className : "puzel-uiverse-switch-shoh2008-gentle-firefox-59"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-wrapper-11">
        <input value="2" name="r" type="checkbox" id="02-11" />
        {" "}
        <label htmlFor="02-11">{text}</label>
      </div>
    </div>
  )
}
