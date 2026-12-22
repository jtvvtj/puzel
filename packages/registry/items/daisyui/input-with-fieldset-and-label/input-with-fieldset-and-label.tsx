export interface InputWithFieldsetAndLabelProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputWithFieldsetAndLabel({ text = "Name", className }: InputWithFieldsetAndLabelProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset">
        <label className="label" htmlFor="name">{text}</label>
        {" "}
        <input type="text" id="name" className="input" placeholder="Name" />
      </fieldset>
    </div>
  )
}
