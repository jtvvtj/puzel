export interface SelectBasicoProps {
  /** Clase CSS */
  className?: string
}

export function SelectBasico({ className }: SelectBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <select className="select" defaultValue="Pick a color">
        <option disabled>Pick a color</option>
        <option>Crimson</option>
        <option>Amber</option>
        <option>Velvet</option>
      </select>
    </div>
  )
}
