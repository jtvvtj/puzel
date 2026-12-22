export interface CheckboxSizesProps {
  /** Clase CSS */
  className?: string
}

export function CheckboxSizes({ className }: CheckboxSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="checkbox checkbox-xs" />
      <input type="checkbox" defaultChecked className="checkbox checkbox-sm" />
      <input type="checkbox" defaultChecked className="checkbox checkbox-md" />
      <input type="checkbox" defaultChecked className="checkbox checkbox-lg" />
      <input type="checkbox" defaultChecked className="checkbox checkbox-xl" />
    </div>
  )
}
