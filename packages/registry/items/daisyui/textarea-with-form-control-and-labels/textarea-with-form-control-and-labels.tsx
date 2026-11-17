export interface TextareaWithFormControlAndLabelsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextareaWithFormControlAndLabels({ text = "Your bio", className }: TextareaWithFormControlAndLabelsProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset">
        <legend className="fieldset-legend">{text}</legend>
        <textarea className="textarea h-24" placeholder="Bio" />
        <div className="label">Optional</div>
      </fieldset>
    </div>
  )
}
