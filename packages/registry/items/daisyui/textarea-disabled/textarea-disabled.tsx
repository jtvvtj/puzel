export interface TextareaDisabledProps {
  /** Clase CSS */
  className?: string
}

export function TextareaDisabled({ className }: TextareaDisabledProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea className="textarea" placeholder="Bio" disabled />
    </div>
  )
}
