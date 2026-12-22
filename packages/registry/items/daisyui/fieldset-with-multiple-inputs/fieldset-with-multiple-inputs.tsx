export interface FieldsetWithMultipleInputsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FieldsetWithMultipleInputs({ text = "Page details", className }: FieldsetWithMultipleInputsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset bg-base-200 border-base-300 rounded-box w-xs border p-4">
        <legend className="fieldset-legend">{text}</legend>
        <label className="label">Title</label>
        {" "}
        <input type="text" className="input" placeholder="My awesome page" />
        {" "}
        <label className="label">Slug</label>
        {" "}
        <input type="text" className="input" placeholder="my-awesome-page" />
        {" "}
        <label className="label">Author</label>
        {" "}
        <input type="text" className="input" placeholder="Name" />
      </fieldset>
    </div>
  )
}
