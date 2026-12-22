export interface InputGhostStyleProps {
  /** Clase CSS */
  className?: string
}

export function InputGhostStyle({ className }: InputGhostStyleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="text" placeholder="Type here" className="input input-ghost" />
    </div>
  )
}
