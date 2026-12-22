export interface FileInputPrimaryColorProps {
  /** Clase CSS */
  className?: string
}

export function FileInputPrimaryColor({ className }: FileInputPrimaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="file" className="file-input file-input-primary" />
      <input type="file" className="file-input file-input-secondary" />
      <input type="file" className="file-input file-input-accent" />
      <input type="file" className="file-input file-input-neutral" />
      <input type="file" className="file-input file-input-info" />
      <input type="file" className="file-input file-input-success" />
      <input type="file" className="file-input file-input-warning" />
      <input type="file" className="file-input file-input-error" />
    </div>
  )
}
