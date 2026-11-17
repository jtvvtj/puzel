export interface RadioBasicoProps {
  /** Clase CSS */
  className?: string
}

export function RadioBasico({ className }: RadioBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="radio" name="radio-1" className="radio" defaultChecked />
      <input type="radio" name="radio-1" className="radio" />
    </div>
  )
}
