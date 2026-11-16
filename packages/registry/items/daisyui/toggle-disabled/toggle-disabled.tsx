export interface ToggleDisabledProps {
  /** Clase CSS */
  className?: string
}

export function ToggleDisabled({ className }: ToggleDisabledProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" className="toggle" disabled />
      <input type="checkbox" className="toggle" disabled defaultChecked />
    </div>
  )
}
