export interface StatusSizesProps {
  /** Clase CSS */
  className?: string
}

export function StatusSizes({ className }: StatusSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div aria-label="status" className="status status-xs" />
      <div aria-label="status" className="status status-sm" />
      <div aria-label="status" className="status status-md" />
      <div aria-label="status" className="status status-lg" />
      <div aria-label="status" className="status status-xl" />
    </div>
  )
}
