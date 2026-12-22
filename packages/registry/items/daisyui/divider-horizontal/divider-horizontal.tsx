export interface DividerHorizontalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DividerHorizontal({ text = "content", className }: DividerHorizontalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="flex w-full">
        <div className="card bg-base-300 rounded-box grid h-20 grow place-items-center">{text}</div>
        <div className="divider divider-horizontal">OR</div>
        <div className="card bg-base-300 rounded-box grid h-20 grow place-items-center">content</div>
      </div>
    </div>
  )
}
