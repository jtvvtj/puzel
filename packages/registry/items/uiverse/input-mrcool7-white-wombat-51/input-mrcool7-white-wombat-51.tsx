export interface InputMrcool7WhiteWombat51Props {
  /** Clase CSS */
  className?: string
}

export function InputMrcool7WhiteWombat51({ className }: InputMrcool7WhiteWombat51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-mrcool7-white-wombat-51 " + className : "puzel-uiverse-input-mrcool7-white-wombat-51"}
      style={{ display: "contents" }}
    >
      <input type="text" className="search-input" placeholder="Search..." />
    </div>
  )
}
