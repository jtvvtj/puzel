export interface CheckboxWithFieldsetAndLabelProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxWithFieldsetAndLabel({ text = "Login options", className }: CheckboxWithFieldsetAndLabelProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset bg-base-100 border-base-300 rounded-box w-64 border p-4">
        <legend className="fieldset-legend">{text}</legend>
        <label className="label">
          <input type="checkbox" defaultChecked className="checkbox" />
          {" "}Remember me
        </label>
      </fieldset>
    </div>
  )
}
