export interface FileInputSizesProps {
  /** Clase CSS */
  className?: string
}

export function FileInputSizes({ className }: FileInputSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="file" className="file-input file-input-xs" />
      <input type="file" className="file-input file-input-sm" />
      <input type="file" className="file-input file-input-md" />
      <input type="file" className="file-input file-input-lg" />
      <input type="file" className="file-input file-input-xl" />
    </div>
  )
}
