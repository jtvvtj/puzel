export interface RadioSecondaryColorProps {
  /** Clase CSS */
  className?: string
}

export function RadioSecondaryColor({ className }: RadioSecondaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="radio" name="radio-5" className="radio radio-secondary" defaultChecked />
      <input type="radio" name="radio-5" className="radio radio-secondary" />
    </div>
  )
}
