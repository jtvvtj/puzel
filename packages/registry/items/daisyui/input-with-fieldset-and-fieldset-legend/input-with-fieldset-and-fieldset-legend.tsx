export interface InputWithFieldsetAndFieldsetLegendProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputWithFieldsetAndFieldsetLegend({ text = "What is your name?", className }: InputWithFieldsetAndFieldsetLegendProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset">
        <legend className="fieldset-legend">{text}</legend>
        <input type="text" className="input" placeholder="Type here" />
        <p className="label">Optional</p>
      </fieldset>
    </div>
  )
}
