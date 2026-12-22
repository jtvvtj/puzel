export interface TextareaSizesProps {
  /** Clase CSS */
  className?: string
}

export function TextareaSizes({ className }: TextareaSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea placeholder="Bio" className="textarea textarea-xs" />
      <textarea placeholder="Bio" className="textarea textarea-sm" />
      <textarea placeholder="Bio" className="textarea textarea-md" />
      <textarea placeholder="Bio" className="textarea textarea-lg" />
      <textarea placeholder="Bio" className="textarea textarea-xl" />
    </div>
  )
}
