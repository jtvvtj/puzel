export interface RadioSizesProps {
  /** Clase CSS */
  className?: string
}

export function RadioSizes({ className }: RadioSizesProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="radio" name="radio-2" className="radio radio-xs" defaultChecked />
      <input type="radio" name="radio-2" className="radio radio-sm" defaultChecked />
      <input type="radio" name="radio-2" className="radio radio-md" defaultChecked />
      <input type="radio" name="radio-2" className="radio radio-lg" defaultChecked />
      <input type="radio" name="radio-2" className="radio radio-xl" defaultChecked />
    </div>
  )
}
