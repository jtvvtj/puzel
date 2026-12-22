export interface FileInputWithFieldsetAndLabelProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FileInputWithFieldsetAndLabel({ text = "Max size 2MB", className }: FileInputWithFieldsetAndLabelProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset">
        <legend className="fieldset-legend">Pick a file</legend>
        <input type="file" className="file-input" />
        {" "}
        <label className="label">{text}</label>
      </fieldset>
    </div>
  )
}
