export interface FileInputBasicoProps {
  /** Clase CSS */
  className?: string
}

export function FileInputBasico({ className }: FileInputBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="file" className="file-input" />
    </div>
  )
}
