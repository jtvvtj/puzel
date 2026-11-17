export interface LabelFloatingLabelProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LabelFloatingLabel({ text = "Your Email", className }: LabelFloatingLabelProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="floating-label">
        <span>{text}</span>
        {" "}
        <input type="text" placeholder="mail@site.com" className="input input-md" />
      </label>
    </div>
  )
}
