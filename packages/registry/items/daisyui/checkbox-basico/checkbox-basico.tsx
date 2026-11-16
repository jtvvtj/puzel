export interface CheckboxBasicoProps {
  /** Clase CSS */
  className?: string
}

export function CheckboxBasico({ className }: CheckboxBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="checkbox" />
    </div>
  )
}
