export interface RadioPrimaryColorProps {
  /** Clase CSS */
  className?: string
}

export function RadioPrimaryColor({ className }: RadioPrimaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="radio" name="radio-4" className="radio radio-primary" defaultChecked />
      <input type="radio" name="radio-4" className="radio radio-primary" />
    </div>
  )
}
