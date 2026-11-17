export interface SelectAccentColorProps {
  /** Clase CSS */
  className?: string
}

export function SelectAccentColor({ className }: SelectAccentColorProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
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
