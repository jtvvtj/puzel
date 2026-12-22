export interface PaginationWithAnActiveButtonProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PaginationWithAnActiveButton({ text = "1", className }: PaginationWithAnActiveButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <button className="join-item btn">{text}</button>
        {" "}
        <button className="join-item btn btn-active">2</button>
        {" "}
        <button className="join-item btn">3</button>
        {" "}
        <button className="join-item btn">4</button>
      </div>
    </div>
  )
}
