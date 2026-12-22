export interface CheckboxJkhugerWarmPanther74Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxJkhugerWarmPanther74({ text = "Cheese", className }: CheckboxJkhugerWarmPanther74Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-jkhuger-warm-panther-74 " + className : "puzel-uiverse-checkbox-jkhuger-warm-panther-74"}
      style={{ display: "contents" }}
    >
      <div id="checklist">
        <input defaultChecked value="1" name="r" type="checkbox" id="01" />
        {" "}
        <label htmlFor="01">Bread</label>
        {" "}
        <input value="2" name="r" type="checkbox" id="02" />
        {" "}
        <label htmlFor="02">{text}</label>
        {" "}
        <input value="3" name="r" type="checkbox" id="03" />
        {" "}
        <label htmlFor="03">Coffee</label>
      </div>
    </div>
  )
}
