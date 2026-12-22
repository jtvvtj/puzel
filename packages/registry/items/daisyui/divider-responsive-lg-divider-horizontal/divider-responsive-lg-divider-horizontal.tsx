export interface DividerResponsiveLgDividerHorizontalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DividerResponsiveLgDividerHorizontal({ text = "content", className }: DividerResponsiveLgDividerHorizontalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="flex w-full flex-col lg:flex-row">
        <div className="card bg-base-300 rounded-box grid h-32 grow place-items-center">{text}</div>
        <div className="divider lg:divider-horizontal">OR</div>
        <div className="card bg-base-300 rounded-box grid h-32 grow place-items-center">content</div>
      </div>
    </div>
  )
}
