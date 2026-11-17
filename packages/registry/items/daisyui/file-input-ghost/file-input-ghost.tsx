export interface FileInputGhostProps {
  /** Clase CSS */
  className?: string
}

export function FileInputGhost({ className }: FileInputGhostProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="file" className="file-input file-input-ghost" />
    </div>
  )
}
