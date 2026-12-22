export interface FieldsetWithBackgroundAndBorderProps {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function FieldsetWithBackgroundAndBorder({ description = "You can edit page title later on from settings", className }: FieldsetWithBackgroundAndBorderProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset bg-base-200 border-base-300 rounded-box w-xs border p-4">
        <legend className="fieldset-legend">Page title</legend>
        <input type="text" className="input" placeholder="My awesome page" />
        <p className="label">{description}</p>
      </fieldset>
    </div>
  )
}
