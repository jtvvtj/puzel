export interface FileInputBasicoProps {
  /** Clase CSS */
  className?: string
}

export function FileInputBasico({ className }: FileInputBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="file" className="file-input" />
    </div>
  )
}
