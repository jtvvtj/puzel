export interface ToggleSizesProps {
  /** Clase CSS */
  className?: string
}

export function ToggleSizes({ className }: ToggleSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="toggle toggle-xs" />
      <input type="checkbox" defaultChecked className="toggle toggle-sm" />
      <input type="checkbox" defaultChecked className="toggle toggle-md" />
      <input type="checkbox" defaultChecked className="toggle toggle-lg" />
      <input type="checkbox" defaultChecked className="toggle toggle-xl" />
    </div>
  )
}
