export interface PaginationExtraSmallButtonsProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function PaginationExtraSmallButtons({ buttonText = "Page 22", className }: PaginationExtraSmallButtonsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <button className="join-item btn">«</button>
        {" "}
        <button className="join-item btn">{buttonText}</button>
        {" "}
        <button className="join-item btn">»</button>
      </div>
    </div>
  )
}
