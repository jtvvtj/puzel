export interface ToggleSwitchProps {
  /** Clase CSS */
  className?: string
}

export function ToggleSwitch({ className }: ToggleSwitchProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="toggle" />
    </div>
  )
}
