export interface StackedCardsStartDirectionProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StackedCardsStartDirection({ text = "A", className }: StackedCardsStartDirectionProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="stack stack-start size-28">
        <div className="border-base-content card bg-base-100 border text-center">
          <div className="card-body">{text}</div>
        </div>
        <div className="border-base-content card bg-base-100 border text-center">
          <div className="card-body">B</div>
        </div>
        <div className="border-base-content card bg-base-100 border text-center">
          <div className="card-body">C</div>
        </div>
      </div>
    </div>
  )
}
