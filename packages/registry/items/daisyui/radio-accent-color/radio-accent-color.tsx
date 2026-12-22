export interface RadioAccentColorProps {
  /** Clase CSS */
  className?: string
}

export function RadioAccentColor({ className }: RadioAccentColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="radio" name="radio-6" className="radio radio-accent" defaultChecked />
      <input type="radio" name="radio-6" className="radio radio-accent" />
    </div>
  )
}
