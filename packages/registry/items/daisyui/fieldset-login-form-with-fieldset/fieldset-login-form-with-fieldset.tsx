export interface FieldsetLoginFormWithFieldsetProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function FieldsetLoginFormWithFieldset({ buttonText = "Login", className }: FieldsetLoginFormWithFieldsetProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset bg-base-200 border-base-300 rounded-box w-xs border p-4">
        <legend className="fieldset-legend">{buttonText}</legend>
        <label className="label">Email</label>
        {" "}
        <input type="email" className="input" placeholder="Email" />
        {" "}
        <label className="label">Password</label>
        {" "}
        <input type="password" className="input" placeholder="Password" />
        {" "}
        <button className="btn btn-neutral mt-4">Login</button>
      </fieldset>
    </div>
  )
}
