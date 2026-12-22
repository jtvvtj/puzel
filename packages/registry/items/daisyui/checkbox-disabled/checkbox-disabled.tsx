export interface CheckboxDisabledProps {
  /** Clase CSS */
  className?: string
}

export function CheckboxDisabled({ className }: CheckboxDisabledProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" className="checkbox" disabled />
      <input type="checkbox" className="checkbox" disabled defaultChecked />
    </div>
  )
}
