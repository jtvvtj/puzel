export interface FileInputDisabledProps {
  /** Clase CSS */
  className?: string
}

export function FileInputDisabled({ className }: FileInputDisabledProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="file" placeholder="You can't touch this" className="file-input" disabled />
    </div>
  )
}
