export interface ToggleDisabledProps {
  /** Clase CSS */
  className?: string
}

export function ToggleDisabled({ className }: ToggleDisabledProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" className="toggle" disabled />
      <input type="checkbox" className="toggle" disabled defaultChecked />
    </div>
  )
}
