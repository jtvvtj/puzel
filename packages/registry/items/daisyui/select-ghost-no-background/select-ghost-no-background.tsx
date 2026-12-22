export interface SelectGhostNoBackgroundProps {
  /** Clase CSS */
  className?: string
}

export function SelectGhostNoBackground({ className }: SelectGhostNoBackgroundProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <select className="select select-ghost" defaultValue="Pick a font">
        <option disabled>Pick a font</option>
        <option>Inter</option>
        <option>Poppins</option>
        <option>Raleway</option>
      </select>
    </div>
  )
}
