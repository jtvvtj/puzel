export interface TextareaColorsProps {
  /** Clase CSS */
  className?: string
}

export function TextareaColors({ className }: TextareaColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea placeholder="Primary" className="textarea textarea-primary" />
      <textarea placeholder="Secondary" className="textarea textarea-secondary" />
      <textarea placeholder="Accent" className="textarea textarea-accent" />
      <textarea placeholder="Neutral" className="textarea textarea-neutral" />
      <textarea placeholder="Info" className="textarea textarea-info" />
      <textarea placeholder="Success" className="textarea textarea-success" />
      <textarea placeholder="Warning" className="textarea textarea-warning" />
      <textarea placeholder="Error" className="textarea textarea-error" />
    </div>
  )
}
