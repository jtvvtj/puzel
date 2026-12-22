export interface RadioNeutralColorProps {
  /** Clase CSS */
  className?: string
}

export function RadioNeutralColor({ className }: RadioNeutralColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="radio" name="radio-3" className="radio radio-neutral" defaultChecked />
      <input type="radio" name="radio-3" className="radio radio-neutral" />
    </div>
  )
}
