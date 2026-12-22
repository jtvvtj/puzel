export interface ToggleSwitchProps {
  /** Clase CSS */
  className?: string
}

export function ToggleSwitch({ className }: ToggleSwitchProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="toggle" />
    </div>
  )
}
