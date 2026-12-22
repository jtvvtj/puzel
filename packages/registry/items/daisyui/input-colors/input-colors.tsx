export interface InputColorsProps {
  /** Clase CSS */
  className?: string
}

export function InputColors({ className }: InputColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="text" placeholder="neutral" className="input input-neutral" />
      <input type="text" placeholder="Primary" className="input input-primary" />
      <input type="text" placeholder="Secondary" className="input input-secondary" />
      <input type="text" placeholder="Accent" className="input input-accent" />
      <input type="text" placeholder="Info" className="input input-info" />
      <input type="text" placeholder="Success" className="input input-success" />
      <input type="text" placeholder="Warning" className="input input-warning" />
      <input type="text" placeholder="Error" className="input input-error" />
    </div>
  )
}
