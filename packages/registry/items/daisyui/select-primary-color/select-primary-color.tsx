export interface SelectPrimaryColorProps {
  /** Clase CSS */
  className?: string
}

export function SelectPrimaryColor({ className }: SelectPrimaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <select className="select select-primary" defaultValue="Pick a text editor">
        <option disabled>Pick a text editor</option>
        <option>VScode</option>
        <option>VScode fork</option>
        <option>Another VScode fork</option>
      </select>
    </div>
  )
}
