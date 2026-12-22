export interface PaginationWithADisabledButtonProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PaginationWithADisabledButton({ text = "100", className }: PaginationWithADisabledButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <button className="join-item btn">1</button>
        {" "}
        <button className="join-item btn">2</button>
        {" "}
        <button className="join-item btn btn-disabled">...</button>
        {" "}
        <button className="join-item btn">99</button>
        {" "}
        <button className="join-item btn">{text}</button>
      </div>
    </div>
  )
}
