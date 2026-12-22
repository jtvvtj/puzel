export interface DividerBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DividerBasico({ text = "content", className }: DividerBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="flex w-full flex-col">
        <div className="card bg-base-300 rounded-box grid h-20 place-items-center">{text}</div>
        <div className="divider">OR</div>
        <div className="card bg-base-300 rounded-box grid h-20 place-items-center">content</div>
      </div>
    </div>
  )
}
