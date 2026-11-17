export interface PaginationNexPrevOutlineButtonsWithEqualProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function PaginationNexPrevOutlineButtonsWithEqual({ buttonText = "Previous page", className }: PaginationNexPrevOutlineButtonsWithEqualProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join grid grid-cols-2">
        <button className="join-item btn btn-outline">{buttonText}</button>
        {" "}
        <button className="join-item btn btn-outline">Next</button>
      </div>
    </div>
  )
}
