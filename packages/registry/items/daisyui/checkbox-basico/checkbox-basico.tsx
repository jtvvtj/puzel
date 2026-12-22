export interface CheckboxBasicoProps {
  /** Clase CSS */
  className?: string
}

export function CheckboxBasico({ className }: CheckboxBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="checkbox" defaultChecked className="checkbox" />
    </div>
  )
}
