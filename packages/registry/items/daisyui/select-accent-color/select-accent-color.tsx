export interface SelectAccentColorProps {
  /** Clase CSS */
  className?: string
}

export function SelectAccentColor({ className }: SelectAccentColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <select className="select select-accent" defaultValue="Color scheme">
        <option disabled>Color scheme</option>
        <option>Light mode</option>
        <option>Dark mode</option>
        <option>System</option>
      </select>
    </div>
  )
}
