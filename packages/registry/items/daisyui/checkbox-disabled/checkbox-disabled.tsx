export interface CheckboxDisabledProps {
  /** Clase CSS */
  className?: string
}

export function CheckboxDisabled({ className }: CheckboxDisabledProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" className="checkbox" disabled />
      <input type="checkbox" className="checkbox" disabled defaultChecked />
    </div>
  )
}
