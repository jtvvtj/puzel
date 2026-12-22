export interface LabelForInputAtTheEndProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LabelForInputAtTheEnd({ text = ".com", className }: LabelForInputAtTheEndProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="input">
        <input type="text" placeholder="domain name" />
        {" "}
        <span className="label">{text}</span>
      </label>
    </div>
  )
}
