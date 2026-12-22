export interface DividerInDifferentPositionsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DividerInDifferentPositions({ text = "Default", className }: DividerInDifferentPositionsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="flex w-full flex-col">
        <div className="divider divider-start">Start</div>
        <div className="divider">{text}</div>
        <div className="divider divider-end">End</div>
      </div>
    </div>
  )
}
