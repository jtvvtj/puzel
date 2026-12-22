export interface LabelFloatingLabelWithDifferentSizesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LabelFloatingLabelWithDifferentSizes({ text = "Extra Small", className }: LabelFloatingLabelWithDifferentSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="floating-label">
        <input type="text" placeholder="Extra Small" className="input input-xs" />
        {" "}
        <span>{text}</span>
      </label>
      <label className="floating-label">
        <input type="text" placeholder="Small" className="input input-sm" />
        {" "}
        <span>Small</span>
      </label>
      <label className="floating-label">
        <input type="text" placeholder="Medium" className="input input-md" />
        {" "}
        <span>Medium</span>
      </label>
      <label className="floating-label">
        <input type="text" placeholder="Large" className="input input-lg" />
        {" "}
        <span>Large</span>
      </label>
      <label className="floating-label">
        <input type="text" placeholder="Extra Large" className="input input-xl" />
        {" "}
        <span>Extra Large</span>
      </label>
    </div>
  )
}
