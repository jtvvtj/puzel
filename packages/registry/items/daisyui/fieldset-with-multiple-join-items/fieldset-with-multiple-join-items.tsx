export interface FieldsetWithMultipleJoinItemsProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function FieldsetWithMultipleJoinItems({ buttonText = "save", className }: FieldsetWithMultipleJoinItemsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <fieldset className="fieldset bg-base-200 border-base-300 rounded-box w-xs border p-4">
        <legend className="fieldset-legend">Settings</legend>
        <div className="join">
          <input type="text" className="input join-item" placeholder="Product name" />
          {" "}
          <button className="btn join-item">{buttonText}</button>
        </div>
      </fieldset>
    </div>
  )
}
