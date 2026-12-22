export interface SelectSecondaryColorProps {
  /** Clase CSS */
  className?: string
}

export function SelectSecondaryColor({ className }: SelectSecondaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <select className="select select-secondary" defaultValue="Pick a language">
        <option disabled>Pick a language</option>
        <option>Zig</option>
        <option>Go</option>
        <option>Rust</option>
      </select>
    </div>
  )
}
