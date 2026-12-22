export interface FieldsetFieldsetLegendAndLabelProps {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function FieldsetFieldsetLegendAndLabel({ description = "You can edit page title later on from settings", className }: FieldsetFieldsetLegendAndLabelProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset">
        <legend className="fieldset-legend">Page title</legend>
        <input type="text" className="input" placeholder="My awesome page" />
        <p className="label">{description}</p>
      </fieldset>
    </div>
  )
}
