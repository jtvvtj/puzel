export interface ToggleColorsProps {
  /** Clase CSS */
  className?: string
}

export function ToggleColors({ className }: ToggleColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="toggle toggle-primary" />
      <input type="checkbox" defaultChecked className="toggle toggle-secondary" />
      <input type="checkbox" defaultChecked className="toggle toggle-accent" />
      <input type="checkbox" defaultChecked className="toggle toggle-neutral" />
      <input type="checkbox" defaultChecked className="toggle toggle-info" />
      <input type="checkbox" defaultChecked className="toggle toggle-success" />
      <input type="checkbox" defaultChecked className="toggle toggle-warning" />
      <input type="checkbox" defaultChecked className="toggle toggle-error" />
    </div>
  )
}
