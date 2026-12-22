export interface SelectWithFieldsetAndLabelsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SelectWithFieldsetAndLabels({ text = "Browsers", className }: SelectWithFieldsetAndLabelsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset">
        <legend className="fieldset-legend">{text}</legend>
        <select className="select" defaultValue="Pick a browser">
          <option disabled>Pick a browser</option>
          <option>Chrome</option>
          <option>FireFox</option>
          <option>Safari</option>
        </select>
        {" "}
        <span className="label">Optional</span>
      </fieldset>
    </div>
  )
}
